import { randomUUID } from 'node:crypto';
import { NotFoundException } from '@nestjs/common';
import { PrismaPg } from '@prisma/adapter-pg';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { PrismaClient } from '../src/generated/prisma/client.js';
import type { PrismaService } from '../src/modules/database/prisma.service.js';
import { StorageService } from '../src/modules/karya/storage.service.js';
import type { MessagingGateway } from '../src/modules/messaging/messaging.gateway.js';
import { MessagingService } from '../src/modules/messaging/messaging.service.js';

function createBarrierPrismaService(
  runtime: PrismaClient,
  expectedSessions = 2,
): PrismaService {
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
            const ids = await tx.$queryRaw<{ pid: number }[]>`
              SELECT pg_backend_pid() AS pid
            `;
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

function createGatewaySpy() {
  return {
    publishPending: vi.fn(async () => undefined),
    emitRead: vi.fn(),
    evictConversation: vi.fn(async () => undefined),
  };
}

// Opt-in real-PostgreSQL monotonic read-receipt concurrency integration suite.
// Uses synthetic profiles/records in pulih-development and removes them in finally.
describe.skipIf(process.env.MESSAGING_CONCURRENCY_TEST !== '1')(
  'F13 Monotonic read receipt concurrency integration suite on development PostgreSQL',
  () => {
    let direct: PrismaClient;
    let runtime: PrismaClient;

    beforeAll(async () => {
      process.loadEnvFile('.env');
      const dbUrl = process.env.DATABASE_URL ?? '';
      const directUrl = process.env.DIRECT_URL ?? '';
      if (!directUrl || !dbUrl) {
        throw new Error('DIRECT_URL and DATABASE_URL are required');
      }
      if (
        !dbUrl.includes('lbxwayciquyjskufsyjv') ||
        dbUrl.includes('eblintpbhbzmifkswgxd')
      ) {
        throw new Error('Refusing to run against non-development database');
      }
      if (!process.env.APP_ENCRYPTION_KEY) {
        process.env.APP_ENCRYPTION_KEY = Buffer.alloc(32, 31).toString('base64');
        process.env.KEY_VERSION = '1';
      }
      direct = new PrismaClient({
        adapter: new PrismaPg({ connectionString: directUrl }),
      });
      runtime = new PrismaClient({
        adapter: new PrismaPg({ connectionString: dbUrl }),
      });
      await Promise.all([direct.$connect(), runtime.$connect()]);
    }, 30000);

    afterAll(async () => {
      await Promise.all([direct?.$disconnect(), runtime?.$disconnect()]);
    });

    it('enforces monotonic read receipts across forward/backward/idempotent/tie-breaker/cross-conv/non-member and concurrent Pg races', async () => {
      const workerAuthId = randomUUID();
      const partnerAuthId = randomUUID();
      const strangerAuthId = randomUUID();
      const workerId = randomUUID();
      const partnerId = randomUUID();
      const strangerId = randomUUID();
      const partnerRecordId = randomUUID();
      const jobId = randomUUID();
      const assignmentAId = randomUUID();
      const assignmentBId = randomUUID();
      const convAId = randomUUID();
      const convBId = randomUUID();
      const m1Id = randomUUID();
      const m2Id = randomUUID();
      const mOtherConvId = randomUUID();
      // Deterministic pair with identical createdAt
      const sameA = '10000000-0000-4000-8000-000000000001';
      const sameB = '90000000-0000-4000-8000-000000000009';
      const suffix = randomUUID().slice(0, 8);
      const t1 = new Date('2026-12-10T01:00:00.000Z');
      const t2 = new Date('2026-12-10T02:00:00.000Z');
      const tSame = new Date('2026-12-10T03:00:00.000Z');

      try {
        await direct.$transaction(async (tx) => {
          for (const [authId, profileId, uname, roles] of [
            [workerAuthId, workerId, `msg_w_${suffix}`, ['USER']],
            [partnerAuthId, partnerId, `msg_p_${suffix}`, ['USER', 'PARTNER']],
            [strangerAuthId, strangerId, `msg_s_${suffix}`, ['USER']],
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
                roles: {
                  create: roles.map((code) => ({
                    role: { connect: { code } },
                  })),
                },
              },
            });
          }

          await tx.partner.create({
            data: {
              id: partnerRecordId,
              ownerId: partnerId,
              displayName: `Partner Msg Race ${suffix}`,
              description: 'Fixture uji monotonic read receipt',
              demoOnly: true,
              status: 'VERIFIED',
            },
          });

          const deadline = new Date(Date.now() + 86_400_000);
          await tx.job.create({
            data: {
              id: jobId,
              partnerId: partnerRecordId,
              title: `Uji Monotonic Read ${suffix}`,
              description: 'Fixture uji monotonic read receipt backend.',
              instructions: 'Hanya untuk tes otomatis.',
              deliverableType: 'TEXT',
              acceptanceCriteria: 'Lulus semua skenario monotonic.',
              estimatedMinutes: 30,
              rewardIdr: 25000n,
              quota: 2,
              deadlineAt: deadline,
              revisionLimit: 1,
              paymentCommitment: 'Simulasi Sandbox tes otomatis.',
              demoOnly: true,
              fundingStatus: 'SANDBOX_FUNDED',
              status: 'OPEN',
            },
          });

          await tx.jobAssignment.createMany({
            data: [
              {
                id: assignmentAId,
                jobId,
                workerId,
                status: 'ASSIGNED',
                titleSnapshot: `Uji Monotonic Read ${suffix}`,
                instructionsSnapshot: 'Hanya untuk tes otomatis.',
                deliverableTypeSnapshot: 'TEXT',
                criteriaSnapshot: 'Lulus semua skenario monotonic.',
                rewardSnapshot: 25000n,
                deadlineSnapshot: deadline,
                revisionLimitSnapshot: 1,
                paymentCommitmentSnapshot: 'Simulasi Sandbox tes otomatis.',
                demoOnlySnapshot: true,
                fundingStatusSnapshot: 'SANDBOX_FUNDED',
              },
              {
                id: assignmentBId,
                jobId,
                workerId: strangerId,
                status: 'ASSIGNED',
                titleSnapshot: `Uji Monotonic Read ${suffix}`,
                instructionsSnapshot: 'Hanya untuk tes otomatis.',
                deliverableTypeSnapshot: 'TEXT',
                criteriaSnapshot: 'Lulus semua skenario monotonic.',
                rewardSnapshot: 25000n,
                deadlineSnapshot: deadline,
                revisionLimitSnapshot: 1,
                paymentCommitmentSnapshot: 'Simulasi Sandbox tes otomatis.',
                demoOnlySnapshot: true,
                fundingStatusSnapshot: 'SANDBOX_FUNDED',
              },
            ],
          });

          await tx.conversation.create({
            data: {
              id: convAId,
              kind: 'JOB',
              assignmentId: assignmentAId,
              status: 'OPEN',
              members: {
                create: [{ userId: workerId }, { userId: partnerId }],
              },
            },
          });

          await tx.conversation.create({
            data: {
              id: convBId,
              kind: 'JOB',
              assignmentId: assignmentBId,
              status: 'OPEN',
              members: {
                create: [{ userId: strangerId }, { userId: partnerId }],
              },
            },
          });

          await tx.message.createMany({
            data: [
              {
                id: m1Id,
                conversationId: convAId,
                senderId: workerId,
                clientMessageId: randomUUID(),
                bodyCiphertext: 'cipher-m1',
                createdAt: t1,
              },
              {
                id: m2Id,
                conversationId: convAId,
                senderId: workerId,
                clientMessageId: randomUUID(),
                bodyCiphertext: 'cipher-m2',
                createdAt: t2,
              },
              {
                id: sameA,
                conversationId: convAId,
                senderId: workerId,
                clientMessageId: randomUUID(),
                bodyCiphertext: 'cipher-same-a',
                createdAt: tSame,
              },
              {
                id: sameB,
                conversationId: convAId,
                senderId: workerId,
                clientMessageId: randomUUID(),
                bodyCiphertext: 'cipher-same-b',
                createdAt: tSame,
              },
              {
                id: mOtherConvId,
                conversationId: convBId,
                senderId: strangerId,
                clientMessageId: randomUUID(),
                bodyCiphertext: 'cipher-other',
                createdAt: t1,
              },
            ],
          });
        }, { maxWait: 15000, timeout: 30000 });

        const gateway = createGatewaySpy();
        const service = new MessagingService(
          { getClient: () => runtime } as unknown as PrismaService,
          gateway as unknown as MessagingGateway,
          new StorageService(),
        );
        const partnerActor = {
          profileId: partnerId,
          roles: ['USER', 'PARTNER'],
          requestId: randomUUID(),
        };
        const strangerActor = {
          profileId: strangerId,
          roles: ['USER'],
          requestId: randomUUID(),
        };

        // Non-member rejected
        await expect(
          service.markRead(convAId, { lastReadMessageId: m1Id }, strangerActor),
        ).rejects.toBeInstanceOf(NotFoundException);

        // Message from another conversation rejected
        await expect(
          service.markRead(
            convAId,
            { lastReadMessageId: mOtherConvId },
            partnerActor,
          ),
        ).rejects.toBeInstanceOf(NotFoundException);
        expect(gateway.emitRead).not.toHaveBeenCalled();

        // 1. Read M1 -> advances to M1
        const r1 = await service.markRead(
          convAId,
          { lastReadMessageId: m1Id },
          partnerActor,
        );
        expect(r1.lastReadMessageId).toBe(m1Id);
        expect(gateway.emitRead).toHaveBeenCalledTimes(1);

        // 2. Read M2 -> advances to M2 (only 2 messages after M2: sameA, sameB)
        const r2 = await service.markRead(
          convAId,
          { lastReadMessageId: m2Id },
          partnerActor,
        );
        expect(r2.lastReadMessageId).toBe(m2Id);
        expect(gateway.emitRead).toHaveBeenCalledTimes(2);

        // 3. Read M2 again -> idempotent, does not re-emit socket event
        const r2Dup = await service.markRead(
          convAId,
          { lastReadMessageId: m2Id },
          partnerActor,
        );
        expect(r2Dup.lastReadMessageId).toBe(m2Id);
        expect(gateway.emitRead).toHaveBeenCalledTimes(2);

        // 4. Stale Read M1 after M2 -> anchor stays M2, does NOT emit socket event, unreadCount stays 2
        const rStale = await service.markRead(
          convAId,
          { lastReadMessageId: m1Id },
          partnerActor,
        );
        expect(rStale.lastReadMessageId).toBe(m2Id);
        expect(gateway.emitRead).toHaveBeenCalledTimes(2);

        const convsAfterStale = await service.listConversations(partnerActor);
        const convADto = convsAfterStale.find((c) => c.id === convAId);
        expect(convADto?.unreadCount).toBe(2);

        // 5. Same createdAt deterministic tie-breaker: read sameB then sameA -> stays sameB
        const rSameB = await service.markRead(
          convAId,
          { lastReadMessageId: sameB },
          partnerActor,
        );
        expect(rSameB.lastReadMessageId).toBe(sameB);
        expect(gateway.emitRead).toHaveBeenCalledTimes(3);

        const rSameA = await service.markRead(
          convAId,
          { lastReadMessageId: sameA },
          partnerActor,
        );
        expect(rSameA.lastReadMessageId).toBe(sameB);
        expect(gateway.emitRead).toHaveBeenCalledTimes(3);

        // 6. Concurrent markRead(m1) vs markRead(m2) on worker with real 2-connection Pg barrier
        const raceGateway = createGatewaySpy();
        const raceService = new MessagingService(
          createBarrierPrismaService(runtime, 2),
          raceGateway as unknown as MessagingGateway,
          new StorageService(),
        );
        const workerActor = {
          profileId: workerId,
          roles: ['USER'],
          requestId: randomUUID(),
        };

        await Promise.all([
          raceService.markRead(convAId, { lastReadMessageId: m1Id }, workerActor),
          raceService.markRead(convAId, { lastReadMessageId: m2Id }, workerActor),
        ]);

        const memberAfterMarkRace = await direct.conversationMember.findUnique({
          where: {
            conversationId_userId: { conversationId: convAId, userId: workerId },
          },
        });
        expect(memberAfterMarkRace?.lastReadMessageId).toBe(m2Id);

        // 6b. Deterministic stale-arrives-first-but-finishes-last race:
        // Tx1 (m1) enters $transaction first and pauses until Tx2 (sameB) commits.
        let staleEntered!: () => void;
        const waitStaleEntered = new Promise<void>((res) => {
          staleEntered = res;
        });
        let releaseStale!: () => void;
        const waitReleaseStale = new Promise<void>((res) => {
          releaseStale = res;
        });
        let txCall = 0;
        const delayedStaleGateway = createGatewaySpy();
        const delayedStaleService = new MessagingService(
          {
            getClient: () => ({
              ...runtime,
              $transaction: <T>(
                action: (
                  tx: Parameters<Parameters<PrismaClient['$transaction']>[0]>[0],
                ) => Promise<T>,
              ) =>
                runtime.$transaction(
                  async (tx) => {
                    txCall += 1;
                    if (txCall === 1) {
                      staleEntered();
                      await waitReleaseStale;
                    }
                    return action(tx);
                  },
                  { timeout: 25000, maxWait: 10000 },
                ),
            }),
          } as unknown as PrismaService,
          delayedStaleGateway as unknown as MessagingGateway,
          new StorageService(),
        );

        const delayedStalePromise = delayedStaleService.markRead(
          convAId,
          { lastReadMessageId: m1Id },
          workerActor,
        );
        await waitStaleEntered;
        const forwardWinner = await service.markRead(
          convAId,
          { lastReadMessageId: sameB },
          workerActor,
        );
        expect(forwardWinner.lastReadMessageId).toBe(sameB);
        releaseStale();
        const delayedStaleResult = await delayedStalePromise;
        expect(delayedStaleResult.lastReadMessageId).toBe(sameB);
        expect(delayedStaleGateway.emitRead).not.toHaveBeenCalled();

        // 7. Concurrent sendMessage (creates newer message) vs stale markRead(m1)
        const sendVsReadGateway = createGatewaySpy();
        const sendVsReadService = new MessagingService(
          createBarrierPrismaService(runtime, 2),
          sendVsReadGateway as unknown as MessagingGateway,
          new StorageService(),
        );

        const [sentMsg, staleReadResult] = await Promise.all([
          sendVsReadService.sendMessage(
            convAId,
            {
              clientMessageId: randomUUID(),
              text: 'Pesan terbaru saat tab lain masih mengirim baca lama.',
            },
            partnerActor,
          ),
          sendVsReadService.markRead(
            convAId,
            { lastReadMessageId: m1Id },
            partnerActor,
          ),
        ]);

        expect(staleReadResult).toBeDefined();
        const partnerMemberFinal = await direct.conversationMember.findUnique({
          where: {
            conversationId_userId: {
              conversationId: convAId,
              userId: partnerId,
            },
          },
        });
        expect(partnerMemberFinal?.lastReadMessageId).toBe(sentMsg.id);

        const convsFinal = await service.listConversations(partnerActor);
        expect(convsFinal.find((c) => c.id === convAId)?.unreadCount).toBe(0);
      } finally {
        await direct.$transaction(async (tx) => {
          await tx.messagingOutbox.deleteMany({
            where: { conversationId: { in: [convAId, convBId] } },
          });
          await tx.message.deleteMany({
            where: { conversationId: { in: [convAId, convBId] } },
          });
          await tx.conversationMember.deleteMany({
            where: { conversationId: { in: [convAId, convBId] } },
          });
          await tx.conversation.deleteMany({
            where: { id: { in: [convAId, convBId] } },
          });
          await tx.jobAssignment.deleteMany({
            where: { id: { in: [assignmentAId, assignmentBId] } },
          });
          await tx.job.deleteMany({ where: { id: jobId } });
          await tx.partner.deleteMany({ where: { id: partnerRecordId } });
          for (const pid of [workerId, partnerId, strangerId]) {
            await tx.notification.deleteMany({ where: { recipientId: pid } });
            await tx.auditLog.deleteMany({ where: { actorId: pid } });
            await tx.userRole.deleteMany({ where: { userId: pid } });
            await tx.profile.deleteMany({ where: { id: pid } });
          }
          for (const aid of [workerAuthId, partnerAuthId, strangerAuthId]) {
            await tx.$executeRaw`DELETE FROM auth.users WHERE id = ${aid}::uuid`;
          }
        }, { maxWait: 15000, timeout: 30000 });
      }
    }, 60000);
  },
);
