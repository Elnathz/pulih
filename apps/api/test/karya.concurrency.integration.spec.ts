import { randomUUID } from 'node:crypto';
import { PrismaPg } from '@prisma/adapter-pg';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { SlotUnavailableException } from '../src/common/api-exception.filter.js';
import { PrismaClient } from '../src/generated/prisma/client.js';
import type { PrismaService } from '../src/modules/database/prisma.service.js';
import { KaryaService } from '../src/modules/karya/karya.service.js';
import { StorageService } from '../src/modules/karya/storage.service.js';

function simultaneousKaryaService(runtime: PrismaClient) {
  const backendIds = new Set<number>();
  let release!: () => void;
  let reject!: (error: Error) => void;
  const barrier = new Promise<void>((res, rej) => {
    release = res;
    reject = rej;
  });
  const timeout = setTimeout(
    () => reject(new Error('Two database sessions did not reach the claim barrier')),
    10000,
  );
  const database = {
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
            if (backendIds.size === 2) {
              clearTimeout(timeout);
              release();
            }
            await barrier;
            return action(tx);
          },
          { timeout: 20000, maxWait: 10000 },
        ),
    }),
  } as unknown as PrismaService;
  return { service: new KaryaService(database, new StorageService()) };
}

// Opt-in only: commits synthetic fixtures to dev DB and cleans them up in finally.
describe.skipIf(process.env.KARYA_CONCURRENCY_TEST !== '1')(
  'Karya last-seat claim concurrency on development database (WBS 4.2)',
  () => {
    let direct: PrismaClient;
    let runtime: PrismaClient;

    beforeAll(async () => {
      process.loadEnvFile('.env');
      if (!process.env.DIRECT_URL || !process.env.DATABASE_URL) {
        throw new Error('DIRECT_URL and DATABASE_URL are required');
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

    it('allows exactly one worker to claim the last remaining seat under concurrent transactions', async () => {
      const partnerAuthId = randomUUID();
      const worker1AuthId = randomUUID();
      const worker2AuthId = randomUUID();
      const partnerProfileId = randomUUID();
      const worker1Id = randomUUID();
      const worker2Id = randomUUID();
      const partnerId = randomUUID();
      const jobId = randomUUID();
      const suffix = randomUUID().slice(0, 8);

      try {
        await direct.$transaction(async (tx) => {
          for (const [authId, profileId, uname] of [
            [partnerAuthId, partnerProfileId, `karya_p_${suffix}`],
            [worker1AuthId, worker1Id, `karya_w1_${suffix}`],
            [worker2AuthId, worker2Id, `karya_w2_${suffix}`],
          ] as const) {
            await tx.$executeRaw`INSERT INTO auth.users (id) VALUES (${authId}::uuid)`;
            await tx.profile.create({
              data: {
                id: profileId,
                authUserId: authId,
                username: uname,
                timezone: 'Asia/Jakarta',
                locale: 'id',
                status: 'ACTIVE',
                adultConfirmedAt: new Date(),
                roles: { create: { role: { connect: { code: 'USER' } } } },
              },
            });
          }

          await tx.dailyCheckin.createMany({
            data: [worker1Id, worker2Id].flatMap((userId) =>
              [3, 7, 10].map((daysAgo) => ({
                userId,
                localDate: new Date(Date.now() - daysAgo * 86_400_000),
                timezoneAtEntry: 'Asia/Jakarta',
                gamblingStatus: 'SKIP' as const,
              })),
            ),
          });

          await tx.partner.create({
            data: {
              id: partnerId,
              ownerId: partnerProfileId,
              displayName: `Mitra Uji ${suffix}`,
              description: 'Mitra sintetis untuk uji konkurensi klaim kursi terakhir.',
              demoOnly: true,
              status: 'VERIFIED',
              verifiedAt: new Date(),
            },
          });

          await tx.job.create({
            data: {
              id: jobId,
              partnerId,
              title: `Uji Slot Terakhir ${suffix}`,
              description: 'Pekerjaan sintetis berkuota 1 untuk uji balapan.',
              instructions: 'Instruksi sintetis.',
              deliverableType: 'TEXT',
              acceptanceCriteria: 'Kriteria sintetis.',
              estimatedMinutes: 30,
              rewardIdr: 25000n,
              quota: 1,
              claimedCount: 0,
              deadlineAt: new Date(Date.now() + 86_400_000),
              revisionLimit: 1,
              paymentCommitment: 'Simulasi sandbox.',
              fundingStatus: 'SANDBOX_FUNDED',
              status: 'OPEN',
              demoOnly: true,
            },
          });
        }, { timeout: 30000 });

        const concurrent = simultaneousKaryaService(runtime);
        const results = await Promise.allSettled([
          concurrent.service.claimJob(
            jobId,
            { profileId: worker1Id, roles: ['USER'], requestId: randomUUID() },
            randomUUID(),
          ),
          concurrent.service.claimJob(
            jobId,
            { profileId: worker2Id, roles: ['USER'], requestId: randomUUID() },
            randomUUID(),
          ),
        ]);

        const fulfilled = results.filter((r) => r.status === 'fulfilled');
        const rejected = results.filter((r) => r.status === 'rejected');
        expect(fulfilled).toHaveLength(1);
        expect(rejected).toHaveLength(1);
        expect((rejected[0] as PromiseRejectedResult).reason).toBeInstanceOf(
          SlotUnavailableException,
        );

        const jobAfter = await direct.job.findUnique({
          where: { id: jobId },
          select: { claimedCount: true },
        });
        expect(jobAfter?.claimedCount).toBe(1);
      } finally {
        await direct.$transaction(async (tx) => {
          const assignments = await tx.jobAssignment.findMany({
            where: { jobId },
            select: { id: true },
          });
          const assignmentIds = assignments.map((a) => a.id);
          if (assignmentIds.length > 0) {
            await tx.jobStatusEvent.deleteMany({
              where: { assignmentId: { in: assignmentIds } },
            });
            await tx.jobAssignment.deleteMany({
              where: { id: { in: assignmentIds } },
            });
          }
          await tx.job.deleteMany({ where: { id: jobId } });
          await tx.partner.deleteMany({ where: { id: partnerId } });
          for (const pid of [worker1Id, worker2Id, partnerProfileId]) {
            await tx.idempotencyKey.deleteMany({ where: { userId: pid } });
            await tx.auditLog.deleteMany({ where: { actorId: pid } });
            await tx.dailyCheckin.deleteMany({ where: { userId: pid } });
            await tx.userRole.deleteMany({ where: { userId: pid } });
            await tx.profile.deleteMany({ where: { id: pid } });
          }
          for (const aid of [worker1AuthId, worker2AuthId, partnerAuthId]) {
            await tx.$executeRaw`DELETE FROM auth.users WHERE id = ${aid}::uuid`;
          }
        }, { timeout: 30000 });
      }
    }, 60000);
  },
);
