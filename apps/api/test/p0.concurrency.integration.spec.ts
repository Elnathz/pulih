import { randomUUID } from 'node:crypto';
import {
  ConflictException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { PrismaPg } from '@prisma/adapter-pg';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { PrismaClient } from '../src/generated/prisma/client.js';
import type { PrismaService } from '../src/modules/database/prisma.service.js';
import { FinanceService } from '../src/modules/finance/finance.service.js';
import { dateLabel, localToday } from '../src/modules/recovery/recovery-date.js';
import { RecoveryService } from '../src/modules/recovery/recovery.service.js';

function createBarrierPrismaService(runtime: PrismaClient, expectedSessions = 2): PrismaService {
  const backendIds = new Set<number>();
  let release!: () => void;
  let reject!: (error: Error) => void;
  const barrier = new Promise<void>((res, rej) => {
    release = res;
    reject = rej;
  });
  const timeout = setTimeout(
    () =>
      reject(
        new Error(
          `Expected ${expectedSessions} concurrent database sessions to reach the barrier`,
        ),
      ),
    15000,
  );

  return {
    getClient: () => ({
      ...runtime,
      $transaction: <T>(
        action: (
          tx: Parameters<Parameters<PrismaClient['$transaction']>[0]>[0],
        ) => Promise<T>,
      ) =>
        runtime.$transaction(
          async (tx) => {
            const ids = await tx.$queryRaw<{ pid: number }[]>`SELECT pg_backend_pid() AS pid`;
            backendIds.add(ids[0].pid);
            if (backendIds.size === expectedSessions) {
              clearTimeout(timeout);
              release();
            }
            await barrier;
            return action(tx);
          },
          { timeout: 25000, maxWait: 10000 },
        ),
    }),
  } as unknown as PrismaService;
}

// Opt-in real-PostgreSQL P0 concurrency integration suite for WBS 6.1.2.
// Commits synthetic test records to dev DB and removes all of them in finally blocks.
describe.skipIf(process.env.WBS61_CONCURRENCY_TEST !== '1')(
  'WBS 6.1.2 P0 concurrency integration suite on development PostgreSQL',
  () => {
    let direct: PrismaClient;
    let runtime: PrismaClient;

    beforeAll(async () => {
      process.loadEnvFile('.env');
      if (!process.env.DIRECT_URL || !process.env.DATABASE_URL) {
        throw new Error('DIRECT_URL and DATABASE_URL are required');
      }
      if (!process.env.APP_ENCRYPTION_KEY) {
        process.env.APP_ENCRYPTION_KEY = Buffer.alloc(32, 29).toString('base64');
        process.env.KEY_VERSION = '1';
      }
      direct = new PrismaClient({
        adapter: new PrismaPg({ connectionString: process.env.DIRECT_URL }),
      });
      runtime = new PrismaClient({
        adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
      });
    }, 30000);

    afterAll(async () => {
      await Promise.all([direct?.$disconnect(), runtime?.$disconnect()]);
    });

    it('serializes concurrent Nyala daily check-ins for the same user and date with distinct keys', async () => {
      const authId = randomUUID();
      const profileId = randomUUID();
      const suffix = randomUUID().slice(0, 8);
      const localDate = dateLabel(localToday('Asia/Jakarta', new Date()));

      try {
        await direct.$transaction(async (tx) => {
          await tx.$executeRaw`INSERT INTO auth.users (id) VALUES (${authId}::uuid)`;
          await tx.profile.create({
            data: {
              id: profileId,
              authUserId: authId,
              username: `nyala_race_${suffix}`,
              timezone: 'Asia/Jakarta',
              locale: 'id',
              status: 'ACTIVE',
              adultConfirmedAt: new Date(),
              roles: { create: { role: { connect: { code: 'USER' } } } },
              consents: {
                createMany: {
                  data: [
                    {
                      purpose: 'terms',
                      version: '2026-11-30-v1',
                      grantedAt: new Date(),
                    },
                    {
                      purpose: 'privacy',
                      version: '2026-11-30-v1',
                      grantedAt: new Date(),
                    },
                  ],
                },
              },
            },
          });
        }, { timeout: 25000 });

        const recovery = new RecoveryService(createBarrierPrismaService(runtime, 2));
        const results = await Promise.allSettled([
          recovery.save(
            localDate,
            { gamblingStatus: 'NO', revision: 0, urgeLevel: 2 },
            { profileId, authUserId: authId, requestId: randomUUID() },
            randomUUID(),
          ),
          recovery.save(
            localDate,
            { gamblingStatus: 'NO', revision: 0, urgeLevel: 3 },
            { profileId, authUserId: authId, requestId: randomUUID() },
            randomUUID(),
          ),
        ]);

        const fulfilled = results.filter((r) => r.status === 'fulfilled');
        const rejected = results.filter((r) => r.status === 'rejected');
        expect(fulfilled).toHaveLength(1);
        expect(rejected).toHaveLength(1);
        expect((rejected[0] as PromiseRejectedResult).reason).toBeInstanceOf(
          ConflictException,
        );

        const rows = await direct.dailyCheckin.findMany({
          where: { userId: profileId },
        });
        expect(rows).toHaveLength(1);
      } finally {
        await direct.$transaction(async (tx) => {
          await tx.userMilestone.deleteMany({ where: { userId: profileId } });
          await tx.dailyCheckin.deleteMany({ where: { userId: profileId } });
          await tx.consent.deleteMany({ where: { userId: profileId } });
          await tx.idempotencyKey.deleteMany({ where: { userId: profileId } });
          await tx.auditLog.deleteMany({ where: { actorId: profileId } });
          await tx.userRole.deleteMany({ where: { userId: profileId } });
          await tx.profile.deleteMany({ where: { id: profileId } });
          await tx.$executeRaw`DELETE FROM auth.users WHERE id = ${authId}::uuid`;
        }, { timeout: 25000 });
      }
    }, 60000);

    it('serializes concurrent recordDebtPayment calls via FOR UPDATE OF d without negative outstanding or double expense', async () => {
      const authId = randomUUID();
      const profileId = randomUUID();
      const suffix = randomUUID().slice(0, 8);
      const financeDirect = new FinanceService({ getClient: () => runtime } as unknown as PrismaService);

      try {
        await direct.$transaction(async (tx) => {
          await tx.$executeRaw`INSERT INTO auth.users (id) VALUES (${authId}::uuid)`;
          await tx.profile.create({
            data: {
              id: profileId,
              authUserId: authId,
              username: `debt_race_${suffix}`,
              timezone: 'Asia/Jakarta',
              locale: 'id',
              status: 'ACTIVE',
              adultConfirmedAt: new Date(),
              roles: { create: { role: { connect: { code: 'USER' } } } },
            },
          });
        }, { timeout: 25000 });

        const debt = await financeDirect.createDebt(
          { profileId, timezone: 'Asia/Jakarta', requestId: randomUUID() },
          { creditorAlias: 'Koperasi Uji Balapan', initialAmountIdr: '1000000' },
          randomUUID(),
        );

        // Two simultaneous Rp600,000 payments against Rp1,000,000 debt:
        // Only ONE may succeed (leaving Rp400,000); the second MUST fail with 422.
        const concurrentFinance = new FinanceService(
          createBarrierPrismaService(runtime, 2),
        );
        const paidOnToday = dateLabel(localToday('Asia/Jakarta', new Date()));
        const results = await Promise.allSettled([
          concurrentFinance.recordDebtPayment(
            debt.id,
            { profileId, timezone: 'Asia/Jakarta', requestId: randomUUID() },
            { principalIdr: '600000', paidOn: paidOnToday },
            randomUUID(),
          ),
          concurrentFinance.recordDebtPayment(
            debt.id,
            { profileId, timezone: 'Asia/Jakarta', requestId: randomUUID() },
            { principalIdr: '600000', paidOn: paidOnToday },
            randomUUID(),
          ),
        ]);

        const fulfilled = results.filter((r) => r.status === 'fulfilled');
        const rejected = results.filter((r) => r.status === 'rejected');
        expect(fulfilled).toHaveLength(1);
        expect(rejected).toHaveLength(1);
        expect((rejected[0] as PromiseRejectedResult).reason).toBeInstanceOf(
          UnprocessableEntityException,
        );

        const debtAfter = await direct.debt.findUnique({ where: { id: debt.id } });
        expect(debtAfter?.outstandingIdr).toBe(400000n);
        expect(debtAfter?.status).toBe('ACTIVE');

        const paymentsAfter = await direct.debtPayment.findMany({
          where: { debtId: debt.id },
        });
        expect(paymentsAfter).toHaveLength(1);

        const txsAfter = await direct.transaction.findMany({
          where: { userId: profileId, sourceType: 'DEBT' },
        });
        expect(txsAfter).toHaveLength(1);
        expect(txsAfter[0]?.amountIdr).toBe(600000n);
      } finally {
        await direct.$transaction(async (tx) => {
          await tx.debtPayment.deleteMany({
            where: { debt: { userId: profileId } },
          });
          await tx.debt.deleteMany({ where: { userId: profileId } });
          await tx.transaction.deleteMany({ where: { userId: profileId } });
          await tx.idempotencyKey.deleteMany({ where: { userId: profileId } });
          await tx.auditLog.deleteMany({ where: { actorId: profileId } });
          await tx.userRole.deleteMany({ where: { userId: profileId } });
          await tx.profile.deleteMany({ where: { id: profileId } });
          await tx.$executeRaw`DELETE FROM auth.users WHERE id = ${authId}::uuid`;
        }, { timeout: 25000 });
      }
    }, 60000);

    it('serializes concurrent Karya-to-Finance imports with distinct keys and creates exactly one active transaction', async () => {
      const partnerAuthId = randomUUID();
      const workerAuthId = randomUUID();
      const partnerProfileId = randomUUID();
      const workerProfileId = randomUUID();
      const partnerId = randomUUID();
      const jobId = randomUUID();
      const assignmentId = randomUUID();
      const paymentId = randomUUID();
      const suffix = randomUUID().slice(0, 8);
      const confirmedAt = new Date('2026-12-03T10:00:00.000Z');

      try {
        await direct.$transaction(async (tx) => {
          for (const [aid, pid, uname] of [
            [partnerAuthId, partnerProfileId, `imp_p_${suffix}`],
            [workerAuthId, workerProfileId, `imp_w_${suffix}`],
          ] as const) {
            await tx.$executeRaw`INSERT INTO auth.users (id) VALUES (${aid}::uuid)`;
            await tx.profile.create({
              data: {
                id: pid,
                authUserId: aid,
                username: uname,
                timezone: 'Asia/Jakarta',
                locale: 'id',
                status: 'ACTIVE',
                adultConfirmedAt: new Date(),
                roles: { create: { role: { connect: { code: 'USER' } } } },
              },
            });
          }

          await tx.partner.create({
            data: {
              id: partnerId,
              ownerId: partnerProfileId,
              displayName: `Mitra Impor ${suffix}`,
              description: 'Mitra sintetis untuk uji balapan impor Karya.',
              demoOnly: false,
              status: 'VERIFIED',
              verifiedAt: confirmedAt,
            },
          });

          await tx.job.create({
            data: {
              id: jobId,
              partnerId,
              title: `Pekerjaan Impor ${suffix}`,
              description: 'Pekerjaan sintetis terkonfirmasi.',
              instructions: 'Instruksi sintetis.',
              deliverableType: 'TEXT',
              acceptanceCriteria: 'Kriteria sintetis.',
              estimatedMinutes: 30,
              rewardIdr: 125000n,
              quota: 1,
              claimedCount: 1,
              deadlineAt: new Date(Date.now() + 86_400_000),
              revisionLimit: 1,
              paymentCommitment: 'Transfer manual.',
              fundingStatus: 'CONFIRMED',
              status: 'OPEN',
              demoOnly: false,
            },
          });

          await tx.jobAssignment.create({
            data: {
              id: assignmentId,
              jobId,
              workerId: workerProfileId,
              status: 'PAID',
              titleSnapshot: `Pekerjaan Impor ${suffix}`,
              instructionsSnapshot: 'Instruksi sintetis.',
              deliverableTypeSnapshot: 'TEXT',
              criteriaSnapshot: 'Kriteria sintetis.',
              rewardSnapshot: 125000n,
              deadlineSnapshot: new Date(Date.now() + 86_400_000),
              revisionLimitSnapshot: 1,
              paymentCommitmentSnapshot: 'Transfer manual.',
              demoOnlySnapshot: false,
              fundingStatusSnapshot: 'CONFIRMED',
            },
          });

          await tx.jobPayment.create({
            data: {
              id: paymentId,
              assignmentId,
              amountIdr: 125000n,
              status: 'CONFIRMED',
              payerId: partnerProfileId,
              receiverId: workerProfileId,
              paidClaimedAt: confirmedAt,
              confirmedAt,
            },
          });
        }, { timeout: 25000 });

        const concurrentFinance = new FinanceService(
          createBarrierPrismaService(runtime, 2),
        );
        const [first, second] = await Promise.all([
          concurrentFinance.importKaryaPayment(
            paymentId,
            {
              profileId: workerProfileId,
              timezone: 'Asia/Jakarta',
              requestId: randomUUID(),
            },
            { confirmImport: true },
            randomUUID(),
          ),
          concurrentFinance.importKaryaPayment(
            paymentId,
            {
              profileId: workerProfileId,
              timezone: 'Asia/Jakarta',
              requestId: randomUUID(),
            },
            { confirmImport: true },
            randomUUID(),
          ),
        ]);

        expect(first.transaction.id).toBe(second.transaction.id);
        expect(
          [first.alreadyImported, second.alreadyImported].sort(
            (a, b) => Number(a) - Number(b),
          ),
        ).toEqual([false, true]);

        const txsAfter = await direct.transaction.findMany({
          where: {
            userId: workerProfileId,
            sourceType: 'KARYA',
            sourceId: paymentId,
          },
        });
        expect(txsAfter).toHaveLength(1);
        expect(txsAfter[0]?.amountIdr).toBe(125000n);
      } finally {
        await direct.$transaction(async (tx) => {
          await tx.transaction.deleteMany({
            where: { userId: workerProfileId },
          });
          await tx.jobPayment.deleteMany({ where: { id: paymentId } });
          await tx.jobAssignment.deleteMany({ where: { id: assignmentId } });
          await tx.job.deleteMany({ where: { id: jobId } });
          await tx.partner.deleteMany({ where: { id: partnerId } });
          for (const pid of [workerProfileId, partnerProfileId]) {
            await tx.idempotencyKey.deleteMany({ where: { userId: pid } });
            await tx.auditLog.deleteMany({ where: { actorId: pid } });
            await tx.userRole.deleteMany({ where: { userId: pid } });
            await tx.profile.deleteMany({ where: { id: pid } });
          }
          for (const aid of [workerAuthId, partnerAuthId]) {
            await tx.$executeRaw`DELETE FROM auth.users WHERE id = ${aid}::uuid`;
          }
        }, { timeout: 25000 });
      }
    }, 60000);
  },
);
