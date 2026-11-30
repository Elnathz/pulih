import { randomUUID } from 'node:crypto';
import { ConflictException, ServiceUnavailableException } from '@nestjs/common';
import { PrismaPg } from '@prisma/adapter-pg';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { PrismaClient } from '../src/generated/prisma/client.js';
import type { PrismaService } from '../src/modules/database/prisma.service.js';
import { ConsentService } from '../src/modules/consent/consent.service.js';

async function cleanupFixture(direct: PrismaClient, profileId: string, authUserId: string, fixtureUsername: string): Promise<void> {
  try {
    await direct.$transaction(async (tx) => {
      const fixture = await tx.profile.findFirst({ where: { id: profileId, authUserId, username: fixtureUsername }, select: { id: true } });
      if (!fixture) {
        const users = await tx.$queryRaw<{ count: bigint }[]>`SELECT count(*)::bigint AS count FROM auth.users WHERE id = ${authUserId}::uuid`;
        if (users[0].count === 0n) return;
        throw new Error('Synthetic fixture identity changed; cleanup aborted');
      }
      await tx.idempotencyKey.deleteMany({ where: { userId: profileId } });
      await tx.auditLog.deleteMany({ where: { actorId: profileId } });
      await tx.consent.deleteMany({ where: { userId: profileId } });
      await tx.userRole.deleteMany({ where: { userId: profileId } });
      await tx.profile.deleteMany({ where: { id: profileId, authUserId, username: fixtureUsername } });
      await tx.$executeRaw`DELETE FROM auth.users WHERE id = ${authUserId}::uuid`;
    }, { timeout: 30000 });
  } catch (error) {
    console.error(`Synthetic fixture requires cleanup: authUserId=${authUserId} profileId=${profileId} username=${fixtureUsername}`);
    throw error;
  }
}

function simultaneousService(runtime: PrismaClient) {
  const backendIds = new Set<number>();
  let release!: () => void;
  let reject!: (error: Error) => void;
  const barrier = new Promise<void>((resolve, rejectPromise) => { release = resolve; reject = rejectPromise; });
  const timeout = setTimeout(() => reject(new Error('Two database sessions did not reach the barrier')), 10000);
  const database = { getClient: () => ({
    $transaction: <T>(action: (tx: Parameters<Parameters<PrismaClient['$transaction']>[0]>[0]) => Promise<T>) =>
      runtime.$transaction(async (tx) => {
        const ids = await tx.$queryRaw<{ pid: number }[]>`SELECT pg_backend_pid() AS pid`;
        backendIds.add(ids[0].pid);
        if (backendIds.size === 2) { clearTimeout(timeout); release(); }
        await barrier;
        return action(tx);
      }, { timeout: 20000, maxWait: 10000 }),
  }) } as unknown as PrismaService;
  return { service: new ConsentService(database), backendIds, ready: barrier };
}

async function both<T>(requests: Promise<T>[]): Promise<T[]> {
  const settled = await Promise.allSettled(requests);
  const failed = settled.find((result) => result.status === 'rejected');
  if (failed?.status === 'rejected') throw failed.reason;
  return settled.map((result) => (result as PromiseFulfilledResult<T>).value);
}

// Opt-in only: this test commits a synthetic fixture and deletes it in finally.
describe.skipIf(process.env.WBS18_CONCURRENCY_TEST !== '1')('consent concurrency on development database', () => {
  let direct: PrismaClient;
  let runtime: PrismaClient;

  beforeAll(async () => {
    process.loadEnvFile('.env');
    const expectedRef = process.env.WBS18_EXPECTED_DEV_PROJECT_REF;
    const projectRef = new URL(process.env.SUPABASE_URL ?? '').hostname.split('.')[0];
    if (!['development', 'test'].includes(process.env.NODE_ENV ?? '') || !expectedRef || expectedRef !== projectRef || !process.env.DIRECT_URL || !process.env.DATABASE_URL) {
      throw new Error('Explicit development project confirmation and database configuration are required');
    }
    for (const connection of [process.env.DIRECT_URL, process.env.DATABASE_URL]) {
      const url = new URL(connection);
      if (!url.hostname.endsWith('.pooler.supabase.com') || !decodeURIComponent(url.username).endsWith(`.${expectedRef}`)) {
        throw new Error('Database connection does not match the confirmed development project');
      }
    }
    direct = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DIRECT_URL }) });
    runtime = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }) });
    const [a, b] = await Promise.all([
      direct.role.findUnique({ where: { code: 'USER' }, select: { id: true } }),
      runtime.role.findUnique({ where: { code: 'USER' }, select: { id: true } }),
    ]);
    if (!a || !b || a.id !== b.id) throw new Error('Database targets must match and be seeded');
  }, 30000);

  afterAll(async () => { await Promise.all([direct?.$disconnect(), runtime?.$disconnect()]); });

  it('serializes competing grants and retries of grant and revoke', async () => {
    const authUserId = randomUUID();
    const profileId = randomUUID();
    const requestId = randomUUID();
    const fixtureUsername = `test_${randomUUID().slice(0, 8)}`;
    console.info(`Synthetic fixture: authUserId=${authUserId} profileId=${profileId} username=${fixtureUsername}`);
    let fixtureAttempted = false;
    try {
      fixtureAttempted = true;
      await direct.$transaction(async (tx) => {
        await tx.$executeRaw`INSERT INTO auth.users (id) VALUES (${authUserId}::uuid)`;
        await tx.profile.create({ data: {
          id: profileId, authUserId, username: fixtureUsername,
          timezone: 'Asia/Jakarta', locale: 'id', status: 'ACTIVE', adultConfirmedAt: new Date(),
          roles: { create: { role: { connect: { code: 'USER' } } } },
        } });
      }, { timeout: 30000 });
      vi.stubEnv('CONSENT_CURRENT_VERSIONS', '{"privacy":"test-v1","notifications":"test-v1","intervention":"test-v1","screening":"test-v1"}');
      const service = new ConsentService({ getClient: () => runtime } as unknown as PrismaService);
      const input = { purpose: 'privacy' as const, version: 'test-v1', granted: true, consentId: randomUUID() };
      const key = randomUUID();
      const grantPair = simultaneousService(runtime);
      let grantResults: Promise<PromiseSettledResult<Awaited<ReturnType<ConsentService['record']>>>[]> | undefined;
      try {
        await direct.$transaction(async (tx) => {
          const owner = await tx.$queryRaw<{ pid: number }[]>`SELECT pg_backend_pid() AS pid`;
          await tx.$queryRaw`SELECT id FROM pulih_private.profiles WHERE id = ${profileId}::uuid FOR UPDATE`;
          grantResults = Promise.allSettled([
            grantPair.service.record(authUserId, profileId, input, requestId, key),
            grantPair.service.record(authUserId, profileId, input, requestId, key),
          ]);
          await grantPair.ready;
          const [firstPid, secondPid] = [...grantPair.backendIds];
          let bothBlocked = false;
          for (let attempt = 0; attempt < 40 && !bothBlocked; attempt++) {
            const status = await tx.$queryRaw<{ first: number[]; second: number[] }[]>`
              SELECT pg_blocking_pids(${firstPid}::integer) AS first, pg_blocking_pids(${secondPid}::integer) AS second`;
            const { first, second } = status[0];
            bothBlocked = (first.includes(owner[0].pid) && (second.includes(owner[0].pid) || second.includes(firstPid)))
              || (second.includes(owner[0].pid) && (first.includes(owner[0].pid) || first.includes(secondPid)));
            if (!bothBlocked) await new Promise((resolve) => setTimeout(resolve, 100));
          }
          expect(bothBlocked).toBe(true);
        }, { timeout: 20000, maxWait: 10000 });
      } finally {
        if (grantResults) await grantResults;
      }
      if (!grantResults) throw new Error('Concurrent grant requests were not started');
      const settledGrants = await grantResults;
      const grants = await both(settledGrants.map((result) => result.status === 'fulfilled' ? Promise.resolve(result.value) : Promise.reject(result.reason)));
      expect(grantPair.backendIds.size).toBe(2);
      expect(grants[1]).toEqual(grants[0]);
      expect(await direct.consent.count({ where: { userId: profileId, purpose: 'privacy', revokedAt: null } })).toBe(1);
      expect(await direct.auditLog.count({ where: { actorId: profileId, action: 'consent_granted', entityId: input.consentId } })).toBe(1);

      const competingPair = simultaneousService(runtime);
      const candidates = await Promise.allSettled([randomUUID(), randomUUID()].map((consentId) =>
        competingPair.service.record(authUserId, profileId, { purpose: 'notifications', version: 'test-v1', granted: true, consentId }, requestId, randomUUID()),
      ));
      expect(competingPair.backendIds.size).toBe(2);
      expect(candidates.filter((result) => result.status === 'fulfilled')).toHaveLength(1);
      const rejected = candidates.filter((result) => result.status === 'rejected');
      expect(rejected).toHaveLength(1);
      expect(rejected[0]).toMatchObject({ reason: expect.any(ConflictException) });
      expect(await direct.consent.count({ where: { userId: profileId, purpose: 'notifications', revokedAt: null } })).toBe(1);

      // Exercise the service's normal transaction timeout separately from the test barrier.
      const normalRequests = await Promise.allSettled([randomUUID(), randomUUID()].map((consentId) =>
        service.record(authUserId, profileId, { purpose: 'screening', version: 'test-v1', granted: true, consentId }, requestId, randomUUID()),
      ));
      expect(normalRequests.filter((result) => result.status === 'fulfilled')).toHaveLength(1);
      const normalRejected = normalRequests.filter((result) => result.status === 'rejected');
      expect(normalRejected).toHaveLength(1);
      expect(normalRejected[0]).toMatchObject({ reason: expect.any(ConflictException) });

      const revoke = { ...input, granted: false };
      const revokeKey = randomUUID();
      const revokePair = simultaneousService(runtime);
      const revocations = await both([
        revokePair.service.record(authUserId, profileId, revoke, requestId, revokeKey),
        revokePair.service.record(authUserId, profileId, revoke, requestId, revokeKey),
      ]);
      expect(revokePair.backendIds.size).toBe(2);
      expect(revocations[0].revokedAt).not.toBeNull();
      expect(revocations[1]).toEqual(revocations[0]);
      expect(await direct.auditLog.count({ where: { actorId: profileId, action: 'consent_revoked', entityId: input.consentId } })).toBe(1);

      const failedConsentId = randomUUID();
      const failedKey = randomUUID();
      await expect(service.record(authUserId, profileId, {
        purpose: 'intervention', version: 'test-v1', granted: true, consentId: failedConsentId,
      }, 'not-a-uuid', failedKey)).rejects.toBeInstanceOf(ServiceUnavailableException);
      expect(await direct.consent.count({ where: { id: failedConsentId } })).toBe(0);
      expect(await direct.idempotencyKey.count({ where: { userId: profileId, key: failedKey } })).toBe(0);

      const expiredKey = randomUUID();
      await direct.idempotencyKey.create({ data: {
        userId: profileId, operation: 'consent.record', key: expiredKey, requestHash: 'old',
        resourceId: input.consentId, resultStatus: 200, expiresAt: new Date(Date.now() - 1000),
      } });
      const afterExpiry = await service.record(authUserId, profileId, {
        purpose: 'intervention', version: 'test-v1', granted: true, consentId: randomUUID(),
      }, requestId, expiredKey);
      const renewedKey = await direct.idempotencyKey.findUnique({ where: {
        userId_operation_key: { userId: profileId, operation: 'consent.record', key: expiredKey },
      } });
      expect(renewedKey?.resourceId).toBe(afterExpiry.id);
      expect(renewedKey?.requestHash).not.toBe('old');
    } finally {
      vi.unstubAllEnvs();
      if (fixtureAttempted) {
        await cleanupFixture(direct, profileId, authUserId, fixtureUsername);
        const remaining = await direct.$queryRaw<{ count: bigint }[]>`SELECT count(*)::bigint AS count FROM auth.users WHERE id = ${authUserId}::uuid`;
        expect(remaining[0].count).toBe(0n);
      }
    }
  }, 120000);
});
