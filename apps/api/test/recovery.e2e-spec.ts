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
const entries = vi.fn().mockResolvedValue([]);
const savedKey = '22222222-2222-4222-8222-222222222222';
const unlockedAt = new Date('2026-12-01T10:00:00.000Z');
const summaryTx = {
  $queryRaw: vi.fn().mockResolvedValue([
    {
      asOfDate: '2026-12-01',
      checkinStreak: 1,
      confirmedNoStreak: 1,
      totalCheckins: 1,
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
};

describe('Nyala HTTP boundaries', () => {
  let app: INestApplication<App>;
  beforeAll(async () => {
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
              roles: [token === 'editor' ? 'ADMIN' : 'USER'],
            },
          }),
        ),
        assertEmailVerified: vi.fn(),
        assertRequiredConsents: vi.fn(),
      })
      .overrideProvider(PrismaService)
      .useValue({
        getClient: () => ({
          dailyCheckin: { findMany: entries },
          $transaction: vi.fn((fn: (tx: typeof summaryTx) => unknown) =>
            fn(summaryTx),
          ),
        }),
      })
      .compile();
    app = moduleRef.createNestApplication();
    configureApp(app);
    await app.init();
  });
  afterAll(async () => {
    await app.close();
  });

  it('restricts calendar access to the signed-in user and their own rows', async () => {
    const path = '/api/v1/recovery/checkins?from=2026-11-01&to=2026-11-30';
    await request(app.getHttpServer()).get(path).expect(401);
    await request(app.getHttpServer())
      .get(path)
      .set('Authorization', 'Bearer editor')
      .expect(403);
    const result = await request(app.getHttpServer())
      .get(path)
      .set('Authorization', 'Bearer member')
      .expect(200);
    expect(result.body).toEqual({ data: [] });
    expect(result.headers['cache-control']).toContain('no-store');
    expect(entries).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          userId: profileId,
          localDate: {
            gte: new Date('2026-11-01'),
            lte: new Date('2026-11-30'),
          },
        },
      }),
    );
    await request(app.getHttpServer())
      .get(path + '&userId=' + profileId)
      .set('Authorization', 'Bearer member')
      .expect(400);
  });

  it('rejects invalid, reversed, or excessively large calendar ranges', async () => {
    for (const range of [
      '2026-02-30&to=2026-03-01',
      '2026-12-01&to=2026-11-30',
      '2026-01-01&to=2026-12-31',
    ]) {
      await request(app.getHttpServer())
        .get('/api/v1/recovery/checkins?from=' + range)
        .set('Authorization', 'Bearer member')
        .expect(400);
    }
  });

  it('requires a request key and rejects injected ownership and invalid check-in fields', async () => {
    const path = '/api/v1/recovery/checkins/2026-12-01';
    const body = { gamblingStatus: 'NO', revision: 0 };
    await request(app.getHttpServer())
      .put(path)
      .set('Authorization', 'Bearer member')
      .send(body)
      .expect(400);
    for (const input of [
      { ...body, userId: profileId },
      { ...body, urgeLevel: 11 },
      { ...body, triggers: ['INVALID'] },
    ]) {
      await request(app.getHttpServer())
        .put(path)
        .set('Authorization', 'Bearer member')
        .set('Idempotency-Key', savedKey)
        .send(input)
        .expect(400);
    }
  });

  it('returns structured milestone metadata on recovery summary', async () => {
    const result = await request(app.getHttpServer())
      .get('/api/v1/recovery/summary')
      .set('Authorization', 'Bearer member')
      .expect(200);
    expect(result.headers['cache-control']).toContain('no-store');
    expect(result.body.data.milestones).toEqual([
      {
        code: 'FIRST_CHECKIN',
        threshold: 1,
        label: 'Check-in pertama',
        unlockedAt: unlockedAt.toISOString(),
      },
    ]);
  });
});
