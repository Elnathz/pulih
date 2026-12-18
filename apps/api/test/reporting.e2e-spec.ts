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
import { StorageService } from '../src/modules/karya/storage.service.js';

const USER_A_ID = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const USER_B_ID = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
const ADMIN_ID = 'dddddddd-dddd-4ddd-8ddd-dddddddddddd';
const MOD_ID = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc';

const profilesByToken: Record<
  string,
  {
    authUserId: string;
    profile: {
      id: string;
      username: string;
      timezone: string;
      locale: string;
      status: string;
      adultConfirmed: boolean;
      roles: string[];
    };
  }
> = {
  'token-user-a': {
    authUserId: '11111111-1111-4111-8111-111111111111',
    profile: {
      id: USER_A_ID,
      username: 'usera',
      timezone: 'Asia/Jakarta',
      locale: 'id',
      status: 'ACTIVE',
      adultConfirmed: true,
      roles: ['USER'],
    },
  },
  'token-user-b': {
    authUserId: '22222222-2222-4222-8222-222222222222',
    profile: {
      id: USER_B_ID,
      username: 'userb',
      timezone: 'Asia/Jakarta',
      locale: 'id',
      status: 'ACTIVE',
      adultConfirmed: true,
      roles: ['USER'],
    },
  },
  'token-admin': {
    authUserId: '44444444-4444-4444-8444-444444444444',
    profile: {
      id: ADMIN_ID,
      username: 'admin_laporan',
      timezone: 'Asia/Jakarta',
      locale: 'id',
      status: 'ACTIVE',
      adultConfirmed: true,
      roles: ['ADMIN'],
    },
  },
  'token-mod': {
    authUserId: '33333333-3333-4333-8333-333333333333',
    profile: {
      id: MOD_ID,
      username: 'moderator1',
      timezone: 'Asia/Jakarta',
      locale: 'id',
      status: 'ACTIVE',
      adultConfirmed: true,
      roles: ['USER', 'MODERATOR'],
    },
  },
};

function makeInMemoryPrisma() {
  const reports = new Map<string, Record<string, unknown>>();
  const evidences: Array<Record<string, unknown>> = [];
  const histories: Array<Record<string, unknown>> = [];
  const idempotency = new Map<string, Record<string, unknown>>();

  const hydrate = (row: Record<string, unknown>) => ({
    ...row,
    evidences: evidences.filter((e) => e.reportId === row.id),
    statusHistories: histories.filter((h) => h.reportId === row.id),
  });

  const client = {
    gamblingReport: {
      findFirst: vi.fn(async ({ where }: { where: Record<string, unknown> }) => {
        for (const r of reports.values()) {
          if (
            where.guestIdempotencyKey &&
            r.guestIdempotencyKey === where.guestIdempotencyKey
          ) {
            return hydrate(r);
          }
        }
        return null;
      }),
      findUnique: vi.fn(async ({ where }: { where: { id: string } }) => {
        const r = reports.get(where.id);
        return r ? hydrate(r) : null;
      }),
      findMany: vi.fn(
        async ({
          where,
          take,
        }: {
          where?: { reporterId?: string; status?: string };
          take?: number;
        }) => {
          let rows = [...reports.values()];
          if (where?.reporterId) {
            rows = rows.filter((r) => r.reporterId === where.reporterId);
          }
          if (where?.status) {
            rows = rows.filter((r) => r.status === where.status);
          }
          rows.sort(
            (a, b) =>
              (b.createdAt as Date).getTime() - (a.createdAt as Date).getTime(),
          );
          return rows.slice(0, take ?? 50).map(hydrate);
        },
      ),
      groupBy: vi.fn(
        async ({ where }: { where?: { targetHash?: { in: string[] } } }) => {
          const counts = new Map<string, number>();
          for (const r of reports.values()) {
            const hash = String(r.targetHash);
            if (where?.targetHash?.in && !where.targetHash.in.includes(hash)) {
              continue;
            }
            counts.set(hash, (counts.get(hash) ?? 0) + 1);
          }
          return [...counts.entries()].map(([targetHash, count]) => ({
            targetHash,
            _count: { _all: count },
          }));
        },
      ),
      create: vi.fn(async ({ data }: { data: Record<string, unknown> }) => {
        const now = new Date();
        const row: Record<string, unknown> = {
          ...data,
          status: data.status ?? 'SUBMITTED',
          revision: data.revision ?? 1,
          forwardingChannel: data.forwardingChannel ?? null,
          officialReferenceCiphertext: data.officialReferenceCiphertext ?? null,
          createdAt: now,
          updatedAt: now,
        };
        reports.set(String(row.id), row);
        return row;
      }),
      updateMany: vi.fn(
        async ({
          where,
          data,
        }: {
          where: { id: string; revision: number };
          data: Record<string, unknown>;
        }) => {
          const current = reports.get(where.id);
          if (!current || current.revision !== where.revision) {
            return { count: 0 };
          }
          const updated = {
            ...current,
            ...data,
            revision: Number(current.revision) + 1,
            updatedAt: new Date(),
          };
          reports.set(where.id, updated);
          return { count: 1 };
        },
      ),
    },
    reportEvidence: {
      createMany: vi.fn(async ({ data }: { data: Array<Record<string, unknown>> }) => {
        for (const item of data) {
          evidences.push({ ...item, uploadedAt: new Date() });
        }
        return { count: data.length };
      }),
      findFirst: vi.fn(
        async ({ where }: { where: { id: string; reportId: string } }) =>
          evidences.find(
            (e) => e.id === where.id && e.reportId === where.reportId,
          ) ?? null,
      ),
    },
    reportStatusHistory: {
      create: vi.fn(async ({ data }: { data: Record<string, unknown> }) => {
        histories.push({ ...data, createdAt: new Date() });
        return data;
      }),
    },
    idempotencyKey: {
      findUnique: vi.fn(
        async ({
          where,
        }: {
          where: {
            userId_operation_key: {
              userId: string;
              operation: string;
              key: string;
            };
          };
        }) => {
          const k = where.userId_operation_key;
          return idempotency.get(`${k.userId}:${k.operation}:${k.key}`) ?? null;
        },
      ),
      create: vi.fn(async ({ data }: { data: Record<string, unknown> }) => {
        idempotency.set(
          `${String(data.userId)}:${String(data.operation)}:${String(data.key)}`,
          data,
        );
        return data;
      }),
    },
    auditLog: {
      create: vi.fn(async ({ data }: { data: Record<string, unknown> }) => data),
    },
    $transaction: vi.fn(async (fn: (tx: unknown) => Promise<unknown>) => fn(client)),
  };

  return { getClient: () => client } as unknown as PrismaService;
}

describe('F08 Lapor Judol reporting endpoints (e2e)', () => {
  let app: INestApplication<App>;
  const prevEncKey = process.env.APP_ENCRYPTION_KEY;
  const prevHmacKey = process.env.REPORT_HMAC_KEY;
  const prevKeyVersion = process.env.KEY_VERSION;
  const prevCorsOrigins = process.env.CORS_ORIGINS;

  beforeAll(async () => {
    process.env.APP_ENCRYPTION_KEY = Buffer.alloc(32, 11).toString('base64');
    process.env.REPORT_HMAC_KEY = Buffer.alloc(32, 23).toString('base64');
    process.env.KEY_VERSION = '1';
    process.env.CORS_ORIGINS = 'https://web.example.test';

    const auth = {
      authenticate: vi.fn(async (token: string) => {
        const entry = profilesByToken[token];
        if (!entry) throw new UnauthorizedException();
        return { ...entry, hasRequiredConsents: true };
      }),
      assertEmailVerified: vi.fn(async (token: string) => {
        if (!profilesByToken[token]) throw new ForbiddenException();
      }),
      assertRequiredConsents: vi.fn().mockResolvedValue(undefined),
    };

    const storage = {
      createSignedUploadUrl: vi.fn(async (objectKey: string) => ({
        objectKey,
        uploadUrl: 'https://storage.example.test/signed-upload',
        token: 'signed-upload-token',
        expiresInSeconds: 120,
      })),
      createSignedDownloadUrl: vi.fn(async (objectKey: string) => ({
        objectKey,
        downloadUrl: 'https://storage.example.test/signed-download',
        expiresInSeconds: 300,
      })),
      assertObjectValid: vi.fn(
        async (_objectKey: string, opts: { expectedMime?: string }) => ({
          sizeBytes: 2048,
          mime: opts.expectedMime ?? 'image/png',
        }),
      ),
    };

    const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(AuthService)
      .useValue(auth)
      .overrideProvider(PrismaService)
      .useValue(makeInMemoryPrisma())
      .overrideProvider(StorageService)
      .useValue(storage)
      .compile();

    app = moduleRef.createNestApplication();
    configureApp(app);
    await app.init();
  });

  afterAll(async () => {
    await app.close();
    if (prevEncKey === undefined) delete process.env.APP_ENCRYPTION_KEY;
    else process.env.APP_ENCRYPTION_KEY = prevEncKey;
    if (prevHmacKey === undefined) delete process.env.REPORT_HMAC_KEY;
    else process.env.REPORT_HMAC_KEY = prevHmacKey;
    if (prevKeyVersion === undefined) delete process.env.KEY_VERSION;
    else process.env.KEY_VERSION = prevKeyVersion;
    if (prevCorsOrigins === undefined) delete process.env.CORS_ORIGINS;
    else process.env.CORS_ORIGINS = prevCorsOrigins;
  });

  it('rejects invalid Bearer token on optional-auth routes rather than downgrading to guest', async () => {
    await request(app.getHttpServer())
      .post('/api/v1/reports')
      .set('Authorization', 'Bearer invalid-token')
      .set('Idempotency-Key', '11111111-1111-4111-8111-111111111101')
      .send({
        category: 'SITE_URL',
        platform: 'Website',
        target: 'https://bandar.test/slot',
        observedAt: '2026-12-09T02:00:00.000Z',
      })
      .expect(401);
  });

  it('supports guest submission, X-Report-Token lookup, 404 on wrong token, and 429 with Retry-After on brute force', async () => {
    const server = app.getHttpServer();
    const createRes = await request(server)
      .post('/api/v1/reports')
      .set('Idempotency-Key', '11111111-1111-4111-8111-111111111102')
      .set('X-Forwarded-For', '198.51.100.10')
      .send({
        category: 'SITE_URL',
        platform: 'Website',
        target: 'https://situs-judol.test/daftar?utm_source=ig',
        description: 'Muncul di iklan malam hari',
        observedAt: '2026-12-09T02:00:00.000Z',
        enableTracking: true,
      })
      .expect(201);

    expect(createRes.headers['cache-control']).toContain('no-store');
    const reportId = createRes.body.data.id as string;
    const guestToken = createRes.body.data.guestTrackingToken as string;
    expect(guestToken).toBeTruthy();
    expect(createRes.body.data.safeSummary).not.toMatch(/https?:\/\//i);
    expect(createRes.body.data.officialChannel.url).toBe('https://aduankonten.id/');

    const detailRes = await request(server)
      .get(`/api/v1/reports/${reportId}`)
      .set('X-Forwarded-For', '198.51.100.10')
      .set('X-Report-Token', guestToken)
      .expect(200);
    expect(detailRes.body.data.id).toBe(reportId);

    for (let i = 0; i < 10; i += 1) {
      await request(server)
        .get(`/api/v1/reports/${reportId}`)
        .set('X-Forwarded-For', '198.51.100.77')
        .set('X-Report-Token', 'invalid-token-attempt-00000000')
        .expect(404);
    }

    const rateLimited = await request(server)
      .get(`/api/v1/reports/${reportId}`)
      .set('Origin', 'https://web.example.test')
      .set('X-Forwarded-For', '198.51.100.77')
      .set('X-Report-Token', 'invalid-token-attempt-00000000')
      .expect(429);
    expect(Number(rateLimited.headers['retry-after'])).toBeGreaterThan(0);
    expect(rateLimited.headers['access-control-expose-headers']).toContain(
      'Retry-After',
    );
  });

  it('supports authenticated upload-sign, report creation with evidence, owner isolation, sign-download, and admin transitions', async () => {
    const server = app.getHttpServer();

    const signRes = await request(server)
      .post('/api/v1/reports/upload-sign')
      .set('Authorization', 'Bearer token-user-a')
      .send({
        fileName: 'tangkapan-layar.png',
        mime: 'image/png',
        sizeBytes: 2048,
      })
      .expect(201);
    const objectKey = signRes.body.data.objectKey as string;
    expect(objectKey).toContain(`reports/uploads/${USER_A_ID}/`);

    const createRes = await request(server)
      .post('/api/v1/reports')
      .set('Authorization', 'Bearer token-user-a')
      .set('Idempotency-Key', '11111111-1111-4111-8111-111111111103')
      .send({
        category: 'BANK_OR_EWALLET_ACCOUNT',
        platform: 'Bank BCA',
        target: 'BCA 1234-5678-90',
        observedAt: '2026-12-09T02:30:00.000Z',
        evidences: [{ objectKey, mime: 'image/png', sizeBytes: 2048 }],
      })
      .expect(201);

    const reportId = createRes.body.data.id as string;
    const evidenceId = createRes.body.data.evidences[0].id as string;
    expect(createRes.body.data.guestTrackingToken).toBeNull();
    expect(createRes.body.data.officialChannel.code).toBe('CEK_REKENING');

    const mineRes = await request(server)
      .get('/api/v1/reports/mine')
      .set('Authorization', 'Bearer token-user-a')
      .expect(200);
    expect(mineRes.body.data.some((r: { id: string }) => r.id === reportId)).toBe(true);

    // IDOR protection: User B cannot view report or sign evidence download
    await request(server)
      .get(`/api/v1/reports/${reportId}`)
      .set('Authorization', 'Bearer token-user-b')
      .expect(404);
    await request(server)
      .post(`/api/v1/reports/${reportId}/evidences/${evidenceId}/sign-download`)
      .set('Authorization', 'Bearer token-user-b')
      .expect(404);

    // The report owner can sign evidence download
    const dlRes = await request(server)
      .post(`/api/v1/reports/${reportId}/evidences/${evidenceId}/sign-download`)
      .set('Authorization', 'Bearer token-user-a')
      .expect(201);
    expect(dlRes.body.data.downloadUrl).toContain('signed-download');

    // Regular user and legacy moderator cannot access the moderation queue
    await request(server)
      .get('/api/v1/moderation/gambling-reports')
      .set('Authorization', 'Bearer token-user-a')
      .expect(403);

    await request(server)
      .get('/api/v1/moderation/gambling-reports')
      .set('Authorization', 'Bearer token-mod')
      .expect(403);

    await request(server)
      .post(`/api/v1/reports/${reportId}/evidences/${evidenceId}/sign-download`)
      .set('Authorization', 'Bearer token-mod')
      .expect(404);

    await request(server)
      .get(`/api/v1/reports/${reportId}`)
      .set('Authorization', 'Bearer token-mod')
      .expect(404);
    await request(server)
      .get(`/api/v1/reports/${reportId}`)
      .set('Authorization', 'Bearer token-admin')
      .expect(200);
    await request(server)
      .post(`/api/v1/reports/${reportId}/evidences/${evidenceId}/sign-download`)
      .set('Authorization', 'Bearer token-admin')
      .expect(201);

    // Admin queue lists report and transitions through state machine
    const queueRes = await request(server)
      .get('/api/v1/moderation/gambling-reports')
      .set('Authorization', 'Bearer token-admin')
      .expect(200);
    expect(queueRes.body.data.some((r: { id: string }) => r.id === reportId)).toBe(true);

    await request(server)
      .post(`/api/v1/moderation/gambling-reports/${reportId}/transition`)
      .set('Authorization', 'Bearer token-admin')
      .set('Idempotency-Key', '11111111-1111-4111-8111-111111111104')
      .send({
        revision: 1,
        toStatus: 'UNDER_REVIEW',
        reasonCode: 'OTHER',
      })
      .expect(200);

    await request(server)
      .post(`/api/v1/moderation/gambling-reports/${reportId}/transition`)
      .set('Authorization', 'Bearer token-admin')
      .set('Idempotency-Key', '11111111-1111-4111-8111-111111111105')
      .send({
        revision: 2,
        toStatus: 'READY_TO_REPORT',
        reasonCode: 'READY_FOR_OFFICIAL_CHANNEL',
      })
      .expect(200);

    const forwarded = await request(server)
      .post(`/api/v1/moderation/gambling-reports/${reportId}/transition`)
      .set('Authorization', 'Bearer token-admin')
      .set('Idempotency-Key', '11111111-1111-4111-8111-111111111106')
      .send({
        revision: 3,
        toStatus: 'FORWARDED',
        reasonCode: 'FORWARDED_WITH_REFERENCE',
        forwardingChannel: 'CEK_REKENING',
        officialReference: 'CRK-2026-0099',
      })
      .expect(200);
    expect(forwarded.body.data.status).toBe('FORWARDED');
    expect(forwarded.body.data.officialReference).toBe('CRK-2026-0099');
  });
});
