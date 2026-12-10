import { randomUUID } from 'node:crypto';
import {
  ConflictException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { PrismaPg } from '@prisma/adapter-pg';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { PrismaClient } from '../src/generated/prisma/client.js';
import {
  ConsultationService,
  type ConsultationActor,
} from '../src/modules/consultation/consultation.service.js';
import type { PrismaService } from '../src/modules/database/prisma.service.js';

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

// Opt-in real-PostgreSQL F06 booking expiry & state machine integration suite.
// Creates isolated synthetic records in pulih-development and cleans them up in finally.
describe.skipIf(process.env.CONSULTATION_CONCURRENCY_TEST !== '1')(
  'F06 Consultation booking expiry & concurrency integration suite on development PostgreSQL',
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
        process.env.APP_ENCRYPTION_KEY = Buffer.alloc(32, 37).toString('base64');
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

    it('enforces expiry checks before sweep, serializes concurrent races, prevents double booking/release, and transitions conversations to READ_ONLY', async () => {
      const userAAuthId = randomUUID();
      const userBAuthId = randomUUID();
      const proAuthId = randomUUID();
      const adminAuthId = randomUUID();
      const userAId = randomUUID();
      const userBId = randomUUID();
      const proUserId = randomUUID();
      const adminId = randomUUID();
      const proOwnedId = randomUUID();
      const proSandboxId = randomUUID();
      const slot1Id = randomUUID();
      const slot2Id = randomUUID();
      const slot3Id = randomUUID();
      const slotPastId = randomUUID();
      const slotSandboxId = randomUUID();
      const suffix = randomUUID().slice(0, 8);

      const userAActor: ConsultationActor = {
        profileId: userAId,
        roles: ['USER'],
        requestId: randomUUID(),
      };
      const userBActor: ConsultationActor = {
        profileId: userBId,
        roles: ['USER'],
        requestId: randomUUID(),
      };
      const proActor: ConsultationActor = {
        profileId: proUserId,
        roles: ['USER', 'PROFESSIONAL'],
        requestId: randomUUID(),
      };
      const adminActor: ConsultationActor = {
        profileId: adminId,
        roles: ['USER', 'ADMIN'],
        requestId: randomUUID(),
      };

      const futureStart1 = new Date(Date.now() + 48 * 3_600_000);
      const futureEnd1 = new Date(futureStart1.getTime() + 30 * 60_000);
      const futureStart2 = new Date(Date.now() + 72 * 3_600_000);
      const futureEnd2 = new Date(futureStart2.getTime() + 30 * 60_000);
      const futureStart3 = new Date(Date.now() + 96 * 3_600_000);
      const futureEnd3 = new Date(futureStart3.getTime() + 30 * 60_000);
      const pastStart = new Date(Date.now() - 2 * 3_600_000);
      const pastEnd = new Date(Date.now() - 90 * 60_000);
      const futureStartSb = new Date(Date.now() + 120 * 3_600_000);
      const futureEndSb = new Date(futureStartSb.getTime() + 30 * 60_000);

      try {
        await direct.$transaction(
          async (tx) => {
            for (const [authId, profileId, uname, roles] of [
              [userAAuthId, userAId, `f06_ua_${suffix}`, ['USER']],
              [userBAuthId, userBId, `f06_ub_${suffix}`, ['USER']],
              [proAuthId, proUserId, `f06_pro_${suffix}`, ['USER', 'PROFESSIONAL']],
              [adminAuthId, adminId, `f06_adm_${suffix}`, ['USER', 'ADMIN']],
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

            await tx.professional.createMany({
              data: [
                {
                  id: proOwnedId,
                  userId: proUserId,
                  displayName: `Konselor Owned ${suffix} (Mode Sandbox)`,
                  category: 'COUNSELOR',
                  specialties: ['Pemulihan kebiasaan digital'],
                  serviceScope: 'Simulasi non-klinis.',
                  bio: 'Fixture uji F06 owned professional.',
                  demoOnly: true,
                  verificationStatus: 'VERIFIED',
                  verifiedAt: new Date(),
                  active: true,
                },
                {
                  id: proSandboxId,
                  userId: null,
                  displayName: `Konselor Admin Sandbox ${suffix} (Mode Sandbox)`,
                  category: 'COUNSELOR',
                  specialties: ['Pemulihan kebiasaan digital'],
                  serviceScope: 'Simulasi non-klinis.',
                  bio: 'Fixture uji F06 unowned sandbox professional.',
                  demoOnly: true,
                  verificationStatus: 'VERIFIED',
                  verifiedAt: new Date(),
                  active: true,
                },
              ],
            });

            await tx.availabilitySlot.createMany({
              data: [
                {
                  id: slot1Id,
                  professionalId: proOwnedId,
                  startsAt: futureStart1,
                  endsAt: futureEnd1,
                  kind: 'FREE_INTRO',
                  feeIdr: 0n,
                  status: 'OPEN',
                  demoOnly: true,
                },
                {
                  id: slot2Id,
                  professionalId: proOwnedId,
                  startsAt: futureStart2,
                  endsAt: futureEnd2,
                  kind: 'FREE_INTRO',
                  feeIdr: 0n,
                  status: 'OPEN',
                  demoOnly: true,
                },
                {
                  id: slot3Id,
                  professionalId: proOwnedId,
                  startsAt: futureStart3,
                  endsAt: futureEnd3,
                  kind: 'FREE_INTRO',
                  feeIdr: 0n,
                  status: 'OPEN',
                  demoOnly: true,
                },
                {
                  id: slotPastId,
                  professionalId: proOwnedId,
                  startsAt: pastStart,
                  endsAt: pastEnd,
                  kind: 'FREE_INTRO',
                  feeIdr: 0n,
                  status: 'OPEN',
                  demoOnly: true,
                },
                {
                  id: slotSandboxId,
                  professionalId: proSandboxId,
                  startsAt: futureStartSb,
                  endsAt: futureEndSb,
                  kind: 'FREE_INTRO',
                  feeIdr: 0n,
                  status: 'OPEN',
                  demoOnly: true,
                },
              ],
            });
          },
          { maxWait: 15000, timeout: 30000 },
        );

        const service = new ConsultationService({
          getClient: () => runtime,
        } as unknown as PrismaService);

        // 1 & 2. Concurrent double booking on OPEN slot1 -> max 1 succeeds
        const barrierCreate = new ConsultationService(
          createBarrierPrismaService(runtime, 2),
        );
        const keyCreateA = randomUUID();
        const keyCreateB = randomUUID();
        const raceBookResults = await Promise.allSettled([
          barrierCreate.createAppointment(
            { slotId: slot1Id, note: 'Booking A' },
            userAActor,
            keyCreateA,
          ),
          barrierCreate.createAppointment(
            { slotId: slot1Id, note: 'Booking B' },
            userBActor,
            keyCreateB,
          ),
        ]);
        const fulfilledBooks = raceBookResults.filter(
          (r): r is PromiseFulfilledResult<Awaited<ReturnType<ConsultationService['createAppointment']>>> =>
            r.status === 'fulfilled',
        );
        const rejectedBooks = raceBookResults.filter((r) => r.status === 'rejected');
        expect(fulfilledBooks).toHaveLength(1);
        expect(rejectedBooks).toHaveLength(1);
        const firstAppt = fulfilledBooks[0].value;
        const winnerActor =
          firstAppt.userId === userAId ? userAActor : userBActor;
        const winnerKey =
          firstAppt.userId === userAId ? keyCreateA : keyCreateB;
        const otherActor =
          firstAppt.userId === userAId ? userBActor : userAActor;
        expect(firstAppt.status).toBe('REQUESTED');
        expect(firstAppt.slot.status).toBe('HELD');

        // Idempotent retry on createAppointment returns same appointment
        const retryCreate = await service.createAppointment(
          { slotId: slot1Id, note: firstAppt.userId === userAId ? 'Booking A' : 'Booking B' },
          winnerActor,
          winnerKey,
        );
        expect(retryCreate.id).toBe(firstAppt.id);

        // Foreign user cannot confirm/cancel/reschedule
        await expect(
          service.confirmAppointment(firstAppt.id, otherActor, randomUUID()),
        ).rejects.toBeInstanceOf(ForbiddenException);
        await expect(
          service.cancelAppointment(firstAppt.id, {}, otherActor, randomUUID()),
        ).rejects.toBeInstanceOf(NotFoundException);

        // Partial unique index direct SQL check against active slot
        await expect(
          direct.$executeRaw`
            INSERT INTO pulih_private.appointments (id, slot_id, professional_id, user_id, status)
            VALUES (${randomUUID()}::uuid, ${slot1Id}::uuid, ${proOwnedId}::uuid, ${otherActor.profileId}::uuid, 'REQUESTED')
          `,
        ).rejects.toThrow(/appointments_active_slot_uidx|unique constraint/i);

        // 3. REQUESTED not yet expired remains REQUESTED after list/sweep
        await service.listAppointments(winnerActor);
        const activeCheck = await direct.appointment.findUnique({
          where: { id: firstAppt.id },
        });
        expect(activeCheck?.status).toBe('REQUESTED');

        // 4 & 7. REQUESTED past expiresAt BEFORE lazy sweep -> confirm MUST reject 409 and expire slot to OPEN
        await direct.appointment.update({
          where: { id: firstAppt.id },
          data: { expiresAt: new Date(Date.now() - 60_000) },
        });
        await expect(
          service.confirmAppointment(firstAppt.id, proActor, randomUUID()),
        ).rejects.toBeInstanceOf(ConflictException);

        const expiredAfterConfirmAttempt = await direct.appointment.findUnique({
          where: { id: firstAppt.id },
          include: { slot: true, conversation: true },
        });
        expect(expiredAfterConfirmAttempt?.status).toBe('EXPIRED');
        expect(expiredAfterConfirmAttempt?.slot.status).toBe('OPEN');
        expect(expiredAfterConfirmAttempt?.conversation).toBeNull();

        // 8. Re-book slot1 cleanly, expire expiresAt BEFORE sweep -> reschedule MUST reject 409 & expire slot1, keep slot2 OPEN
        const secondAppt = await service.createAppointment(
          { slotId: slot1Id },
          userAActor,
          randomUUID(),
        );
        await direct.appointment.update({
          where: { id: secondAppt.id },
          data: { expiresAt: new Date(Date.now() - 60_000) },
        });
        await expect(
          service.rescheduleAppointment(
            secondAppt.id,
            { newSlotId: slot2Id },
            userAActor,
            randomUUID(),
          ),
        ).rejects.toBeInstanceOf(ConflictException);

        const secondAfterResched = await direct.appointment.findUnique({
          where: { id: secondAppt.id },
        });
        const slot1AfterResched = await direct.availabilitySlot.findUnique({
          where: { id: slot1Id },
        });
        const slot2AfterResched = await direct.availabilitySlot.findUnique({
          where: { id: slot2Id },
        });
        expect(secondAfterResched?.status).toBe('EXPIRED');
        expect(slot1AfterResched?.status).toBe('OPEN');
        expect(slot2AfterResched?.status).toBe('OPEN');

        // 5. Slot HELD expired where startsAt is already in the past -> CLOSED
        const pastHeldApptId = randomUUID();
        await direct.$transaction(async (tx) => {
          await tx.availabilitySlot.update({
            where: { id: slotPastId },
            data: { status: 'HELD' },
          });
          await tx.appointment.create({
            data: {
              id: pastHeldApptId,
              slotId: slotPastId,
              professionalId: proOwnedId,
              userId: userAId,
              status: 'REQUESTED',
              demoOnly: true,
              expiresAt: new Date(Date.now() - 60_000),
            },
          });
        });
        await service.listProfessionalSlots(proOwnedId);
        const pastSlotAfterSweep = await direct.availabilitySlot.findUnique({
          where: { id: slotPastId },
        });
        const pastApptAfterSweep = await direct.appointment.findUnique({
          where: { id: pastHeldApptId },
        });
        expect(pastApptAfterSweep?.status).toBe('EXPIRED');
        expect(pastSlotAfterSweep?.status).toBe('CLOSED');

        // 9. Concurrent confirm vs lazy sweep on expired REQUESTED -> no contradictory state
        const thirdAppt = await service.createAppointment(
          { slotId: slot1Id },
          userAActor,
          randomUUID(),
        );
        await direct.appointment.update({
          where: { id: thirdAppt.id },
          data: { expiresAt: new Date(Date.now() - 60_000) },
        });
        const raceConfirmVsSweep = new ConsultationService(
          createBarrierPrismaService(runtime, 2),
        );
        const [confirmRes] = await Promise.allSettled([
          raceConfirmVsSweep.confirmAppointment(
            thirdAppt.id,
            proActor,
            randomUUID(),
          ),
          raceConfirmVsSweep.listProfessionalSlots(proOwnedId),
        ]);
        expect(confirmRes.status).toBe('rejected');
        const thirdFinal = await direct.appointment.findUnique({
          where: { id: thirdAppt.id },
          include: { slot: true, conversation: true },
        });
        expect(thirdFinal?.status).toBe('EXPIRED');
        expect(thirdFinal?.slot.status).toBe('OPEN');
        expect(thirdFinal?.conversation).toBeNull();

        // 10. Concurrent cancel vs reschedule on active appointment -> exactly 1 succeeds, 0 double release
        const fourthAppt = await service.createAppointment(
          { slotId: slot1Id },
          userAActor,
          randomUUID(),
        );
        const raceCancelVsResched = new ConsultationService(
          createBarrierPrismaService(runtime, 2),
        );
        const [cancelRes, reschedRes] = await Promise.allSettled([
          raceCancelVsResched.cancelAppointment(
            fourthAppt.id,
            { reason: 'Uji race cancel' },
            userAActor,
            randomUUID(),
          ),
          raceCancelVsResched.rescheduleAppointment(
            fourthAppt.id,
            { newSlotId: slot2Id },
            userAActor,
            randomUUID(),
          ),
        ]);
        const winCount = [cancelRes, reschedRes].filter(
          (r) => r.status === 'fulfilled',
        ).length;
        expect(winCount).toBe(1);

        const slot1PostRace = await direct.availabilitySlot.findUnique({
          where: { id: slot1Id },
        });
        const slot2PostRace = await direct.availabilitySlot.findUnique({
          where: { id: slot2Id },
        });
        expect(slot1PostRace?.status).toBe('OPEN');
        if (reschedRes.status === 'fulfilled') {
          expect(slot2PostRace?.status).toBe('HELD');
          // Cancel the rescheduled successor so slot2 releases cleanly
          await service.cancelAppointment(
            reschedRes.value.id,
            {},
            userAActor,
            randomUUID(),
          );
          const slot2Released = await direct.availabilitySlot.findUnique({
            where: { id: slot2Id },
          });
          expect(slot2Released?.status).toBe('OPEN');
        } else {
          expect(slot2PostRace?.status).toBe('OPEN');
        }

        // 15 & 16. Valid reschedule -> confirm -> complete + ADMIN Sandbox boundaries + conversation READ_ONLY
        const fifthAppt = await service.createAppointment(
          { slotId: slot1Id },
          userAActor,
          randomUUID(),
        );
        const moved = await service.rescheduleAppointment(
          fifthAppt.id,
          { newSlotId: slot3Id },
          userAActor,
          randomUUID(),
        );
        expect(moved.supersedesId).toBe(fifthAppt.id);

        // ADMIN cannot confirm proOwned (has userId != null)
        await expect(
          service.confirmAppointment(moved.id, adminActor, randomUUID()),
        ).rejects.toBeInstanceOf(ForbiddenException);

        const confirmed = await service.confirmAppointment(
          moved.id,
          proActor,
          randomUUID(),
        );
        expect(confirmed.status).toBe('CONFIRMED');
        expect(confirmed.slot.status).toBe('BOOKED');
        expect(confirmed.conversationId).toBeTruthy();

        const completed = await service.completeAppointment(
          moved.id,
          proActor,
          randomUUID(),
        );
        expect(completed.status).toBe('COMPLETED');
        const convAfterComplete = await direct.conversation.findUnique({
          where: { appointmentId: moved.id },
        });
        expect(convAfterComplete?.status).toBe('READ_ONLY');

        // ADMIN Sandbox confirm & complete works ONLY for unowned sandbox pro
        const sbAppt = await service.createAppointment(
          { slotId: slotSandboxId },
          userAActor,
          randomUUID(),
        );
        const sbConfirmed = await service.confirmAppointment(
          sbAppt.id,
          adminActor,
          randomUUID(),
        );
        expect(sbConfirmed.status).toBe('CONFIRMED');
        const sbCompleted = await service.completeAppointment(
          sbAppt.id,
          adminActor,
          randomUUID(),
        );
        expect(sbCompleted.status).toBe('COMPLETED');
      } finally {
        await direct.$transaction(
          async (tx) => {
            const convIds = (
              await tx.conversation.findMany({
                where: {
                  appointment: {
                    professionalId: { in: [proOwnedId, proSandboxId] },
                  },
                },
                select: { id: true },
              })
            ).map((c) => c.id);
            if (convIds.length > 0) {
              await tx.messagingOutbox.deleteMany({
                where: { conversationId: { in: convIds } },
              });
              await tx.message.deleteMany({
                where: { conversationId: { in: convIds } },
              });
              await tx.conversationMember.deleteMany({
                where: { conversationId: { in: convIds } },
              });
              await tx.conversation.deleteMany({
                where: { id: { in: convIds } },
              });
            }
            await tx.appointment.deleteMany({
              where: { professionalId: { in: [proOwnedId, proSandboxId] } },
            });
            await tx.availabilitySlot.deleteMany({
              where: { professionalId: { in: [proOwnedId, proSandboxId] } },
            });
            await tx.professional.deleteMany({
              where: { id: { in: [proOwnedId, proSandboxId] } },
            });
            for (const pid of [userAId, userBId, proUserId, adminId]) {
              await tx.notification.deleteMany({ where: { recipientId: pid } });
              await tx.idempotencyKey.deleteMany({ where: { userId: pid } });
              await tx.auditLog.deleteMany({ where: { actorId: pid } });
              await tx.userRole.deleteMany({ where: { userId: pid } });
              await tx.profile.deleteMany({ where: { id: pid } });
            }
            for (const aid of [
              userAAuthId,
              userBAuthId,
              proAuthId,
              adminAuthId,
            ]) {
              await tx.$executeRaw`DELETE FROM auth.users WHERE id = ${aid}::uuid`;
            }
          },
          { maxWait: 15000, timeout: 30000 },
        );
      }
    }, 90000);
  },
);
