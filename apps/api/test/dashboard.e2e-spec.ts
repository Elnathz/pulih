import { type INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { vi } from 'vitest';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/app.setup.js';
import { AuthService } from '../src/modules/auth/auth.service.js';
import { PrismaService } from '../src/modules/database/prisma.service.js';

const profileId = '11111111-1111-4111-8111-111111111111';
const unlockedAt = new Date('2026-12-01T10:00:00.000Z');
const lastSessionAt = new Date('2026-12-02T03:00:00.000Z');

const checkinRows = [
  {
    localDate: new Date('2026-12-01T00:00:00.000Z'),
    gamblingStatus: 'YES',
    triggers: ['MONEY_STRESS', 'STRESS'],
  },
  {
    localDate: new Date('2026-11-30T00:00:00.000Z'),
    gamblingStatus: 'NO',
    triggers: ['STRESS'],
  },
];

const dashboardTx = {
  $queryRaw: vi.fn().mockResolvedValue([
    {
      asOfDate: '2026-12-01',
      checkinStreak: 2,
      confirmedNoStreak: 0,
      totalCheckins: 2,
      confirmedNoDays: 1,
      skippedDays: 0,
      emptyDays: 0,
    },
  ]),
  userMilestone: {
    findMany: vi.fn().mockResolvedValue([
      {
        unlockedAt,
        milestone: {
          code: 'FIRST_CHECKIN',
          threshold: 1,
          label: 'Check-in pertama',
        },
      },
    ]),
  },
  dailyCheckin: {
    findMany: vi.fn().mockResolvedValue(checkinRows),
  },
  consent: {
    findFirst: vi.fn().mockResolvedValue({ id: '22222222-2222-4222-8222-222222222222' }),
  },
  interventionSession: {
    count: vi.fn().mockResolvedValue(3),
    findFirst: vi.fn().mockResolvedValue({
      createdAt: lastSessionAt,
      triggerCode: 'MONEY_STRESS',
    }),
  },
};

describe('Dashboard HTTP boundaries (WBS 2.9 F10)', () => {
  let app: INestApplication<App>;

  beforeAll(async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-02T04:00:00.000Z'));

    const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(AuthService)
      .useValue({
        authenticate: vi.fn((token: string) =>
          Promise.resolve({
            authUserId: '33333333-3333-4333-8333-333333333333',
            profile: {
              id: profileId,
              status: 'ACTIVE',
              timezone: 'Asia/Jakarta',
              adultConfirmed: true,
              roles: [token === 'admin-only' ? 'ADMIN' : 'USER'],
            },
          }),
        ),
        assertEmailVerified: vi.fn(),
        assertRequiredConsents: vi.fn(),
      })
      .overrideProvider(PrismaService)
      .useValue({
        getClient: () => ({
          $transaction: vi.fn((fn: (tx: typeof dashboardTx) => unknown) =>
            fn(dashboardTx),
          ),
        }),
      })
      .compile();

    app = moduleRef.createNestApplication();
    configureApp(app);
    await app.init();
  });

  afterAll(async () => {
    vi.useRealTimers();
    await app.close();
  });

  it('rejects unauthenticated requests, non-USER roles, and invalid windowDays', async () => {
    const server = app.getHttpServer();
    await request(server).get('/api/v1/dashboard').expect(401);
    await request(server)
      .get('/api/v1/dashboard')
      .set('Authorization', 'Bearer admin-only')
      .expect(403);

    for (const invalid of ['?windowDays=14', '?windowDays=0', '?windowDays=100', '?windowDays=abc', `?userId=${profileId}`]) {
      await request(server)
        .get(`/api/v1/dashboard${invalid}`)
        .set('Authorization', 'Bearer member')
        .expect(400);
    }
  });

  it('returns owner-scoped dashboard aggregate with default windowDays=30 and explicit unavailable modules', async () => {
    const result = await request(app.getHttpServer())
      .get('/api/v1/dashboard')
      .set('Authorization', 'Bearer member')
      .expect(200);

    expect(result.headers['cache-control']).toContain('no-store');
    expect(result.body.data).toMatchObject({
      localToday: '2026-12-02',
      asOfDate: '2026-12-01',
      timezone: 'Asia/Jakarta',
      windowDays: 30,
      recovery: {
        localToday: '2026-12-02',
        asOfDate: '2026-12-01',
        todayProvisional: true,
        todayStatus: null,
        recentRelapseDate: '2026-12-01',
        checkinStreak: 2,
        confirmedNoStreak: 0,
        totalCheckins: 2,
        milestones: [
          {
            code: 'FIRST_CHECKIN',
            threshold: 1,
            label: 'Check-in pertama',
            unlockedAt: unlockedAt.toISOString(),
          },
        ],
      },
      triggerPattern: {
        sufficientData: false,
        minRequired: 7,
        sampleSize: 2,
        windowDays: 30,
        topTriggers: [],
        source: 'SELF_REPORT_CHECKINS',
      },
      jeda: {
        consentActive: true,
        totalSessions: 3,
        sessionsInWindow: 3,
        lastSessionAt: lastSessionAt.toISOString(),
        lastTrigger: 'MONEY_STRESS',
      },
      karya: {
        available: false,
        activeAssignmentsCount: null,
        confirmedIncomeIdr: null,
        updatedAt: null,
      },
      finance: {
        available: false,
        goalsCount: null,
        actualGoalsTotalIdr: null,
        updatedAt: null,
      },
      consultation: {
        available: false,
        nextAppointmentAt: null,
        updatedAt: null,
      },
      crisisReferral: {
        helpRoute: '/bantuan',
        officialChannelUrl: 'https://healing119.id/',
      },
    });
    expect(result.body.data.actions.map((item: { code: string }) => item.code)).toEqual([
      'IMMEDIATE_HELP',
      'DAILY_CHECKIN',
      'RELAPSE_REFLECTION',
    ]);
    expect(JSON.stringify(result.body)).not.toContain('noteCiphertext');
    expect(dashboardTx.dailyCheckin.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({ userId: profileId }),
        select: { localDate: true, gamblingStatus: true, triggers: true },
      }),
    );
  });

  it.each([7, 30, 60, 90])('accepts allowlisted windowDays=%i', async (windowDays) => {
    const result = await request(app.getHttpServer())
      .get(`/api/v1/dashboard?windowDays=${windowDays}`)
      .set('Authorization', 'Bearer member')
      .expect(200);
    expect(result.body.data.windowDays).toBe(windowDays);
    expect(result.body.data.triggerPattern.windowDays).toBe(windowDays);
  });
});
