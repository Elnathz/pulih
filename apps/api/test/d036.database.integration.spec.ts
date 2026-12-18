import { randomUUID } from 'node:crypto';
import {
  BadRequestException,
  ConflictException,
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { PrismaPg } from '@prisma/adapter-pg';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { PrismaClient } from '../src/generated/prisma/client.js';
import { KaryaLevelRequiredException } from '../src/common/api-exception.filter.js';
import type { PrismaService } from '../src/modules/database/prisma.service.js';
import { FinanceService } from '../src/modules/finance/finance.service.js';
import { PAYDAY_DISCLAIMER } from '../src/modules/finance/payday-rules.js';
import { KaryaService } from '../src/modules/karya/karya.service.js';
import type { StorageService } from '../src/modules/karya/storage.service.js';
import { DashboardService } from '../src/modules/recovery/dashboard.service.js';
import { dateLabel, localToday } from '../src/modules/recovery/recovery-date.js';
import { RecoveryService } from '../src/modules/recovery/recovery.service.js';
import { UsersService } from '../src/modules/users/users.service.js';
import { assertDevelopmentDatabasePair } from './helpers/dev-db-guard.js';

// Opt-in real-PostgreSQL D-036 verification suite for hide_streak, F05 Payday Checklist,
// and user_skills / skillMatch / PAID promotion. Uses isolated synthetic fixtures in
// pulih-development and cleans up all created rows in finally.
describe.skipIf(process.env.D036_DB_TEST !== '1')(
  'D-036 Backend verification suite on development PostgreSQL (Issue #96)',
  () => {
    let direct: PrismaClient;
    let runtime: PrismaClient;

    beforeAll(async () => {
      process.loadEnvFile('.env');
      const { databaseUrl, directUrl } = assertDevelopmentDatabasePair({
        databaseUrl: process.env.DATABASE_URL,
        directUrl: process.env.DIRECT_URL,
      });
      if (!process.env.APP_ENCRYPTION_KEY) {
        process.env.APP_ENCRYPTION_KEY = Buffer.alloc(32, 41).toString('base64');
        process.env.KEY_VERSION = '1';
      }
      direct = new PrismaClient({
        adapter: new PrismaPg({ connectionString: directUrl.toString() }),
      });
      runtime = new PrismaClient({
        adapter: new PrismaPg({ connectionString: databaseUrl.toString() }),
      });
      await Promise.all([direct.$connect(), runtime.$connect()]);
    }, 30000);

    afterAll(async () => {
      await Promise.all([direct?.$disconnect(), runtime?.$disconnect()]);
    });

    it('verifies hideStreak, F05 Payday Checklist, and user_skills + PAID VERIFIED_WORK promotion on real PostgreSQL', async () => {
      const userAAuthId = randomUUID();
      const userBAuthId = randomUUID();
      const partnerAuthId = randomUUID();
      const userAId = randomUUID();
      const userBId = randomUUID();
      const partnerUserId = randomUUID();
      const partnerRecordId = randomUUID();
      const jobId = randomUUID();
      const suffix = randomUUID().slice(0, 8);
      const deadline = new Date(Date.now() + 5 * 86_400_000);
      let createdAssignmentId: string | null = null;
      let createdPaymentId: string | null = null;

      try {
        const skills = await direct.skill.findMany({
          where: { code: { in: ['CONTENT_WRITING', 'DATA_ENTRY', 'ADMIN_SUPPORT'] } },
          select: { id: true, code: true },
        });
        const writingSkill = skills.find((s) => s.code === 'CONTENT_WRITING');
        const adminSupportSkill = skills.find((s) => s.code === 'ADMIN_SUPPORT');
        if (!writingSkill || !adminSupportSkill) {
          throw new Error('Expected seeded Karya skills in pulih-development');
        }

        await direct.$transaction(
          async (tx) => {
            for (const [authId, profileId, uname, roles] of [
              [userAAuthId, userAId, `d036_ua_${suffix}`, ['USER']],
              [userBAuthId, userBId, `d036_ub_${suffix}`, ['USER']],
              [partnerAuthId, partnerUserId, `d036_p_${suffix}`, ['USER', 'PARTNER']],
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
                  consents: {
                    create: [
                      {
                        purpose: 'terms',
                        version: '2026-11-30-v1',
                        grantedAt: new Date(),
                      },
                      {
                        purpose: 'privacy',
                        version: '2026-12-07-v2',
                        grantedAt: new Date(),
                      },
                    ],
                  },
                },
              });
            }

            await tx.partner.create({
              data: {
                id: partnerRecordId,
                ownerId: partnerUserId,
                displayName: `Partner D036 ${suffix}`,
                description: 'Fixture uji D-036',
                demoOnly: true,
                status: 'VERIFIED',
              },
            });

            await tx.job.create({
              data: {
                id: jobId,
                partnerId: partnerRecordId,
                title: `Job Uji SkillMatch ${suffix}`,
                description: 'Fixture uji skillMatch dan promosi VERIFIED_WORK.',
                instructions: 'Kirim teks hasil.',
                deliverableType: 'TEXT',
                acceptanceCriteria: 'Teks singkat minimal 10 karakter.',
                estimatedMinutes: 30,
                rewardIdr: 50000n,
                quota: 2,
                deadlineAt: deadline,
                revisionLimit: 1,
                paymentCommitment: 'Simulasi Sandbox D-036.',
                demoOnly: true,
                fundingStatus: 'SANDBOX_FUNDED',
                status: 'OPEN',
                skillRequirements: {
                  create: [{ skillId: writingSkill.id, minLevel: 2 }],
                },
              },
            });

            // Seed ADMIN_VERIFIED skill on User A to verify self-service protection
            await tx.userSkill.create({
              data: {
                userId: userAId,
                skillId: adminSupportSkill.id,
                level: 3,
                source: 'ADMIN_VERIFIED',
                verifiedAt: new Date(),
              },
            });
          },
          { maxWait: 20000, timeout: 45000 },
        );

        const withLongTx = new Proxy(runtime, {
          get(target, prop, receiver) {
            if (prop === '$transaction') {
              return (
                arg: Parameters<PrismaClient['$transaction']>[0],
                opts?: Parameters<PrismaClient['$transaction']>[1],
              ) =>
                target.$transaction(arg as never, {
                  maxWait: 15000,
                  timeout: 25000,
                  ...(typeof opts === 'object' && opts !== null ? opts : {}),
                });
            }
            return Reflect.get(target, prop, receiver);
          },
        });
        const prismaSvc = { getClient: () => withLongTx } as unknown as PrismaService;
        const usersSvc = new UsersService(prismaSvc);
        const recoverySvc = new RecoveryService(prismaSvc);
        const dashboardSvc = new DashboardService(prismaSvc);
        const financeSvc = new FinanceService(prismaSvc);
        const storageStub = {
          assertObjectValid: vi.fn(async () => ({
            mime: 'image/png',
            sizeBytes: 1024,
          })),
        } as unknown as StorageService;
        const karyaSvc = new KaryaService(prismaSvc, storageStub);

        // === A. HIDE STREAK ===
        const initialProfile = await direct.profile.findUnique({
          where: { id: userAId },
          select: { hideStreak: true },
        });
        expect(initialProfile?.hideStreak).toBe(false);

        // Record Nyala NO check-ins across 3 consecutive days (ending yesterday) so today can later test relapse
        const now = new Date();
        const todayJakarta = localToday('Asia/Jakarta', now);
        const dateDaysAgo = (days: number) =>
          dateLabel(new Date(todayJakarta.getTime() - days * 86_400_000));
        for (const offset of [3, 2, 1]) {
          await direct.dailyCheckin.create({
            data: {
              id: randomUUID(),
              userId: userAId,
              localDate: new Date(`${dateDaysAgo(offset)}T00:00:00.000Z`),
              timezoneAtEntry: 'Asia/Jakarta',
              gamblingStatus: 'NO',
              urgeLevel: 2,
              triggers: ['STRESS'],
              revision: 1,
            },
          });
        }

        const dashBefore = await dashboardSvc.getDashboard(
          userAId,
          'Asia/Jakarta',
          30,
          false,
        );
        expect(dashBefore.recovery.hideStreak).toBe(false);
        expect(dashBefore.recovery.checkinStreak).toBeGreaterThanOrEqual(3);
        expect(dashBefore.recovery.confirmedNoStreak).toBeGreaterThanOrEqual(3);

        // Cross-account update rejected
        await expect(
          usersSvc.updateProfile(userBAuthId, userAId, { hideStreak: true }),
        ).rejects.toBeInstanceOf(NotFoundException);

        // Toggle hideStreak = true -> persists, authoritative numbers untouched
        const updatedProfile = await usersSvc.updateProfile(
          userAAuthId,
          userAId,
          { hideStreak: true },
        );
        expect(updatedProfile.hideStreak).toBe(true);

        const reloadedProfile = await direct.profile.findUnique({
          where: { id: userAId },
          select: { hideStreak: true },
        });
        expect(reloadedProfile?.hideStreak).toBe(true);

        const dashAfter = await dashboardSvc.getDashboard(
          userAId,
          'Asia/Jakarta',
          30,
          Boolean(reloadedProfile?.hideStreak),
        );
        expect(dashAfter.recovery.hideStreak).toBe(true);
        expect(dashAfter.recovery.checkinStreak).toBe(
          dashBefore.recovery.checkinStreak,
        );
        expect(dashAfter.recovery.confirmedNoStreak).toBe(
          dashBefore.recovery.confirmedNoStreak,
        );
        expect(dashAfter.recovery.milestones).toEqual(
          dashBefore.recovery.milestones,
        );
        expect(
          await direct.dailyCheckin.count({ where: { userId: userAId } }),
        ).toBe(3);

        // === B. PAYDAY CHECKLIST ===
        const finActorA = {
          profileId: userAId,
          timezone: 'Asia/Jakarta',
          requestId: randomUUID(),
        };
        const finActorB = {
          profileId: userBId,
          timezone: 'Asia/Jakarta',
          requestId: randomUUID(),
        };

        // Invalid range (0, 32), negative/zero/non-integer IDR, and invalid category rejected
        await expect(
          financeSvc.upsertPaydayPlan(
            finActorA,
            {
              paydayDay: 0,
              reminderOptIn: false,
              items: [{ label: 'Kebutuhan', targetIdr: '100000' }],
            },
            randomUUID(),
          ),
        ).rejects.toBeInstanceOf(UnprocessableEntityException);
        await expect(
          financeSvc.upsertPaydayPlan(
            finActorA,
            {
              paydayDay: 32,
              reminderOptIn: false,
              items: [{ label: 'Kebutuhan', targetIdr: '100000' }],
            },
            randomUUID(),
          ),
        ).rejects.toBeInstanceOf(UnprocessableEntityException);
        await expect(
          financeSvc.upsertPaydayPlan(
            finActorA,
            {
              paydayDay: 25,
              reminderOptIn: false,
              items: [{ label: 'Kebutuhan', targetIdr: '-50000' }],
            },
            randomUUID(),
          ),
        ).rejects.toBeInstanceOf(UnprocessableEntityException);
        await expect(
          financeSvc.upsertPaydayPlan(
            finActorA,
            {
              paydayDay: 25,
              reminderOptIn: false,
              items: [{ label: 'Kebutuhan', targetIdr: '0' }],
            },
            randomUUID(),
          ),
        ).rejects.toBeInstanceOf(UnprocessableEntityException);
        await expect(
          financeSvc.upsertPaydayPlan(
            finActorA,
            {
              paydayDay: 25,
              reminderOptIn: false,
              items: [{ label: 'Kebutuhan', targetIdr: 'abc' }],
            },
            randomUUID(),
          ),
        ).rejects.toBeInstanceOf(UnprocessableEntityException);
        await expect(
          financeSvc.upsertPaydayPlan(
            finActorA,
            {
              paydayDay: 25,
              reminderOptIn: false,
              items: [{ label: '<script>', targetIdr: '50000' }],
            },
            randomUUID(),
          ),
        ).rejects.toBeInstanceOf(UnprocessableEntityException);
        await expect(
          financeSvc.getPayday(finActorA, { cycleMonth: '2026-13' }),
        ).rejects.toBeInstanceOf(BadRequestException);

        // Create plan with paydayDay=31 & BigInt IDR > 32-bit int
        const savedPlan = await financeSvc.upsertPaydayPlan(
          finActorA,
          {
            paydayDay: 31,
            reminderOptIn: true,
            note: 'Sisihkan untuk kebutuhan pokok dulu',
            items: [
              { label: 'Kebutuhan pokok', targetIdr: '15000000000' },
              { label: 'Cicilan prioritas', targetIdr: '500000' },
            ],
          },
          randomUUID(),
        );
        expect(savedPlan.hasPlan).toBe(true);
        expect(savedPlan.totalTargetIdr).toBe('15000500000');
        expect(savedPlan.disclaimer).toBe(PAYDAY_DISCLAIMER);
        expect('walletBalance' in savedPlan).toBe(false);

        // Clamp edge cases for paydayDay=31 across Feb non-leap, Feb leap, Apr 30
        const febNonLeap = await financeSvc.getPayday(finActorA, {
          cycleMonth: '2026-02',
        });
        const febLeap = await financeSvc.getPayday(finActorA, {
          cycleMonth: '2028-02',
        });
        const aprShort = await financeSvc.getPayday(finActorA, {
          cycleMonth: '2026-04',
        });
        expect(febNonLeap.effectivePaydayDate).toBe('2026-02-28');
        expect(febLeap.effectivePaydayDate).toBe('2028-02-29');
        expect(aprShort.effectivePaydayDate).toBe('2026-04-30');

        const pItem1 = savedPlan.items[0].id;
        // Toggle item 1 checked in 2026-12 + verify User B IDOR rejected
        await expect(
          financeSvc.togglePaydayItem(
            '2026-12',
            pItem1,
            finActorB,
            { checked: true },
            randomUUID(),
          ),
        ).rejects.toBeInstanceOf(NotFoundException);

        const toggled = await financeSvc.togglePaydayItem(
          '2026-12',
          pItem1,
          finActorA,
          { checked: true },
          randomUUID(),
        );
        expect(toggled.completedCount).toBe(1);
        expect(toggled.completedTargetIdr).toBe('15000000000');

        // Cycle isolation: 2026-11 and 2027-01 stay unchecked
        const novCycle = await financeSvc.getPayday(finActorA, {
          cycleMonth: '2026-11',
        });
        expect(novCycle.completedCount).toBe(0);
        expect(novCycle.items.every((i) => !i.checked)).toBe(true);

        const janCycle = await financeSvc.getPayday(finActorA, {
          cycleMonth: '2027-01',
        });
        expect(janCycle.completedCount).toBe(0);
        expect(janCycle.items.every((i) => !i.checked)).toBe(true);

        // Uncheck works cleanly
        const unchecked = await financeSvc.togglePaydayItem(
          '2026-12',
          pItem1,
          finActorA,
          { checked: false },
          randomUUID(),
        );
        expect(unchecked.completedCount).toBe(0);

        // === C. USER SKILLS, SKILLMATCH & PAID PROMOTION ===
        const karyaWorkerA = {
          profileId: userAId,
          roles: ['USER'],
          requestId: randomUUID(),
        };
        const karyaWorkerB = {
          profileId: userBId,
          roles: ['USER'],
          requestId: randomUUID(),
        };
        const karyaPartner = {
          profileId: partnerUserId,
          roles: ['USER', 'PARTNER'],
          requestId: randomUUID(),
        };

        // Self-service validations & cross-account isolation
        await expect(
          karyaSvc.upsertMySkill('CONTENT_WRITING', { level: 3 }, karyaWorkerA),
        ).rejects.toBeInstanceOf(UnprocessableEntityException);
        await expect(
          karyaSvc.upsertMySkill('NON_EXISTENT_SKILL', { level: 1 }, karyaWorkerA),
        ).rejects.toBeInstanceOf(NotFoundException);

        const declared = await karyaSvc.upsertMySkill(
          'data_entry',
          { level: 1 },
          karyaWorkerA,
        );
        expect(declared.skillCode).toBe('DATA_ENTRY');
        expect(declared.level).toBe(1);
        expect(declared.source).toBe('SELF_DECLARED');

        const updatedDecl = await karyaSvc.upsertMySkill(
          'DATA_ENTRY',
          { level: 2 },
          karyaWorkerA,
        );
        expect(updatedDecl.level).toBe(2);

        const delDecl = await karyaSvc.deleteMySkill('DATA_ENTRY', karyaWorkerA);
        expect(delDecl.deleted).toBe(true);

        // ADMIN_VERIFIED cannot be overwritten or deleted self-service
        await expect(
          karyaSvc.upsertMySkill('ADMIN_SUPPORT', { level: 1 }, karyaWorkerA),
        ).rejects.toBeInstanceOf(ConflictException);
        await expect(
          karyaSvc.deleteMySkill('ADMIN_SUPPORT', karyaWorkerA),
        ).rejects.toBeInstanceOf(ConflictException);

        // Cross-account isolation: User B does not see User A's skills
        expect(await karyaSvc.listMySkills(karyaWorkerB)).toEqual([]);

        // SkillMatch on job detail before skill -> eligible: false, yet claimJob STILL succeeds (non-blocking)
        const jobView = await karyaSvc.getOpenJob(jobId, userAId);
        expect(jobView.skillMatch).toEqual({
          matchedCount: 0,
          totalRequired: 1,
          eligible: false,
        });

        await expect(karyaSvc.claimJob(jobId, karyaWorkerB, randomUUID()))
          .rejects.toBeInstanceOf(KaryaLevelRequiredException);
        expect(await direct.job.findUnique({ where: { id: jobId }, select: { claimedCount: true } }))
          .toMatchObject({ claimedCount: 0 });

        const claimed = await karyaSvc.claimJob(
          jobId,
          karyaWorkerA,
          randomUUID(),
        );
        createdAssignmentId = claimed.id;
        await karyaSvc.startAssignment(claimed.id, karyaWorkerA, randomUUID());
        const submitted = await karyaSvc.createSubmission(
          claimed.id,
          {
            textBody: 'Ringkasan draf lengkap untuk pengujian D-036.',
            files: [],
          },
          karyaWorkerA,
          randomUUID(),
        );
        const submissionsList = submitted.submissions ?? [];
        const latestSubId = submissionsList[submissionsList.length - 1]?.id;
        if (!latestSubId) throw new Error('Expected submission row');

        await karyaSvc.reviewSubmission(
          latestSubId,
          { decision: 'APPROVE', reason: 'Diterima untuk pengujian D-036.' },
          karyaPartner,
          randomUUID(),
        );

        const proofKey = `karya/assignments/${claimed.id}/payment-proof/${randomUUID()}-bukti.png`;
        const proofed = await karyaSvc.submitPaymentProof(
          claimed.id,
          { proofObjectKey: proofKey, amountIdr: '50000' },
          karyaPartner,
          randomUUID(),
        );
        createdPaymentId = proofed.payment?.id ?? null;

        const paid = await karyaSvc.confirmPayment(
          claimed.id,
          karyaWorkerA,
          randomUUID(),
        );
        expect(paid.status).toBe('PAID');

        // Verify CONTENT_WRITING automatically promoted to VERIFIED_WORK level 2
        const skillsAfterPaid = await karyaSvc.listMySkills(karyaWorkerA);
        const promoted = skillsAfterPaid.find(
          (s) => s.skillCode === 'CONTENT_WRITING',
        );
        expect(promoted).toMatchObject({
          skillCode: 'CONTENT_WRITING',
          level: 2,
          source: 'VERIFIED_WORK',
        });
        expect(promoted?.verifiedAt).toBeTruthy();

        // VERIFIED_WORK cannot be overwritten or deleted self-service
        await expect(
          karyaSvc.upsertMySkill('CONTENT_WRITING', { level: 1 }, karyaWorkerA),
        ).rejects.toBeInstanceOf(ConflictException);
        await expect(
          karyaSvc.deleteMySkill('CONTENT_WRITING', karyaWorkerA),
        ).rejects.toBeInstanceOf(ConflictException);

        // Relapse check-in (YES) must NEVER remove or downgrade user_skills
        await recoverySvc.save(
          dateDaysAgo(0),
          {
            gamblingStatus: 'YES',
            urgeLevel: 8,
            triggers: ['MONEY_STRESS'],
            revision: 0,
          },
          {
            profileId: userAId,
            authUserId: userAAuthId,
            requestId: randomUUID(),
          },
          randomUUID(),
        );
        const skillsAfterRelapse = await karyaSvc.listMySkills(karyaWorkerA);
        expect(
          skillsAfterRelapse.find((s) => s.skillCode === 'CONTENT_WRITING'),
        ).toMatchObject({ level: 2, source: 'VERIFIED_WORK' });
        expect(
          skillsAfterRelapse.find((s) => s.skillCode === 'ADMIN_SUPPORT'),
        ).toMatchObject({ level: 3, source: 'ADMIN_VERIFIED' });
      } finally {
        await direct.$transaction(
          async (tx) => {
            const jobAssignments = await tx.jobAssignment.findMany({
              where: { jobId },
              select: { id: true },
            });
            const assignmentIds = Array.from(
              new Set([
                ...(createdAssignmentId ? [createdAssignmentId] : []),
                ...jobAssignments.map((a) => a.id),
              ]),
            );
            if (assignmentIds.length > 0) {
              await tx.jobStatusEvent.deleteMany({
                where: { assignmentId: { in: assignmentIds } },
              });
              await tx.jobReview.deleteMany({
                where: { submission: { assignmentId: { in: assignmentIds } } },
              });
              await tx.jobSubmission.deleteMany({
                where: { assignmentId: { in: assignmentIds } },
              });
              await tx.jobPayment.deleteMany({
                where: {
                  OR: [
                    ...(createdPaymentId ? [{ id: createdPaymentId }] : []),
                    { assignmentId: { in: assignmentIds } },
                  ],
                },
              });
              await tx.jobAssignment.deleteMany({
                where: { id: { in: assignmentIds } },
              });
            }
            await tx.jobSkillRequirement.deleteMany({ where: { jobId } });
            await tx.job.deleteMany({ where: { id: jobId } });
            await tx.partner.deleteMany({ where: { id: partnerRecordId } });
            for (const pid of [userAId, userBId, partnerUserId]) {
              await tx.paydayCheckCompletion.deleteMany({
                where: { userId: pid },
              });
              const plans = await tx.paydayPlan.findMany({
                where: { userId: pid },
                select: { id: true },
              });
              if (plans.length > 0) {
                await tx.paydayPlanItem.deleteMany({
                  where: { planId: { in: plans.map((p) => p.id) } },
                });
                await tx.paydayPlan.deleteMany({ where: { userId: pid } });
              }
              await tx.userSkill.deleteMany({ where: { userId: pid } });
              await tx.userMilestone.deleteMany({ where: { userId: pid } });
              await tx.dailyCheckin.deleteMany({ where: { userId: pid } });
              await tx.notification.deleteMany({ where: { recipientId: pid } });
              await tx.idempotencyKey.deleteMany({ where: { userId: pid } });
              await tx.auditLog.deleteMany({ where: { actorId: pid } });
              await tx.consent.deleteMany({ where: { userId: pid } });
              await tx.userRole.deleteMany({ where: { userId: pid } });
              await tx.profile.deleteMany({ where: { id: pid } });
            }
            for (const aid of [userAAuthId, userBAuthId, partnerAuthId]) {
              await tx.$executeRaw`DELETE FROM auth.users WHERE id = ${aid}::uuid`;
            }
          },
          { maxWait: 20000, timeout: 45000 },
        );
      }
    }, 180000);
  },
);
