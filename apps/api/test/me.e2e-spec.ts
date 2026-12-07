import { ForbiddenException, type INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { vi } from 'vitest';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/app.setup.js';
import { UsernameTakenException } from '../src/common/api-exception.filter.js';
import { AuthService } from '../src/modules/auth/auth.service.js';
import { UsersService } from '../src/modules/users/users.service.js';
import { ConsentService } from '../src/modules/consent/consent.service.js';

const profile = {
  id: '22222222-2222-4222-8222-222222222222', username: 'samaran', timezone: 'Asia/Jakarta',
  locale: 'id', status: 'ACTIVE', adultConfirmed: true, roles: ['USER'],
};

describe('profile endpoint (e2e)', () => {
  let app: INestApplication<App>;
  let usersService: { bootstrap: ReturnType<typeof vi.fn>; updateProfile: ReturnType<typeof vi.fn> };

  beforeAll(async () => {
    usersService = {
      bootstrap: vi.fn().mockResolvedValue(profile),
      updateProfile: vi.fn().mockResolvedValue(profile),
    };
    const auth = {
      authenticate: vi.fn((token: string) => Promise.resolve({
        authUserId: '11111111-1111-4111-8111-111111111111',
        profile: token === 'synthetic-token' ? profile : null,
      })),
      assertEmailVerified: vi.fn((token: string) => {
        if (token === 'synthetic-unverified') throw new ForbiddenException();
      }),
      assertRequiredConsents: vi.fn().mockResolvedValue(undefined),
    };
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(AuthService).useValue(auth)
      .overrideProvider(UsersService).useValue(usersService)
      .overrideProvider(ConsentService).useValue({ list: vi.fn().mockResolvedValue([]), record: vi.fn().mockResolvedValue({
        id: '44444444-4444-4444-8444-444444444444', purpose: 'privacy', version: 'v1',
        grantedAt: '2026-11-29T00:00:00.000Z', revokedAt: null,
      }) }).compile();
    app = moduleRef.createNestApplication();
    configureApp(app);
    await app.init();
  });

  afterAll(async () => { await app.close(); });

  it('returns only the signed-in user profile and disables caching', async () => {
    const result = await request(app.getHttpServer()).get('/api/v1/me')
      .set('Authorization', 'Bearer synthetic-token').expect(200);
    expect(result.body).toEqual({ data: profile });
    expect(result.headers['cache-control']).toContain('no-store');
    expect(JSON.stringify(result.body)).not.toContain('synthetic-token');
    expect(JSON.stringify(result.body)).not.toContain('authUserId');
  });

  it('rejects requests without a token', async () => {
    await request(app.getHttpServer()).get('/api/v1/me').expect(401);
  });

  it('signals profile setup only on the signed-in profile route after email verification', async () => {
    const server = app.getHttpServer();
    const result = await request(server).get('/api/v1/me')
      .set('Authorization', 'Bearer synthetic-no-profile').expect(409);
    expect(result.body.error).toMatchObject({ code: 'PROFILE_SETUP_REQUIRED' });
    await request(server).get('/api/v1/me')
      .set('Authorization', 'Bearer synthetic-unverified').expect(403);
    await request(server).get('/api/v1/me/consents')
      .set('Authorization', 'Bearer synthetic-no-profile').expect(403);
  });

  it('exposes only configured required consent document versions before consent', async () => {
    vi.stubEnv('CONSENT_CURRENT_VERSIONS', JSON.stringify({
      terms: { version: 'test-terms', documentUrl: 'https://example.test/terms/test-terms' },
      privacy: { version: 'test-privacy', documentUrl: 'https://example.test/privacy/test-privacy' },
      notifications: 'test-notifications',
    }));
    try {
      const server = app.getHttpServer();
      const result = await request(server).get('/api/v1/me/consent-versions')
        .set('Authorization', 'Bearer synthetic-token').expect(200);
      expect(result.body.data).toEqual([
        { purpose: 'terms', version: 'test-terms', documentUrl: 'https://example.test/terms/test-terms' },
        { purpose: 'privacy', version: 'test-privacy', documentUrl: 'https://example.test/privacy/test-privacy' },
      ]);
      expect(result.headers['cache-control']).toContain('no-store');
      await request(server).get('/api/v1/me/consent-versions').expect(401);
    } finally {
      vi.unstubAllEnvs();
    }
  });

  it('returns 503 when required consent documents are incomplete', async () => {
    vi.stubEnv('CONSENT_CURRENT_VERSIONS', '{"terms":"legacy","privacy":"legacy"}');
    try {
      await request(app.getHttpServer()).get('/api/v1/me/consent-versions')
        .set('Authorization', 'Bearer synthetic-token').expect(503);
    } finally {
      vi.unstubAllEnvs();
    }
  });

  it('exposes configured optional consent versions without failing when unset', async () => {
    const server = app.getHttpServer();
    await request(server).get('/api/v1/me/optional-consent-versions').expect(401);

    vi.stubEnv('CONSENT_CURRENT_VERSIONS', '');
    try {
      const empty = await request(server).get('/api/v1/me/optional-consent-versions')
        .set('Authorization', 'Bearer synthetic-token').expect(200);
      expect(empty.body).toEqual({ data: [] });
      expect(empty.headers['cache-control']).toContain('no-store');
    } finally {
      vi.unstubAllEnvs();
    }

    vi.stubEnv('CONSENT_CURRENT_VERSIONS', JSON.stringify({
      terms: { version: 'test-terms', documentUrl: 'https://example.test/terms/test-terms' },
      privacy: { version: 'test-privacy', documentUrl: 'https://example.test/privacy/test-privacy' },
      intervention: '2026-12-01-v1',
    }));
    try {
      const result = await request(server).get('/api/v1/me/optional-consent-versions')
        .set('Authorization', 'Bearer synthetic-token').expect(200);
      expect(result.body.data).toEqual([
        { purpose: 'intervention', version: '2026-12-01-v1' },
      ]);
      expect(result.headers['cache-control']).toContain('no-store');
    } finally {
      vi.unstubAllEnvs();
    }
  });

  it('accepts a verified bootstrap request without trusting a client role', async () => {
    const valid = { username: 'samaran', timezone: 'Asia/Jakarta', adultConsent: true };
    const result = await request(app.getHttpServer()).post('/api/v1/me/bootstrap')
      .set('Authorization', 'Bearer synthetic-token').send(valid).expect(200);
    expect(result.body).toEqual({ data: profile });
    await request(app.getHttpServer()).post('/api/v1/me/bootstrap')
      .set('Authorization', 'Bearer synthetic-token').send({ ...valid, role: 'ADMIN' }).expect(400);
    await request(app.getHttpServer()).post('/api/v1/me/bootstrap')
      .set('Authorization', 'Bearer synthetic-token').send({ ...valid, adultConsent: false }).expect(400);
  });

  it('allows only approved profile fields and rejects privilege escalation', async () => {
    await request(app.getHttpServer()).patch('/api/v1/me')
      .set('Authorization', 'Bearer synthetic-token').send({ timezone: 'Asia/Jakarta' }).expect(200);
    await request(app.getHttpServer()).patch('/api/v1/me')
      .set('Authorization', 'Bearer synthetic-token').send({ role: 'ADMIN' }).expect(400);
    await request(app.getHttpServer()).patch('/api/v1/me')
      .set('Authorization', 'Bearer synthetic-token').send({ userId: profile.id }).expect(400);
  });

  it('rejects unauthenticated and forged consent requests', async () => {
    await request(app.getHttpServer()).post('/api/v1/me/consents').send({ purpose: 'privacy', version: 'v1', granted: true, consentId: '44444444-4444-4444-8444-444444444444' }).expect(401);
    await request(app.getHttpServer()).post('/api/v1/me/consents').set('Authorization', 'Bearer synthetic-token')
      .set('Idempotency-Key', '55555555-5555-4555-8555-555555555555')
      .send({ purpose: 'privacy', version: 'v1', granted: true, consentId: '44444444-4444-4444-8444-444444444444', userId: profile.id }).expect(400);
  });

  it('returns the current user consent without exposing identity details', async () => {
    const response = await request(app.getHttpServer()).post('/api/v1/me/consents')
      .set('Authorization', 'Bearer synthetic-token').set('Idempotency-Key', '55555555-5555-4555-8555-555555555555')
      .send({ purpose: 'privacy', version: 'v1', granted: true, consentId: '44444444-4444-4444-8444-444444444444' }).expect(200);
    expect(response.body.data.purpose).toBe('privacy');
    expect(response.headers['cache-control']).toContain('no-store');
    expect(JSON.stringify(response.body)).not.toContain('synthetic-token');
    expect(JSON.stringify(response.body)).not.toContain('authUserId');
  });

  it('allows reading active consents for account setup', async () => {
    const response = await request(app.getHttpServer()).get('/api/v1/me/consents')
      .set('Authorization', 'Bearer synthetic-token').expect(200);
    expect(response.body).toEqual({ data: [] });
  });

  it('requires an idempotency UUID for consent mutations', async () => {
    const body = { purpose: 'privacy', version: 'v1', granted: true, consentId: '44444444-4444-4444-8444-444444444444' };
    await request(app.getHttpServer()).post('/api/v1/me/consents')
      .set('Authorization', 'Bearer synthetic-token').send(body).expect(400);
    await request(app.getHttpServer()).post('/api/v1/me/consents')
      .set('Authorization', 'Bearer synthetic-token').set('Idempotency-Key', 'invalid').send(body).expect(400);
    await request(app.getHttpServer()).post('/api/v1/me/consents')
      .set('Authorization', 'Bearer synthetic-token').set('Idempotency-Key', '55555555-5555-4555-8555-555555555555').send(body).expect(200);
  });

  it('returns safe field errors for invalid inputs without reflecting their values', async () => {
    const sensitive = 'synthetic-private-value';
    const response = await request(app.getHttpServer()).post('/api/v1/me/bootstrap')
      .set('Authorization', 'Bearer synthetic-token')
      .send({ username: '   ', timezone: sensitive, adultConsent: true }).expect(400);
    expect(response.body.error.fields).toEqual(expect.arrayContaining([
      expect.objectContaining({ field: 'username', message: expect.any(String) }),
      expect.objectContaining({ field: 'timezone', message: expect.any(String) }),
    ]));
    expect(JSON.stringify(response.body)).not.toContain(sensitive);
  });

  it('reports unknown fields without reflecting attacker-controlled field names', async () => {
    const field = 'synthetic-private-field';
    const response = await request(app.getHttpServer()).patch('/api/v1/me')
      .set('Authorization', 'Bearer synthetic-token')
      .send({ [field]: 'synthetic-private-value' }).expect(400);
    expect(response.body.error.fields).toEqual([{ field: '_form', message: expect.any(String) }]);
    expect(JSON.stringify(response.body)).not.toContain(field);
    expect(JSON.stringify(response.body)).not.toContain('synthetic-private-value');
  });

  it('returns 409 USERNAME_TAKEN with field error when bootstrap or update username collides', async () => {
    usersService.bootstrap.mockRejectedValueOnce(new UsernameTakenException());
    const bootstrapRes = await request(app.getHttpServer()).post('/api/v1/me/bootstrap')
      .set('Authorization', 'Bearer synthetic-token')
      .send({ username: 'sudah_dipakai', timezone: 'Asia/Jakarta', adultConsent: true }).expect(409);
    expect(bootstrapRes.body.error).toMatchObject({
      code: 'USERNAME_TAKEN',
      message: 'Nama samaran sudah dipakai.',
      fields: [{ field: 'username', message: 'Nama samaran sudah dipakai.' }],
    });
    expect(JSON.stringify(bootstrapRes.body)).not.toContain('sudah_dipakai');

    usersService.updateProfile.mockRejectedValueOnce(new UsernameTakenException());
    const patchRes = await request(app.getHttpServer()).patch('/api/v1/me')
      .set('Authorization', 'Bearer synthetic-token')
      .send({ username: 'sudah_dipakai' }).expect(409);
    expect(patchRes.body.error).toMatchObject({
      code: 'USERNAME_TAKEN',
      message: 'Nama samaran sudah dipakai.',
      fields: [{ field: 'username', message: 'Nama samaran sudah dipakai.' }],
    });
    expect(JSON.stringify(patchRes.body)).not.toContain('sudah_dipakai');
  });
});
