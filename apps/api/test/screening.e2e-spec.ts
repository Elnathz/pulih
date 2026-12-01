import { type INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { vi } from 'vitest';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/app.setup.js';
import { AuthService } from '../src/modules/auth/auth.service.js';

describe('Kenali Diri screening HTTP boundaries (T09 Tahap A)', () => {
  let app: INestApplication<App>;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(AuthService)
      .useValue({
        authenticate: vi.fn().mockResolvedValue({
          authUserId: '11111111-1111-4111-8111-111111111111',
          profile: {
            id: '22222222-2222-4222-8222-222222222222',
            status: 'ACTIVE',
            timezone: 'Asia/Jakarta',
            adultConfirmed: true,
            roles: ['USER'],
          },
        }),
        assertEmailVerified: vi.fn(),
        assertRequiredConsents: vi.fn(),
      })
      .compile();
    app = moduleRef.createNestApplication();
    configureApp(app);
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('returns REFLECTION_ONLY publicly for guests without clinical scores or DB reads', async () => {
    const result = await request(app.getHttpServer())
      .get('/api/v1/screening/instruments/current')
      .expect(200);
    expect(result.body).toEqual({
      data: { mode: 'REFLECTION_ONLY' },
    });
    expect(result.headers['cache-control']).toContain('no-store');
  });

  it('keeps personal screening save and history routes unavailable before Gate G02', async () => {
    await request(app.getHttpServer())
      .post('/api/v1/screening/attempts')
      .set('Authorization', 'Bearer synthetic-token')
      .send({})
      .expect(404);
    await request(app.getHttpServer())
      .get('/api/v1/screening/attempts')
      .set('Authorization', 'Bearer synthetic-token')
      .expect(404);
  });
});
