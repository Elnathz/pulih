import { randomUUID } from 'node:crypto';
import { PrismaPg } from '@prisma/adapter-pg';
import { ConflictException, NotFoundException } from '@nestjs/common';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { PrismaClient } from '../src/generated/prisma/client.js';
import type { PrismaService } from '../src/modules/database/prisma.service.js';
import { UsersService } from '../src/modules/users/users.service.js';
import { ConsentService } from '../src/modules/consent/consent.service.js';

describe.skipIf(process.env.WBS17_DATABASE_TEST !== '1')('users database integration', () => {
  let direct: PrismaClient;
  let runtime: PrismaClient;

  beforeAll(async () => {
    process.loadEnvFile('.env');
    if (!process.env.DIRECT_URL || !process.env.DATABASE_URL) throw new Error('Database configuration is required');
    direct = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DIRECT_URL }) });
    runtime = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }) });
    const [a, b] = await Promise.all([
      direct.role.findUnique({ where: { code: 'USER' }, select: { id: true } }),
      runtime.role.findUnique({ where: { code: 'USER' }, select: { id: true } }),
    ]);
    if (!a || !b || a.id !== b.id) throw new Error('Database targets must match and be seeded');
  }, 20000);

  afterAll(async () => { await Promise.all([direct?.$disconnect(), runtime?.$disconnect()]); });

  it('bootstraps and retries under the restricted runtime role without persisting test data', async () => {
    const authUserId = randomUUID();
    const requestId = randomUUID();
    const input = { username: `u_${randomUUID().slice(0, 8)}`, timezone: 'Asia/Jakarta', adultConsent: true } as const;
    const rollback = new Error('ROLLBACK_SYNTHETIC_FIXTURE');

    try {
      await direct.$transaction(async (tx) => {
        await tx.$executeRaw`INSERT INTO auth.users (id) VALUES (${authUserId}::uuid)`;
        // The Supabase migration role has ADMIN membership but cannot SET by default.
        // This grant and the synthetic auth user are rolled back with the transaction.
        await tx.$executeRawUnsafe('GRANT pulih_runtime TO postgres WITH SET TRUE');
        await tx.$executeRawUnsafe('SET LOCAL ROLE pulih_runtime');
        const sameTransaction = {
          getClient: () => ({
            $transaction: async (action: (inner: typeof tx) => Promise<unknown>) => action(tx),
            profile: tx.profile,
          }),
        } as unknown as PrismaService;
        const service = new UsersService(sameTransaction);
        const first = await service.bootstrap(authUserId, input, requestId);
        const second = await service.bootstrap(authUserId, input, requestId);
        expect(second).toEqual(first);
        expect(first.roles).toEqual(['USER']);
        expect(first.adultConfirmed).toBe(true);
        expect(await tx.auditLog.count({ where: { actorId: first.id, action: 'role_assigned' } })).toBe(1);
        const consent = new ConsentService(sameTransaction);
        try {
          vi.stubEnv('CONSENT_CURRENT_VERSIONS', '{"privacy":"v1","terms":"v1"}');
          const firstConsentId = randomUUID();
          const firstGrantKey = randomUUID();
          const v1 = await consent.record(authUserId, first.id, { purpose: 'privacy', version: 'v1', granted: true, consentId: firstConsentId }, requestId, firstGrantKey);
          expect(await consent.record(authUserId, first.id, { purpose: 'privacy', version: 'v1', granted: true, consentId: firstConsentId }, requestId, firstGrantKey)).toEqual(v1);
          await expect(consent.record(authUserId, first.id, { purpose: 'privacy', version: 'v1', granted: false, consentId: firstConsentId }, requestId, firstGrantKey))
            .rejects.toBeInstanceOf(ConflictException);
          await consent.record(authUserId, first.id, { purpose: 'terms', version: 'v1', granted: true, consentId: randomUUID() }, requestId, randomUUID());
          const updated = await service.updateProfile(authUserId, first.id, { timezone: 'Asia/Makassar' });
          expect(updated.timezone).toBe('Asia/Makassar');
          await expect(service.updateProfile(randomUUID(), first.id, { timezone: 'Asia/Jakarta' }))
            .rejects.toBeInstanceOf(NotFoundException);
          vi.stubEnv('CONSENT_CURRENT_VERSIONS', '{"privacy":"v2"}');
          expect(await consent.record(authUserId, first.id, { purpose: 'privacy', version: 'v1', granted: true, consentId: firstConsentId }, requestId, firstGrantKey)).toEqual(v1);
          const secondGrantKey = randomUUID();
          const revokeKey = randomUUID();
          const v2 = await consent.record(authUserId, first.id, { purpose: 'privacy', version: 'v2', granted: true, consentId: randomUUID() }, requestId, secondGrantKey);
          const revoked = await consent.record(authUserId, first.id, { purpose: 'privacy', version: 'v2', granted: false, consentId: v2.id }, requestId, revokeKey);
          expect(revoked.revokedAt).not.toBeNull();
          expect(await consent.record(authUserId, first.id, { purpose: 'privacy', version: 'v2', granted: false, consentId: v2.id }, requestId, revokeKey)).toEqual(revoked);
          expect(v2.id).not.toBe(v1.id);
          expect(await tx.consent.count({ where: { userId: first.id, purpose: 'privacy', revokedAt: null } })).toBe(0);
          expect(await tx.auditLog.count({ where: { actorId: first.id, action: 'consent_granted' } })).toBe(3);
          expect(await tx.auditLog.count({ where: { actorId: first.id, action: 'consent_version_replaced' } })).toBe(1);
          expect(await tx.auditLog.count({ where: { actorId: first.id, action: 'consent_revoked' } })).toBe(1);
          await expect(consent.record(authUserId, first.id, { purpose: 'privacy', version: 'v2', granted: true, consentId: v2.id }, requestId, secondGrantKey))
            .rejects.toBeInstanceOf(ConflictException);
          const renewed = await consent.record(authUserId, first.id, { purpose: 'privacy', version: 'v2', granted: true, consentId: randomUUID() }, requestId, randomUUID());
          await expect(consent.record(authUserId, first.id, { purpose: 'privacy', version: 'v2', granted: false, consentId: v2.id }, requestId, revokeKey))
            .rejects.toBeInstanceOf(ConflictException);
          expect((await tx.consent.findUnique({ where: { id: renewed.id } }))?.revokedAt).toBeNull();
        } finally { vi.unstubAllEnvs(); }
        throw rollback;
      }, { timeout: 60000, maxWait: 10000 });
      throw new Error('Synthetic transaction unexpectedly committed');
    } catch (error) {
      if (error !== rollback) throw error;
    }
    const remaining = await direct.$queryRaw<{ count: bigint }[]>`SELECT count(*)::bigint AS count FROM auth.users WHERE id = ${authUserId}::uuid`;
    expect(remaining[0].count).toBe(0n);
  }, 75000);
});
