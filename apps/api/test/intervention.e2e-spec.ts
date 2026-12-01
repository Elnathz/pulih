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
const templateId = '6b0f1b60-2c4d-4d8e-9f11-000000000001';
const key = '22222222-2222-4222-8222-222222222222';

const approvedTemplate = {
  id: templateId,
  triggerCode: 'MONEY_STRESS',
  version: 1,
  title: 'Jeda saat tekanan uang atau utang',
  stepsJson: [
    {
      stepId: 'money-pause',
      title: 'Tunda keputusan keuangan 10 menit',
      description: 'Letakkan ponsel sejenak.',
      optional: true,
    },
  ],
  supportOptionsJson: [
    {
      code: 'OFFICIAL_HELP',
      label: 'Lihat daftar kanal bantuan resmi',
      route: '/bantuan',
    },
  ],
  highDistressThreshold: 8,
  clinicalReviewed: false,
  reviewedAt: null,
  sourceUrl: 'https://www.who.int/news-room/fact-sheets/detail/gambling',
  status: 'APPROVED',
};

const findTemplates = vi.fn().mockResolvedValue([approvedTemplate]);
const findSessions = vi.fn().mockResolvedValue([]);

describe('Jeda intervention HTTP boundaries (T11)', () => {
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
              roles: [token === 'partner' ? 'PARTNER' : 'USER'],
            },
          }),
        ),
        assertEmailVerified: vi.fn(),
        assertRequiredConsents: vi.fn(),
      })
      .overrideProvider(PrismaService)
      .useValue({
        getClient: () => ({
          interventionTemplate: { findMany: findTemplates },
          interventionSession: { findMany: findSessions },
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

  it('serves approved templates publicly without login and emphasizes crisis referral on high urge', async () => {
    const result = await request(app.getHttpServer())
      .get('/api/v1/interventions/templates?trigger=MONEY_STRESS&urgeLevel=9')
      .expect(200);
    expect(result.body.data).toHaveLength(1);
    expect(result.body.data[0]).toMatchObject({
      id: templateId,
      highDistress: true,
      showKaryaOption: false,
      guidanceScope: 'NON_CLINICAL_SELF_HELP',
      crisisReferral: { emphasized: true, helpRoute: '/bantuan' },
    });

    await request(app.getHttpServer())
      .get('/api/v1/interventions/templates?urgeLevel=15')
      .expect(400);
  });

  it('requires user auth, idempotency key, and rejects injected ownership on session save', async () => {
    const path = '/api/v1/interventions/sessions';
    const valid = {
      templateId,
      triggerCode: 'MONEY_STRESS',
      beforeLevel: 6,
      afterLevel: 3,
      chosenActions: ['money-pause'],
    };

    await request(app.getHttpServer()).post(path).send(valid).expect(401);
    await request(app.getHttpServer())
      .post(path)
      .set('Authorization', 'Bearer partner')
      .set('Idempotency-Key', key)
      .send(valid)
      .expect(403);
    await request(app.getHttpServer())
      .post(path)
      .set('Authorization', 'Bearer member')
      .send(valid)
      .expect(400);

    for (const bad of [
      { ...valid, userId: profileId },
      { ...valid, consentId: profileId },
      { ...valid, beforeLevel: 11 },
    ]) {
      await request(app.getHttpServer())
        .post(path)
        .set('Authorization', 'Bearer member')
        .set('Idempotency-Key', key)
        .send(bad)
        .expect(400);
    }
  });

  it('restricts session history to the signed-in user with no-store caching', async () => {
    const path = '/api/v1/interventions/sessions';
    await request(app.getHttpServer()).get(path).expect(401);
    await request(app.getHttpServer())
      .get(path)
      .set('Authorization', 'Bearer partner')
      .expect(403);

    const result = await request(app.getHttpServer())
      .get(path)
      .set('Authorization', 'Bearer member')
      .expect(200);
    expect(result.body).toEqual({ data: [] });
    expect(result.headers['cache-control']).toContain('no-store');
    expect(findSessions).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({ userId: profileId }),
      }),
    );
  });
});
