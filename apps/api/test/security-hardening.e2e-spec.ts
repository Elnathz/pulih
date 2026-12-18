import {
  ForbiddenException,
  UnauthorizedException,
  type INestApplication,
} from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { vi } from 'vitest';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/app.setup.js';
import { AuthService } from '../src/modules/auth/auth.service.js';
import { PrismaService } from '../src/modules/database/prisma.service.js';
import { StorageService } from '../src/modules/karya/storage.service.js';

const victimId = '61000000-6100-4000-8000-000000000001';
const attackerId = '61000000-6100-4000-8000-000000000002';
const adminId = '61000000-6100-4000-8000-000000000003';
const victimTxId = '61000000-6100-4000-8000-000000000011';
const victimDebtId = '61000000-6100-4000-8000-000000000012';
const victimGoalId = '61000000-6100-4000-8000-000000000013';
const victimPaymentId = '61000000-6100-4000-8000-000000000014';
const victimAssignmentId = '61000000-6100-4000-8000-000000000015';
const privateObjectKey = `karya/assignments/${victimAssignmentId}/submissions/secret-file.pdf`;
const now = new Date('2026-12-05T10:00:00.000Z');
const testKey = Buffer.alloc(32, 23).toString('base64');

type ActorMode =
  | 'INVALID_JWT'
  | 'USER'
  | 'PARTNER'
  | 'MODERATOR'
  | 'ADMIN'
  | 'UNVERIFIED_EMAIL'
  | 'MISSING_CONSENT'
  | 'NON_ADULT'
  | 'SUSPENDED';

describe('WBS 6.1.1 cross-module security, RBAC, IDOR, and leak prevention (e2e)', () => {
  let app: INestApplication<App>;
  let mode: ActorMode = 'USER';
  let prevKey: string | undefined;
  let prevVersion: string | undefined;

  const mockTx = {
    idempotencyKey: {
      deleteMany: vi.fn().mockResolvedValue({ count: 0 }),
      findUnique: vi.fn().mockResolvedValue(null),
      create: vi.fn().mockResolvedValue({}),
    },
    jobAssignment: {
      findUnique: vi.fn(({ where }: { where: { id: string } }) => {
        if (where.id !== victimAssignmentId) return Promise.resolve(null);
        return Promise.resolve({
          id: victimAssignmentId,
          jobId: '61000000-6100-4000-8000-000000000020',
          workerId: victimId,
          status: 'PAID',
          titleSnapshot: 'Pekerjaan Rahasia Korban',
          instructionsSnapshot: 'Instruksi privat',
          deliverableTypeSnapshot: 'FILE',
          criteriaSnapshot: 'Kriteria privat',
          rewardSnapshot: 100000n,
          deadlineSnapshot: now,
          revisionLimitSnapshot: 2,
          paymentCommitmentSnapshot: 'Komitmen privat',
          demoOnlySnapshot: false,
          fundingStatusSnapshot: 'CONFIRMED',
          revisionsUsed: 0,
          assignedAt: now,
          startedAt: now,
          expiresAt: null,
          updatedAt: now,
          job: {
            partnerId: '61000000-6100-4000-8000-000000000021',
            partner: {
              id: '61000000-6100-4000-8000-000000000021',
              ownerId: '61000000-6100-4000-8000-000000000099',
              displayName: 'Mitra Uji',
              demoOnly: false,
              status: 'VERIFIED',
              verifiedAt: now,
            },
          },
          worker: { username: 'victim_user' },
          statusEvents: [],
          submissions: [
            {
              id: '61000000-6100-4000-8000-000000000030',
              version: 1,
              textBody: null,
              submittedAt: now,
              files: [
                {
                  id: '61000000-6100-4000-8000-000000000031',
                  objectKey: privateObjectKey,
                  mime: 'application/pdf',
                  sizeBytes: 1024n,
                },
              ],
              review: null,
            },
          ],
          payment: {
            id: victimPaymentId,
            amountIdr: 100000n,
            status: 'CONFIRMED',
            proofObjectKey: null,
            paidClaimedAt: now,
            confirmedAt: now,
            createdAt: now,
            updatedAt: now,
          },
          // Only RESOLVED dispute exists; ADMIN must NOT download private files after resolution.
          disputes: [
            {
              id: '61000000-6100-4000-8000-000000000040',
              status: 'RESOLVED',
            },
          ],
        });
      }),
    },
    jobDispute: {
      findFirst: vi.fn().mockResolvedValue(null),
    },
    jobSubmissionFile: {
      findFirst: vi.fn().mockResolvedValue({ id: '61000000-6100-4000-8000-000000000031' }),
    },
    debt: {
      findUnique: vi.fn(({ where }: { where: { id: string } }) =>
        Promise.resolve(
          where.id === victimDebtId
            ? {
                id: victimDebtId,
                userId: victimId,
                creditorAliasCiphertext: 'v1:encrypted',
                initialAmountIdr: 500000n,
                outstandingIdr: 500000n,
                interestBps: null,
                feesIdr: null,
                dueOn: null,
                status: 'ACTIVE',
                createdAt: now,
                updatedAt: now,
                payments: [],
              }
            : null,
        ),
      ),
    },
    financialGoal: {
      findUnique: vi.fn(({ where }: { where: { id: string } }) =>
        Promise.resolve(
          where.id === victimGoalId
            ? {
                id: victimGoalId,
                userId: victimId,
                name: 'Dana Darurat Korban',
                targetIdr: 1000000n,
                status: 'ACTIVE',
                createdAt: now,
                updatedAt: now,
                allocations: [],
              }
            : null,
        ),
      ),
    },
    $queryRaw: vi.fn((strings: TemplateStringsArray, ...values: unknown[]) => {
      const sql = strings.join(' ');
      const id = String(values[0]);
      if (sql.includes('FROM pulih_private.transactions') && id === victimTxId) {
        return Promise.resolve([
          {
            id: victimTxId,
            user_id: victimId,
            direction: 'EXPENSE',
            source_type: 'MANUAL',
            voided_at: null,
          },
        ]);
      }
      if (sql.includes('FROM pulih_private.debts') && id === victimDebtId) {
        return Promise.resolve([
          {
            id: victimDebtId,
            user_id: victimId,
            initial_amount_idr: 500000n,
            outstanding_idr: 500000n,
            status: 'ACTIVE',
          },
        ]);
      }
      if (sql.includes('FROM pulih_private.financial_goals') && id === victimGoalId) {
        return Promise.resolve([
          {
            id: victimGoalId,
            user_id: victimId,
            status: 'ACTIVE',
          },
        ]);
      }
      if (sql.includes('FROM pulih_private.job_payments') && id === victimPaymentId) {
        return Promise.resolve([
          {
            id: victimPaymentId,
            assignment_id: victimAssignmentId,
            amount_idr: 100000n,
            status: 'CONFIRMED',
            confirmed_at: now,
            receiver_id: victimId,
            worker_id: victimId,
            assignment_status: 'PAID',
            title_snapshot: 'Pekerjaan Rahasia Korban',
            demo_only_snapshot: false,
          },
        ]);
      }
      return Promise.resolve([]);
    }),
  };

  beforeAll(async () => {
    prevKey = process.env.APP_ENCRYPTION_KEY;
    prevVersion = process.env.KEY_VERSION;
    process.env.APP_ENCRYPTION_KEY = testKey;
    process.env.KEY_VERSION = '1';

    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(PrismaService)
      .useValue({
        getClient: () => ({
          ...mockTx,
          $transaction: vi.fn((fn: (tx: typeof mockTx) => Promise<unknown>) =>
            fn(mockTx),
          ),
        }),
      })
      .overrideProvider(StorageService)
      .useValue({
        createSignedUploadUrl: vi.fn(),
        createSignedDownloadUrl: vi.fn(),
        assertObjectValid: vi.fn(),
      })
      .overrideProvider(AuthService)
      .useValue({
        authenticate: vi.fn(() => {
          if (mode === 'INVALID_JWT') {
            return Promise.reject(new UnauthorizedException());
          }
          const roleMap: Record<Exclude<ActorMode, 'INVALID_JWT'>, string[]> = {
            USER: ['USER'],
            PARTNER: ['USER', 'PARTNER'],
            MODERATOR: ['USER', 'MODERATOR'],
            ADMIN: ['USER', 'ADMIN'],
            UNVERIFIED_EMAIL: ['USER'],
            MISSING_CONSENT: ['USER'],
            NON_ADULT: ['USER'],
            SUSPENDED: ['USER'],
          };
          const profileId = mode === 'ADMIN' ? adminId : attackerId;
          return Promise.resolve({
            authUserId: `auth-${profileId}`,
            profile: {
              id: profileId,
              status: mode === 'SUSPENDED' ? 'SUSPENDED' : 'ACTIVE',
              timezone: 'Asia/Jakarta',
              adultConfirmed: mode !== 'NON_ADULT',
              roles: roleMap[mode],
            },
          });
        }),
        assertEmailVerified: vi.fn(() => {
          if (mode === 'UNVERIFIED_EMAIL') {
            return Promise.reject(new ForbiddenException());
          }
          return Promise.resolve();
        }),
        assertRequiredConsents: vi.fn(() => {
          if (mode === 'MISSING_CONSENT') {
            return Promise.reject(new ForbiddenException());
          }
          return Promise.resolve();
        }),
      })
      .compile();

    app = moduleRef.createNestApplication();
    configureApp(app);
    await app.init();
  });

  afterAll(async () => {
    await app.close();
    if (prevKey === undefined) delete process.env.APP_ENCRYPTION_KEY;
    else process.env.APP_ENCRYPTION_KEY = prevKey;
    if (prevVersion === undefined) delete process.env.KEY_VERSION;
    else process.env.KEY_VERSION = prevVersion;
  });

  beforeEach(() => {
    mode = 'USER';
  });

  it('rejects missing or invalid Bearer tokens across all private P0 route groups with 401 and no-store', async () => {
    const privateGets = [
      '/api/v1/me',
      '/api/v1/recovery/summary',
      '/api/v1/dashboard',
      '/api/v1/community/status',
      '/api/v1/moderation/queue',
      '/api/v1/admin/partners',
      '/api/v1/admin/jobs',
      '/api/v1/admin/disputes',
      '/api/v1/admin/articles',
      '/api/v1/karya/jobs',
      '/api/v1/finance/transactions',
      '/api/v1/finance/summary',
      '/api/v1/finance/debts',
      '/api/v1/finance/goals',
      '/api/v1/finance/import-karya',
    ];

    for (const path of privateGets) {
      const noHeader = await request(app.getHttpServer()).get(path).expect(401);
      expect(noHeader.headers['cache-control']).toContain('no-store');
      expect(noHeader.body.error).toMatchObject({ code: 'UNAUTHORIZED' });
    }

    mode = 'INVALID_JWT';
    const badJwt = await request(app.getHttpServer())
      .get('/api/v1/finance/summary')
      .set('Authorization', 'Bearer tampered.jwt.token')
      .expect(401);
    expect(badJwt.headers['cache-control']).toContain('no-store');
    expect(JSON.stringify(badJwt.body)).not.toContain('tampered.jwt.token');
  });

  it('enforces RBAC strictly across USER, PARTNER, and retired MODERATOR boundaries', async () => {
    mode = 'USER';
    for (const path of [
      '/api/v1/moderation/queue',
      '/api/v1/moderation/sanctions',
      '/api/v1/moderation/audit-logs',
      '/api/v1/admin/partners',
      '/api/v1/admin/jobs',
      '/api/v1/admin/disputes',
      '/api/v1/admin/articles',
      '/api/v1/partner/jobs',
    ]) {
      await request(app.getHttpServer())
        .get(path)
        .set('Authorization', 'Bearer token')
        .expect(403);
    }

    mode = 'PARTNER';
    await request(app.getHttpServer())
      .get('/api/v1/moderation/queue')
      .set('Authorization', 'Bearer token')
      .expect(403);
    await request(app.getHttpServer())
      .get('/api/v1/admin/partners')
      .set('Authorization', 'Bearer token')
      .expect(403);

    mode = 'MODERATOR';
    await request(app.getHttpServer())
      .get('/api/v1/moderation/queue?scope=POST')
      .set('Authorization', 'Bearer token')
      .expect(403);
    await request(app.getHttpServer())
      .get('/api/v1/admin/partners')
      .set('Authorization', 'Bearer token')
      .expect(403);
    await request(app.getHttpServer())
      .get('/api/v1/admin/disputes')
      .set('Authorization', 'Bearer token')
      .expect(403);
  });

  it('blocks unverified email, missing consent, non-adult, and suspended accounts on protected mutations', async () => {
    const mutationPayload = {
      name: 'Dana Darurat',
      targetIdr: '1000000',
    };

    for (const blockedMode of [
      'UNVERIFIED_EMAIL',
      'MISSING_CONSENT',
      'NON_ADULT',
      'SUSPENDED',
    ] as const) {
      mode = blockedMode;
      await request(app.getHttpServer())
        .post('/api/v1/finance/goals')
        .set('Authorization', 'Bearer token')
        .set('Idempotency-Key', '61000000-6100-4000-8000-000000000101')
        .send(mutationPayload)
        .expect(403);
    }
  });

  it('blocks cross-user IDOR on Finance, Karya assignments, and private file downloads with 404 and zero data leakage', async () => {
    mode = 'USER';

    const checks = [
      request(app.getHttpServer())
        .post(`/api/v1/finance/transactions/${victimTxId}/void`)
        .set('Authorization', 'Bearer token')
        .set('Idempotency-Key', '61000000-6100-4000-8000-000000000201')
        .send({ reason: 'Percobaan akses asing' }),
      request(app.getHttpServer())
        .post(`/api/v1/finance/debts/${victimDebtId}/payments`)
        .set('Authorization', 'Bearer token')
        .set('Idempotency-Key', '61000000-6100-4000-8000-000000000202')
        .send({ principalIdr: '10000', paidOn: '2026-12-05' }),
      request(app.getHttpServer())
        .get(`/api/v1/finance/debts/${victimDebtId}/projection?monthlyAllocationIdr=100000`)
        .set('Authorization', 'Bearer token'),
      request(app.getHttpServer())
        .patch(`/api/v1/finance/goals/${victimGoalId}`)
        .set('Authorization', 'Bearer token')
        .send({ name: 'Ubah Paksa' }),
      request(app.getHttpServer())
        .post(`/api/v1/finance/goals/${victimGoalId}/allocations`)
        .set('Authorization', 'Bearer token')
        .set('Idempotency-Key', '61000000-6100-4000-8000-000000000203')
        .send({ amountIdr: '50000', allocatedOn: '2026-12-05' }),
      request(app.getHttpServer())
        .post(`/api/v1/finance/import-karya/${victimPaymentId}`)
        .set('Authorization', 'Bearer token')
        .set('Idempotency-Key', '61000000-6100-4000-8000-000000000204')
        .send({ confirmImport: true }),
      request(app.getHttpServer())
        .get(`/api/v1/karya/assignments/${victimAssignmentId}`)
        .set('Authorization', 'Bearer token'),
      request(app.getHttpServer())
        .post('/api/v1/uploads/sign-download')
        .set('Authorization', 'Bearer token')
        .send({
          assignmentId: victimAssignmentId,
          objectKey: privateObjectKey,
        }),
    ];

    for (const req of checks) {
      const res = await req.expect(404);
      const serialized = JSON.stringify(res.body);
      expect(serialized).not.toContain('Korban');
      expect(serialized).not.toContain(privateObjectKey);
      expect(serialized).not.toContain('victim_user');
    }

    // ADMIN cannot download private submission files once dispute is no longer OPEN.
    mode = 'ADMIN';
    await request(app.getHttpServer())
      .post('/api/v1/uploads/sign-download')
      .set('Authorization', 'Bearer token')
      .send({
        assignmentId: victimAssignmentId,
        objectKey: privateObjectKey,
      })
      .expect(404);
  });
});
