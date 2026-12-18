import {
  ForbiddenException,
  UnauthorizedException,
  type INestApplication,
} from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/app.setup.js';
import { AuthService } from '../src/modules/auth/auth.service.js';
import { PrismaService } from '../src/modules/database/prisma.service.js';
import { PAYDAY_DISCLAIMER } from '../src/modules/finance/payday-rules.js';

const USER_A_ID = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const USER_B_ID = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
const AUTH_A_ID = '11111111-1111-4111-8111-111111111111';
const AUTH_B_ID = '22222222-2222-4222-8222-222222222222';
const SKILL_DATA_ID = '33333333-3333-4333-8333-333333333333';
const SKILL_WRITE_ID = '44444444-4444-4444-8444-444444444444';
const JOB_ID = '55555555-5555-4555-8555-555555555555';
const PARTNER_ID = '66666666-6666-4666-8666-666666666666';

function makeInMemoryD036Prisma() {
  const now = new Date('2026-12-09T12:00:00.000Z');
  const profiles = new Map<
    string,
    {
      id: string;
      authUserId: string;
      username: string;
      timezone: string;
      locale: string;
      status: 'ACTIVE';
      adultConfirmedAt: Date;
      hideStreak: boolean;
      roles: { role: { code: string } }[];
    }
  >([
    [
      USER_A_ID,
      {
        id: USER_A_ID,
        authUserId: AUTH_A_ID,
        username: 'usera',
        timezone: 'Asia/Jakarta',
        locale: 'id',
        status: 'ACTIVE',
        adultConfirmedAt: now,
        hideStreak: false,
        roles: [{ role: { code: 'USER' } }],
      },
    ],
    [
      USER_B_ID,
      {
        id: USER_B_ID,
        authUserId: AUTH_B_ID,
        username: 'userb',
        timezone: 'Asia/Jakarta',
        locale: 'id',
        status: 'ACTIVE',
        adultConfirmedAt: now,
        hideStreak: false,
        roles: [{ role: { code: 'USER' } }],
      },
    ],
  ]);

  const skills = new Map([
    [
      'DATA_ENTRY',
      { id: SKILL_DATA_ID, code: 'DATA_ENTRY', name: 'Entri Data', active: true },
    ],
    [
      'WRITING',
      { id: SKILL_WRITE_ID, code: 'WRITING', name: 'Penulisan Ringkas', active: true },
    ],
  ]);

  const userSkills = new Map<
    string,
    {
      userId: string;
      skillId: string;
      level: number;
      source: 'SELF_DECLARED' | 'VERIFIED_WORK' | 'ADMIN_VERIFIED';
      verifiedAt: Date | null;
      updatedAt: Date;
    }
  >();

  const skillById = (id: string) =>
    [...skills.values()].find((item) => item.id === id)!;

  const jobRow = {
    id: JOB_ID,
    partnerId: PARTNER_ID,
    title: 'Rapikan Katalog UMKM',
    description: 'Rapikan tabel produk UMKM',
    instructions: 'Ikuti format CSV',
    deliverableType: 'FILE_ONLY',
    acceptanceCriteria: 'Semua kolom terisi',
    estimatedMinutes: 45,
    rewardIdr: 50000n,
    quota: 3,
    claimedCount: 1,
    deadlineAt: new Date(Date.now() + 7 * 86_400_000),
    revisionLimit: 2,
    paymentCommitment: 'Transfer maksimal 3 hari kerja',
    fundingStatus: 'SANDBOX_FUNDED',
    status: 'OPEN',
    demoOnly: true,
    revision: 1,
    reviewReasonCode: null,
    reviewNote: null,
    createdAt: now,
    updatedAt: now,
    partner: {
      id: PARTNER_ID,
      displayName: 'Studio Aksara (Sandbox)',
      demoOnly: true,
      status: 'VERIFIED',
      verifiedAt: now,
    },
    skillRequirements: [
      { minLevel: 1, skill: skills.get('DATA_ENTRY')! },
      { minLevel: 2, skill: skills.get('WRITING')! },
    ],
  };

  const paydayPlans = new Map<
    string,
    {
      id: string;
      userId: string;
      paydayDay: number;
      reminderOptIn: boolean;
      noteCiphertext: string | null;
      createdAt: Date;
      updatedAt: Date;
    }
  >();
  const paydayItems = new Map<
    string,
    {
      id: string;
      planId: string;
      label: string;
      targetIdr: bigint;
      sortOrder: number;
      active: boolean;
      createdAt: Date;
      updatedAt: Date;
    }
  >();
  const paydayCompletions = new Map<
    string,
    {
      id: string;
      userId: string;
      itemId: string;
      cycleMonth: string;
      completedAt: Date;
    }
  >();
  const idempotency = new Map<string, Record<string, unknown>>();
  const auditLogs: Array<Record<string, unknown>> = [];

  const client = {
    $queryRaw: vi.fn(async (strings: TemplateStringsArray) => {
      const sql = Array.isArray(strings) ? strings.join(' ') : '';
      if (sql.includes('pulih_private.profiles')) {
        return [{ id: USER_A_ID }];
      }
      return [
        {
          asOfDate: '2026-12-09',
          checkinStreak: 5,
          confirmedNoStreak: 4,
          totalCheckins: 9,
          confirmedNoDays: 7,
          skippedDays: 1,
          emptyDays: 1,
        },
      ];
    }),
    consent: {
      findMany: vi.fn(async () => [{ purpose: 'terms' }, { purpose: 'privacy' }]),
      findFirst: vi.fn(async () => null),
    },
    profile: {
      updateMany: vi.fn(
        async ({
          where,
          data,
        }: {
          where: { id: string };
          data: { username?: string; timezone?: string; hideStreak?: boolean };
        }) => {
          const existing = profiles.get(where.id);
          if (!existing) return { count: 0 };
          if (data.username !== undefined) existing.username = data.username;
          if (data.timezone !== undefined) existing.timezone = data.timezone;
          if (data.hideStreak !== undefined) existing.hideStreak = data.hideStreak;
          return { count: 1 };
        },
      ),
      findUnique: vi.fn(async ({ where }: { where: { id: string } }) => {
        return profiles.get(where.id) ?? null;
      }),
    },
    dailyCheckin: {
      findMany: vi.fn(async () => []),
    },
    milestone: {
      findMany: vi.fn(async () => []),
    },
    userMilestone: {
      findMany: vi.fn(async () => []),
    },
    interventionSession: {
      count: vi.fn(async () => 0),
      findFirst: vi.fn(async () => null),
    },
    skill: {
      findMany: vi.fn(async () => [...skills.values()]),
      findUnique: vi.fn(async ({ where }: { where: { code: string } }) => {
        return skills.get(where.code) ?? null;
      }),
    },
    userSkill: {
      findMany: vi.fn(async ({ where }: { where: { userId: string } }) => {
        return [...userSkills.values()]
          .filter((row) => row.userId === where.userId)
          .map((row) => ({ ...row, skill: skillById(row.skillId) }))
          .sort((a, b) => a.skill.code.localeCompare(b.skill.code));
      }),
      findUnique: vi.fn(
        async ({
          where,
        }: {
          where: { userId_skillId: { userId: string; skillId: string } };
        }) => {
          const key = `${where.userId_skillId.userId}:${where.userId_skillId.skillId}`;
          return userSkills.get(key) ?? null;
        },
      ),
      upsert: vi.fn(
        async ({
          where,
          create,
          update,
        }: {
          where: { userId_skillId: { userId: string; skillId: string } };
          create: {
            userId: string;
            skillId: string;
            level: number;
            source: 'SELF_DECLARED' | 'VERIFIED_WORK' | 'ADMIN_VERIFIED';
            verifiedAt: Date | null;
          };
          update: {
            level: number;
            source: 'SELF_DECLARED' | 'VERIFIED_WORK' | 'ADMIN_VERIFIED';
            verifiedAt: Date | null;
          };
        }) => {
          const key = `${where.userId_skillId.userId}:${where.userId_skillId.skillId}`;
          const existing = userSkills.get(key);
          const next = existing
            ? { ...existing, ...update, updatedAt: new Date() }
            : { ...create, updatedAt: new Date() };
          userSkills.set(key, next);
          return next;
        },
      ),
      delete: vi.fn(
        async ({
          where,
        }: {
          where: { userId_skillId: { userId: string; skillId: string } };
        }) => {
          const key = `${where.userId_skillId.userId}:${where.userId_skillId.skillId}`;
          const existing = userSkills.get(key);
          userSkills.delete(key);
          return existing;
        },
      ),
    },
    job: {
      findMany: vi.fn(async () => [jobRow]),
      findUnique: vi.fn(async ({ where }: { where: { id: string } }) =>
        where.id === JOB_ID ? jobRow : null,
      ),
    },
    paydayPlan: {
      findUnique: vi.fn(
        async ({
          where,
          include,
        }: {
          where: { userId: string };
          include?: {
            items?: {
              include?: { completions?: { where?: { cycleMonth?: string } } };
            };
          };
        }) => {
          const plan = [...paydayPlans.values()].find(
            (row) => row.userId === where.userId,
          );
          if (!plan) return null;
          const cycleMonth = include?.items?.include?.completions?.where?.cycleMonth;
          const items = [...paydayItems.values()]
            .filter((item) => item.planId === plan.id)
            .sort((a, b) => a.sortOrder - b.sortOrder || a.id.localeCompare(b.id))
            .map((item) => ({
              ...item,
              completions: [...paydayCompletions.values()].filter(
                (comp) =>
                  comp.itemId === item.id &&
                  (cycleMonth === undefined || comp.cycleMonth === cycleMonth),
              ),
            }));
          return { ...plan, items };
        },
      ),
      create: vi.fn(
        async ({
          data,
        }: {
          data: {
            id: string;
            userId: string;
            paydayDay: number;
            reminderOptIn: boolean;
            noteCiphertext: string | null;
          };
        }) => {
          const row = { ...data, createdAt: new Date(), updatedAt: new Date() };
          paydayPlans.set(row.id, row);
          return row;
        },
      ),
      update: vi.fn(
        async ({
          where,
          data,
        }: {
          where: { id: string };
          data: {
            paydayDay: number;
            reminderOptIn: boolean;
            noteCiphertext: string | null;
          };
        }) => {
          const existing = paydayPlans.get(where.id)!;
          const next = { ...existing, ...data, updatedAt: new Date() };
          paydayPlans.set(where.id, next);
          return next;
        },
      ),
    },
    paydayPlanItem: {
      findUnique: vi.fn(async ({ where }: { where: { id: string } }) => {
        const item = paydayItems.get(where.id);
        if (!item) return null;
        const plan = paydayPlans.get(item.planId)!;
        return { ...item, plan: { id: plan.id, userId: plan.userId } };
      }),
      create: vi.fn(
        async ({
          data,
        }: {
          data: {
            id: string;
            planId: string;
            label: string;
            targetIdr: bigint;
            sortOrder: number;
            active: boolean;
          };
        }) => {
          const row = { ...data, createdAt: new Date(), updatedAt: new Date() };
          paydayItems.set(row.id, row);
          return row;
        },
      ),
      update: vi.fn(
        async ({
          where,
          data,
        }: {
          where: { id: string };
          data: {
            label: string;
            targetIdr: bigint;
            sortOrder: number;
            active: boolean;
          };
        }) => {
          const existing = paydayItems.get(where.id)!;
          const next = { ...existing, ...data, updatedAt: new Date() };
          paydayItems.set(where.id, next);
          return next;
        },
      ),
      updateMany: vi.fn(
        async ({
          where,
          data,
        }: {
          where: { planId: string; active: boolean; id: { notIn: string[] } };
          data: { active: boolean };
        }) => {
          let count = 0;
          for (const item of paydayItems.values()) {
            if (
              item.planId === where.planId &&
              item.active === where.active &&
              !where.id.notIn.includes(item.id)
            ) {
              item.active = data.active;
              item.updatedAt = new Date();
              count += 1;
            }
          }
          return { count };
        },
      ),
    },
    paydayCheckCompletion: {
      findUnique: vi.fn(
        async ({
          where,
        }: {
          where: { itemId_cycleMonth: { itemId: string; cycleMonth: string } };
        }) => {
          const key = `${where.itemId_cycleMonth.itemId}:${where.itemId_cycleMonth.cycleMonth}`;
          return paydayCompletions.get(key) ?? null;
        },
      ),
      create: vi.fn(
        async ({
          data,
        }: {
          data: {
            id: string;
            userId: string;
            itemId: string;
            cycleMonth: string;
            completedAt: Date;
          };
        }) => {
          const key = `${data.itemId}:${data.cycleMonth}`;
          paydayCompletions.set(key, data);
          return data;
        },
      ),
      deleteMany: vi.fn(
        async ({
          where,
        }: {
          where: { itemId: string; userId: string; cycleMonth: string };
        }) => {
          const key = `${where.itemId}:${where.cycleMonth}`;
          const existing = paydayCompletions.get(key);
          if (existing && existing.userId === where.userId) {
            paydayCompletions.delete(key);
            return { count: 1 };
          }
          return { count: 0 };
        },
      ),
    },
    idempotencyKey: {
      deleteMany: vi.fn(async () => ({ count: 0 })),
      findUnique: vi.fn(
        async ({
          where,
        }: {
          where: {
            userId_operation_key: { userId: string; operation: string; key: string };
          };
        }) => {
          const k = `${where.userId_operation_key.userId}:${where.userId_operation_key.operation}:${where.userId_operation_key.key}`;
          return idempotency.get(k) ?? null;
        },
      ),
      create: vi.fn(async ({ data }: { data: Record<string, unknown> }) => {
        const k = `${String(data.userId)}:${String(data.operation)}:${String(data.key)}`;
        idempotency.set(k, data);
        return data;
      }),
    },
    auditLog: {
      create: vi.fn(async ({ data }: { data: Record<string, unknown> }) => {
        auditLogs.push(data);
        return data;
      }),
    },
    $transaction: vi.fn(
      async <T>(fn: (tx: typeof client) => Promise<T>): Promise<T> => fn(client),
    ),
  };

  return { client, profiles, userSkills, paydayPlans, auditLogs };
}

describe('D-036 Payday Checklist + hide_streak + user_skills (e2e)', () => {
  let app: INestApplication;
  let store: ReturnType<typeof makeInMemoryD036Prisma>;

  beforeAll(async () => {
    process.env.APP_ENCRYPTION_KEY = Buffer.alloc(32, 11).toString('base64');
    process.env.KEY_VERSION = '1';
    store = makeInMemoryD036Prisma();

    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(PrismaService)
      .useValue({ getClient: () => store.client })
      .overrideProvider(AuthService)
      .useValue({
        authenticate: async (token: string) => {
          const userId =
            token === 'token-user-a'
              ? USER_A_ID
              : token === 'token-user-b'
                ? USER_B_ID
                : null;
          if (!userId) throw new UnauthorizedException();
          const row = store.profiles.get(userId)!;
          return {
            authUserId: row.authUserId,
            profile: {
              id: row.id,
              username: row.username,
              timezone: row.timezone,
              locale: row.locale,
              status: row.status,
              adultConfirmed: true,
              hideStreak: row.hideStreak,
              roles: row.roles.map((r) => r.role.code),
            },
            hasRequiredConsents: true,
          };
        },
        assertEmailVerified: async () => undefined,
        assertRequiredConsents: async (profileId: string) => {
          if (!profileId) throw new ForbiddenException();
        },
      })
      .compile();

    app = moduleRef.createNestApplication();
    configureApp(app);
    await app.init();
  });

  afterAll(async () => {
    await app?.close();
  });

  it('toggles hideStreak via PATCH /me and surfaces it on GET /me and GET /dashboard', async () => {
    const beforeMe = await request(app.getHttpServer() as App)
      .get('/api/v1/me')
      .set('Authorization', 'Bearer token-user-a')
      .expect(200);
    expect(beforeMe.body.data.hideStreak).toBe(false);

    const patched = await request(app.getHttpServer() as App)
      .patch('/api/v1/me')
      .set('Authorization', 'Bearer token-user-a')
      .send({ hideStreak: true })
      .expect(200);
    expect(patched.body.data.hideStreak).toBe(true);

    const dashboard = await request(app.getHttpServer() as App)
      .get('/api/v1/dashboard')
      .set('Authorization', 'Bearer token-user-a')
      .expect(200);
    expect(dashboard.body.data.recovery.hideStreak).toBe(true);
    expect(dashboard.body.data.recovery.checkinStreak).toBe(5);
    expect(dashboard.body.data.recovery.confirmedNoStreak).toBe(4);
  });

  it('manages self-declared user_skills, blocks level > 2 and verified overwrite/delete, and computes skillMatch on Karya jobs', async () => {
    // Reject level 3 self-declared
    await request(app.getHttpServer() as App)
      .put('/api/v1/karya/my-skills/DATA_ENTRY')
      .set('Authorization', 'Bearer token-user-a')
      .send({ level: 3 })
      .expect(422);

    // Declare DATA_ENTRY level 1
    const declared = await request(app.getHttpServer() as App)
      .put('/api/v1/karya/my-skills/data_entry')
      .set('Authorization', 'Bearer token-user-a')
      .send({ level: 1 })
      .expect(200);
    expect(declared.body.data).toMatchObject({
      skillCode: 'DATA_ENTRY',
      level: 1,
      source: 'SELF_DECLARED',
      verifiedAt: null,
    });

    // Check job list & detail skillMatch (1 of 2 requirements matched -> eligible: false)
    const jobsRes = await request(app.getHttpServer() as App)
      .get('/api/v1/karya/jobs')
      .set('Authorization', 'Bearer token-user-a')
      .expect(200);
    expect(jobsRes.body.data[0].skillMatch).toEqual({
      matchedCount: 1,
      totalRequired: 2,
      eligible: false,
    });

    // Declare WRITING level 2 -> now eligible: true
    await request(app.getHttpServer() as App)
      .put('/api/v1/karya/my-skills/WRITING')
      .set('Authorization', 'Bearer token-user-a')
      .send({ level: 2 })
      .expect(200);

    const jobDetail = await request(app.getHttpServer() as App)
      .get(`/api/v1/karya/jobs/${JOB_ID}`)
      .set('Authorization', 'Bearer token-user-a')
      .expect(200);
    expect(jobDetail.body.data.skillMatch).toEqual({
      matchedCount: 2,
      totalRequired: 2,
      eligible: true,
    });

    // Delete self-declared WRITING succeeds
    const deleted = await request(app.getHttpServer() as App)
      .delete('/api/v1/karya/my-skills/WRITING')
      .set('Authorization', 'Bearer token-user-a')
      .expect(200);
    expect(deleted.body.data).toEqual({ deleted: true, skillCode: 'WRITING' });

    // Promote DATA_ENTRY to VERIFIED_WORK and verify PUT/DELETE return 409
    store.userSkills.set(`${USER_A_ID}:${SKILL_DATA_ID}`, {
      userId: USER_A_ID,
      skillId: SKILL_DATA_ID,
      level: 2,
      source: 'VERIFIED_WORK',
      verifiedAt: new Date(),
      updatedAt: new Date(),
    });

    await request(app.getHttpServer() as App)
      .put('/api/v1/karya/my-skills/DATA_ENTRY')
      .set('Authorization', 'Bearer token-user-a')
      .send({ level: 1 })
      .expect(409);

    await request(app.getHttpServer() as App)
      .delete('/api/v1/karya/my-skills/DATA_ENTRY')
      .set('Authorization', 'Bearer token-user-a')
      .expect(409);
  });

  it('creates, updates with soft-deactivation, toggles, and enforces IDOR/privacy on F05 Payday Checklist', async () => {
    const empty = await request(app.getHttpServer() as App)
      .get('/api/v1/finance/payday?cycleMonth=2026-12')
      .set('Authorization', 'Bearer token-user-a')
      .expect(200);
    expect(empty.body.data.hasPlan).toBe(false);
    expect(empty.body.data.disclaimer).toBe(PAYDAY_DISCLAIMER);

    const saved = await request(app.getHttpServer() as App)
      .put('/api/v1/finance/payday')
      .set('Authorization', 'Bearer token-user-a')
      .set('Idempotency-Key', 'aaaaaaaa-1111-4111-8111-111111111111')
      .send({
        paydayDay: 25,
        reminderOptIn: true,
        note: 'Prioritaskan kebutuhan pokok dan cicilan dulu',
        items: [
          { label: 'Kebutuhan pokok', targetIdr: '1500000' },
          { label: 'Cicilan utang', targetIdr: '500000' },
        ],
      })
      .expect(200);

    expect(saved.body.data.hasPlan).toBe(true);
    expect(saved.body.data.note).toBe(
      'Prioritaskan kebutuhan pokok dan cicilan dulu',
    );
    expect(saved.body.data.totalActiveCount).toBe(2);
    expect(saved.body.data.totalTargetIdr).toBe('2000000');

    // Note is encrypted at rest and never logged in audit metadata
    const storedPlan = [...store.paydayPlans.values()][0];
    expect(storedPlan.noteCiphertext).not.toContain('Prioritaskan');
    expect(JSON.stringify(store.auditLogs)).not.toContain('Prioritaskan');
    expect(JSON.stringify(store.auditLogs)).not.toContain('1500000');

    const item1Id = saved.body.data.items[0].id as string;
    const item2Id = saved.body.data.items[1].id as string;

    // User B cannot toggle User A's item (404 IDOR)
    await request(app.getHttpServer() as App)
      .put(`/api/v1/finance/payday/cycles/2026-12/items/${item1Id}`)
      .set('Authorization', 'Bearer token-user-b')
      .set('Idempotency-Key', 'bbbbbbbb-1111-4111-8111-111111111111')
      .send({ checked: true })
      .expect(404);

    // User A checks item 1 in 2026-12
    const checked = await request(app.getHttpServer() as App)
      .put(`/api/v1/finance/payday/cycles/2026-12/items/${item1Id}`)
      .set('Authorization', 'Bearer token-user-a')
      .set('Idempotency-Key', 'aaaaaaaa-2222-4222-8222-222222222222')
      .send({ checked: true })
      .expect(200);
    expect(checked.body.data.completedCount).toBe(1);
    expect(checked.body.data.completedTargetIdr).toBe('1500000');

    // Update plan dropping item 2 -> item 2 soft-deactivated, checking it returns 409
    const updated = await request(app.getHttpServer() as App)
      .put('/api/v1/finance/payday')
      .set('Authorization', 'Bearer token-user-a')
      .set('Idempotency-Key', 'aaaaaaaa-3333-4333-8333-333333333333')
      .send({
        paydayDay: 25,
        reminderOptIn: false,
        items: [{ id: item1Id, label: 'Kebutuhan pokok', targetIdr: '1600000' }],
      })
      .expect(200);
    expect(updated.body.data.totalActiveCount).toBe(1);
    expect(updated.body.data.totalTargetIdr).toBe('1600000');

    await request(app.getHttpServer() as App)
      .put(`/api/v1/finance/payday/cycles/2026-12/items/${item2Id}`)
      .set('Authorization', 'Bearer token-user-a')
      .set('Idempotency-Key', 'aaaaaaaa-4444-4444-8444-444444444444')
      .send({ checked: true })
      .expect(409);

    // Uncheck item 1 works cleanly
    const unchecked = await request(app.getHttpServer() as App)
      .put(`/api/v1/finance/payday/cycles/2026-12/items/${item1Id}`)
      .set('Authorization', 'Bearer token-user-a')
      .set('Idempotency-Key', 'aaaaaaaa-5555-4555-8555-555555555555')
      .send({ checked: false })
      .expect(200);
    expect(unchecked.body.data.completedCount).toBe(0);
    expect(unchecked.body.data.completedTargetIdr).toBe('0');

    // Reject invalid paydayDay (0, 32) and negative/zero/non-integer IDR via HTTP DTO ValidationPipe (400)
    await request(app.getHttpServer() as App)
      .put('/api/v1/finance/payday')
      .set('Authorization', 'Bearer token-user-a')
      .set('Idempotency-Key', 'aaaaaaaa-5555-4555-8555-555555555555')
      .send({
        paydayDay: 0,
        reminderOptIn: false,
        items: [{ label: 'Kebutuhan pokok', targetIdr: '100000' }],
      })
      .expect(400);

    await request(app.getHttpServer() as App)
      .put('/api/v1/finance/payday')
      .set('Authorization', 'Bearer token-user-a')
      .set('Idempotency-Key', 'aaaaaaaa-6666-4666-8666-666666666666')
      .send({
        paydayDay: 32,
        reminderOptIn: false,
        items: [{ label: 'Kebutuhan pokok', targetIdr: '100000' }],
      })
      .expect(400);

    await request(app.getHttpServer() as App)
      .put('/api/v1/finance/payday')
      .set('Authorization', 'Bearer token-user-a')
      .set('Idempotency-Key', 'aaaaaaaa-7777-4777-8777-777777777777')
      .send({
        paydayDay: 25,
        reminderOptIn: false,
        items: [{ label: 'Kebutuhan pokok', targetIdr: '-50000' }],
      })
      .expect(400);

    await request(app.getHttpServer() as App)
      .put('/api/v1/finance/payday')
      .set('Authorization', 'Bearer token-user-a')
      .set('Idempotency-Key', 'aaaaaaaa-8888-4888-8888-888888888888')
      .send({
        paydayDay: 25,
        reminderOptIn: false,
        items: [{ label: 'Kebutuhan pokok', targetIdr: '0' }],
      })
      .expect(400);

    await request(app.getHttpServer() as App)
      .put('/api/v1/finance/payday')
      .set('Authorization', 'Bearer token-user-a')
      .set('Idempotency-Key', 'aaaaaaaa-9999-4999-8999-999999999999')
      .send({
        paydayDay: 25,
        reminderOptIn: false,
        items: [{ label: 'Kebutuhan pokok', targetIdr: 'abc' }],
      })
      .expect(400);
  });
});
