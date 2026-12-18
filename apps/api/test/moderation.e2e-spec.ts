import { type INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { vi } from 'vitest';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/app.setup.js';
import { AuthService } from '../src/modules/auth/auth.service.js';
import { encryptReportNote } from '../src/modules/community/community-text.js';
import { PrismaService } from '../src/modules/database/prisma.service.js';

const legacyModeratorId = '10000000-1000-4000-8000-000000000001';
const adminId = '10000000-1000-4000-8000-000000000002';
const regularUserId = '10000000-1000-4000-8000-000000000003';
const authorId = '10000000-1000-4000-8000-000000000004';
const reporterId = '10000000-1000-4000-8000-000000000005';
const pendingPostId = '20000000-2000-4000-8000-000000000001';
const approvedPostId = '20000000-2000-4000-8000-000000000002';
const ownPostId = '20000000-2000-4000-8000-000000000003';
const pendingCommentId = '30000000-3000-4000-8000-000000000001';
const parentCommentId = '30000000-3000-4000-8000-000000000002';
const reportId = '40000000-4000-4000-8000-000000000001';
const selfReportId = '40000000-4000-4000-8000-000000000002';
const sanctionId = '50000000-5000-4000-8000-000000000001';
const flagId = '7b801f20-41aa-4d62-9b10-000000000001';
const now = new Date('2026-12-03T06:00:00.000Z');

describe('Moderation Center HTTP boundaries (WBS 3.2 / F14)', () => {
  let app: INestApplication<App>;
  let activeActor: 'MODERATOR' | 'ADMIN' | 'USER' = 'ADMIN';
  let writeEnabled = false;
  let postStatuses: Record<string, 'PENDING' | 'APPROVED' | 'REJECTED' | 'REMOVED'>;
  let commentStatuses: Record<string, 'PENDING' | 'APPROVED' | 'REJECTED' | 'REMOVED'>;
  let reportStatus: 'OPEN' | 'RESOLVED' | 'DISMISSED';
  let sanctionRevokedAt: Date | null;
  let auditEntries: Array<{
    id: string;
    actorId: string | null;
    action: string;
    entityType: string;
    entityId: string | null;
    requestId: string;
    metadata: Record<string, unknown>;
    occurredAt: Date;
  }>;
  let storedIdem: Map<string, { requestHash: string; resourceId: string }>;
  let encryptedNote: string;

  const profileMap = () => ({
    MODERATOR: {
      profileId: legacyModeratorId,
      authUserId: 'auth-mod',
      roles: ['MODERATOR'],
      username: 'mod_satu',
    },
    ADMIN: {
      profileId: adminId,
      authUserId: 'auth-admin',
      roles: ['ADMIN', 'USER'],
      username: 'admin_satu',
    },
    USER: {
      profileId: regularUserId,
      authUserId: 'auth-user',
      roles: ['USER'],
      username: 'user_biasa',
    },
  });

  const mockTx = {
    $queryRaw: vi.fn().mockImplementation((strings: TemplateStringsArray, ...values: unknown[]) => {
      const sql = strings.join(' ');
      if (sql.includes('FROM pulih_private.posts')) {
        const id = values[0] as string;
        if (id === pendingPostId) {
          return Promise.resolve([{ id, author_id: authorId, status: postStatuses[id] }]);
        }
        if (id === approvedPostId) {
          return Promise.resolve([{ id, author_id: authorId, status: postStatuses[id] }]);
        }
        if (id === ownPostId) {
          return Promise.resolve([{ id, author_id: adminId, status: postStatuses[id] }]);
        }
        return Promise.resolve([]);
      }
      if (sql.includes('FROM pulih_private.comments')) {
        const id = values[0] as string;
        if (id === pendingCommentId) {
          return Promise.resolve([{ id, author_id: authorId, status: commentStatuses[id] }]);
        }
        return Promise.resolve([]);
      }
      if (sql.includes('FROM pulih_private.content_reports')) {
        const id = values[0] as string;
        if (id === reportId) {
          return Promise.resolve([{
            id,
            post_id: approvedPostId,
            comment_id: null,
            status: reportStatus,
            target_author_id: authorId,
          }]);
        }
        if (id === selfReportId) {
          return Promise.resolve([{
            id,
            post_id: ownPostId,
            comment_id: null,
            status: 'OPEN',
            target_author_id: adminId,
          }]);
        }
        return Promise.resolve([]);
      }
      if (sql.includes('FROM pulih_private.sanctions')) {
        const id = values[0] as string;
        if (id === sanctionId) {
          return Promise.resolve([{
            id,
            user_id: authorId,
            action: 'SUSPEND',
            revoked_at: sanctionRevokedAt,
          }]);
        }
        return Promise.resolve([]);
      }
      if (sql.includes('FROM pulih_private.feature_flags')) {
        return Promise.resolve([{ id: flagId, enabled: writeEnabled, updated_at: now }]);
      }
      return Promise.resolve([]);
    }),
    idempotencyKey: {
      deleteMany: vi.fn().mockResolvedValue({ count: 0 }),
      findUnique: vi.fn().mockImplementation(({ where }: { where: { userId_operation_key: { userId: string; key: string; operation: string } } }) => {
        const k = `${where.userId_operation_key.userId}:${where.userId_operation_key.key}:${where.userId_operation_key.operation}`;
        const hit = storedIdem.get(k);
        return Promise.resolve(hit ? { ...hit, expiresAt: new Date(Date.now() + 60_000) } : null);
      }),
      create: vi.fn().mockImplementation(({ data }: { data: { userId: string; key: string; operation: string; requestHash: string; resourceId: string } }) => {
        storedIdem.set(`${data.userId}:${data.key}:${data.operation}`, {
          requestHash: data.requestHash,
          resourceId: data.resourceId,
        });
        return Promise.resolve(data);
      }),
    },
    post: {
      findMany: vi.fn().mockImplementation(() =>
        Promise.resolve([
          {
            id: pendingPostId,
            authorId,
            category: 'JOURNEY',
            body: 'Cerita pemulihan hari ke-10 menunggu moderasi.',
            status: postStatuses[pendingPostId],
            revision: 1,
            createdAt: now,
            updatedAt: now,
            author: { username: 'penulis_satu' },
          },
        ]),
      ),
      findUnique: vi.fn().mockImplementation(({ where }: { where: { id: string } }) => {
        const id = where.id;
        if (!postStatuses[id]) return Promise.resolve(null);
        return Promise.resolve({
          id,
          authorId: id === ownPostId ? adminId : authorId,
          status: postStatuses[id],
          body: 'Isi kiriman',
          category: 'JOURNEY',
          revision: 1,
          createdAt: now,
          updatedAt: now,
          author: { username: 'penulis_satu' },
        });
      }),
      update: vi.fn().mockImplementation(({ where, data }: { where: { id: string }; data: { status: 'PENDING' | 'APPROVED' | 'REJECTED' | 'REMOVED' } }) => {
        postStatuses[where.id] = data.status;
        return Promise.resolve({ id: where.id, status: data.status });
      }),
    },
    comment: {
      findMany: vi.fn().mockImplementation(() =>
        Promise.resolve([
          {
            id: pendingCommentId,
            postId: approvedPostId,
            authorId,
            parentId: parentCommentId,
            body: 'Semangat menjalani hari ini.',
            status: commentStatuses[pendingCommentId],
            createdAt: now,
            updatedAt: now,
            author: { username: 'penulis_satu' },
            post: {
              id: approvedPostId,
              authorId,
              body: 'Kiriman induk yang sudah disetujui.',
              status: postStatuses[approvedPostId],
              author: { username: 'penulis_induk' },
            },
            parent: {
              id: parentCommentId,
              body: 'Komentar induk yang dibalas.',
              author: { username: 'komentator_induk' },
            },
          },
        ]),
      ),
      findUnique: vi.fn().mockImplementation(({ where }: { where: { id: string } }) => {
        if (where.id !== pendingCommentId) return Promise.resolve(null);
        return Promise.resolve({
          id: pendingCommentId,
          postId: approvedPostId,
          authorId,
          status: commentStatuses[pendingCommentId],
        });
      }),
      update: vi.fn().mockImplementation(({ where, data }: { where: { id: string }; data: { status: 'PENDING' | 'APPROVED' | 'REJECTED' | 'REMOVED' } }) => {
        commentStatuses[where.id] = data.status;
        return Promise.resolve({ id: where.id, status: data.status });
      }),
    },
    contentReport: {
      findMany: vi.fn().mockImplementation(() =>
        Promise.resolve([
          {
            id: reportId,
            reporterId,
            postId: approvedPostId,
            commentId: null,
            reasonCode: 'PROMO_GAMBLING',
            noteCiphertext: encryptedNote,
            status: reportStatus,
            createdAt: now,
            updatedAt: now,
            post: {
              id: approvedPostId,
              authorId,
              body: 'Kiriman yang dilaporkan pengguna.',
              status: postStatuses[approvedPostId],
              author: { username: 'penulis_satu' },
            },
            comment: null,
          },
        ]),
      ),
      findUnique: vi.fn().mockImplementation(({ where }: { where: { id: string } }) => {
        if (where.id !== reportId) return Promise.resolve(null);
        return Promise.resolve({
          id: reportId,
          postId: approvedPostId,
          commentId: null,
          reasonCode: 'PROMO_GAMBLING',
          status: reportStatus,
          createdAt: now,
          updatedAt: now,
        });
      }),
      update: vi.fn().mockImplementation(({ data }: { data: { status: 'OPEN' | 'RESOLVED' | 'DISMISSED' } }) => {
        reportStatus = data.status;
        return Promise.resolve({ id: reportId, status: reportStatus, updatedAt: now });
      }),
      updateMany: vi.fn().mockImplementation(({ data }: { data: { status: 'OPEN' | 'RESOLVED' | 'DISMISSED' } }) => {
        const changed = reportStatus === 'OPEN' ? 1 : 0;
        if (changed > 0) reportStatus = data.status;
        return Promise.resolve({ count: changed });
      }),
    },
    moderationAction: {
      create: vi.fn().mockImplementation(({ data }: { data: Record<string, unknown> }) =>
        Promise.resolve({ ...data, createdAt: now }),
      ),
      findUnique: vi.fn().mockImplementation(({ where }: { where: { id: string } }) =>
        Promise.resolve({
          id: where.id,
          moderatorId: adminId,
          reportId: null,
          targetType: 'POST',
          targetId: pendingPostId,
          decision: 'APPROVE',
          reasonCode: 'APPROVED_SAFE',
          note: null,
          createdAt: now,
        }),
      ),
    },
    profile: {
      findUnique: vi.fn().mockImplementation(({ where }: { where: { id: string } }) => {
        if (where.id === adminId) {
          return Promise.resolve({
            id: adminId,
            username: 'admin_satu',
            status: 'ACTIVE',
            roles: [{ role: { code: 'ADMIN' } }, { role: { code: 'USER' } }],
          });
        }
        if (where.id === authorId) {
          return Promise.resolve({
            id: authorId,
            username: 'penulis_satu',
            status: 'ACTIVE',
            roles: [{ role: { code: 'USER' } }],
          });
        }
        return Promise.resolve(null);
      }),
    },
    sanction: {
      findMany: vi.fn().mockImplementation(() =>
        Promise.resolve([
          {
            id: sanctionId,
            userId: authorId,
            issuedBy: adminId,
            revokedBy: sanctionRevokedAt ? adminId : null,
            action: 'SUSPEND',
            reasonCode: 'PROMO_GAMBLING',
            startsAt: now,
            endsAt: new Date('2026-12-05T06:00:00.000Z'),
            revokedAt: sanctionRevokedAt,
            createdAt: now,
            user: { username: 'penulis_satu' },
          },
        ]),
      ),
      findUnique: vi.fn().mockImplementation(({ where }: { where: { id: string } }) => {
        if (where.id !== sanctionId) return Promise.resolve(null);
        return Promise.resolve({
          id: sanctionId,
          userId: authorId,
          issuedBy: adminId,
          revokedBy: sanctionRevokedAt ? adminId : null,
          action: 'SUSPEND',
          reasonCode: 'PROMO_GAMBLING',
          startsAt: now,
          endsAt: new Date('2026-12-05T06:00:00.000Z'),
          revokedAt: sanctionRevokedAt,
          createdAt: now,
          user: { username: 'penulis_satu' },
        });
      }),
      create: vi.fn().mockImplementation(({ data }: { data: Record<string, unknown> }) =>
        Promise.resolve({
          ...data,
          startsAt: now,
          createdAt: now,
          revokedAt: null,
          revokedBy: null,
          user: { username: 'penulis_satu' },
        }),
      ),
      update: vi.fn().mockImplementation(({ data }: { data: { revokedAt: Date; revokedBy: string } }) => {
        sanctionRevokedAt = data.revokedAt;
        return Promise.resolve({
          id: sanctionId,
          userId: authorId,
          issuedBy: adminId,
          revokedBy: data.revokedBy,
          action: 'SUSPEND',
          reasonCode: 'PROMO_GAMBLING',
          startsAt: now,
          endsAt: new Date('2026-12-05T06:00:00.000Z'),
          revokedAt: sanctionRevokedAt,
          createdAt: now,
          user: { username: 'penulis_satu' },
        });
      }),
    },
    featureFlag: {
      findUnique: vi.fn().mockImplementation(() =>
        Promise.resolve({
          id: flagId,
          key: 'community_write_enabled',
          environment: 'default',
          enabled: writeEnabled,
          updatedAt: now,
        }),
      ),
      update: vi.fn().mockImplementation(({ data }: { data: { enabled: boolean } }) => {
        writeEnabled = data.enabled;
        return Promise.resolve({
          id: flagId,
          key: 'community_write_enabled',
          environment: 'default',
          enabled: writeEnabled,
          updatedAt: now,
        });
      }),
    },
    auditLog: {
      create: vi.fn().mockImplementation(({ data }: { data: Omit<typeof auditEntries[number], 'id'> & { id?: string } }) => {
        const entry = {
          id: data.id ?? '60000000-6000-4000-8000-000000000001',
          actorId: data.actorId ?? null,
          action: data.action,
          entityType: data.entityType,
          entityId: data.entityId ?? null,
          requestId: data.requestId,
          metadata: data.metadata,
          occurredAt: data.occurredAt,
        };
        auditEntries.unshift(entry);
        return Promise.resolve(entry);
      }),
      findMany: vi.fn().mockImplementation(() => Promise.resolve(auditEntries)),
      findFirst: vi.fn().mockImplementation(({ where }: { where: { entityId?: string; action?: string } }) => {
        const match = auditEntries.find(
          (entry) =>
            (!where.entityId || entry.entityId === where.entityId) &&
            (!where.action || entry.action === where.action),
        );
        return Promise.resolve(match ?? null);
      }),
    },
  };

  beforeAll(async () => {
    vi.stubEnv('APP_ENCRYPTION_KEY', Buffer.alloc(32, 9).toString('base64'));
    vi.stubEnv('KEY_VERSION', '1');
    encryptedNote = encryptReportNote(
      'Catatan pelapor rahasia tanpa buka identitas',
      reporterId,
      reportId,
    );

    const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(AuthService)
      .useValue({
        authenticate: vi.fn().mockImplementation(() => {
          const actor = profileMap()[activeActor];
          return Promise.resolve({
            authUserId: actor.authUserId,
            profile: {
              id: actor.profileId,
              status: 'ACTIVE',
              timezone: 'Asia/Jakarta',
              adultConfirmed: true,
              roles: actor.roles,
            },
          });
        }),
        assertEmailVerified: vi.fn(),
        assertRequiredConsents: vi.fn(),
      })
      .overrideProvider(PrismaService)
      .useValue({
        getClient: () => ({
          ...mockTx,
          $transaction: vi.fn((fn: (tx: typeof mockTx) => Promise<unknown>) => fn(mockTx)),
        }),
      })
      .compile();

    app = moduleRef.createNestApplication();
    configureApp(app);
    await app.init();
  });

  beforeEach(() => {
    activeActor = 'ADMIN';
    writeEnabled = false;
    postStatuses = {
      [pendingPostId]: 'PENDING',
      [approvedPostId]: 'APPROVED',
      [ownPostId]: 'PENDING',
    };
    commentStatuses = { [pendingCommentId]: 'PENDING' };
    reportStatus = 'OPEN';
    sanctionRevokedAt = null;
    auditEntries = [];
    storedIdem = new Map();
    vi.clearAllMocks();
  });

  afterAll(async () => {
    vi.unstubAllEnvs();
    await app.close();
  });

  it('allows ADMIN and denies USER and retired MODERATOR access to moderation (T02)', async () => {
    activeActor = 'USER';
    await request(app.getHttpServer())
      .get('/api/v1/moderation/queue?scope=POST')
      .set('Authorization', 'Bearer token')
      .expect(403);

    await request(app.getHttpServer())
      .put('/api/v1/moderation/feature-flags/community-write')
      .set('Authorization', 'Bearer token')
      .set('Idempotency-Key', '70000000-7000-4000-8000-000000000001')
      .send({ enabled: true, reasonCode: 'MODERATOR_ON_DUTY' })
      .expect(403);

    activeActor = 'MODERATOR';
    await request(app.getHttpServer())
      .get('/api/v1/moderation/queue?scope=POST')
      .set('Authorization', 'Bearer token')
      .expect(403);

    activeActor = 'ADMIN';
    await request(app.getHttpServer())
      .get('/api/v1/moderation/queue?scope=POST')
      .set('Authorization', 'Bearer token')
      .expect(200);

    activeActor = 'MODERATOR';
    await request(app.getHttpServer())
      .get('/api/v1/recovery/summary')
      .set('Authorization', 'Bearer token')
      .expect(403);

    await request(app.getHttpServer())
      .get('/api/v1/dashboard')
      .set('Authorization', 'Bearer token')
      .expect(403);
  });

  it('lists pending posts, comments, and reports without ever exposing reporter identity', async () => {
    const postRes = await request(app.getHttpServer())
      .get('/api/v1/moderation/queue?scope=POST')
      .set('Authorization', 'Bearer token')
      .expect(200);
    expect(postRes.body.data).toHaveLength(1);
    expect(postRes.body.data[0].id).toBe(pendingPostId);
    expect(postRes.body.data[0].status).toBe('PENDING');

    const commentRes = await request(app.getHttpServer())
      .get('/api/v1/moderation/queue?scope=COMMENT')
      .set('Authorization', 'Bearer token')
      .expect(200);
    expect(commentRes.body.data[0].id).toBe(pendingCommentId);
    expect(commentRes.body.data[0].targetType).toBe('POST');
    expect(commentRes.body.data[0].targetBody).toBe('Kiriman induk yang sudah disetujui.');
    expect(commentRes.body.data[0].targetAuthorUsername).toBe('penulis_induk');
    expect(commentRes.body.data[0].parentBody).toBe('Komentar induk yang dibalas.');
    expect(commentRes.body.data[0].parentAuthorUsername).toBe('komentator_induk');

    const reportRes = await request(app.getHttpServer())
      .get('/api/v1/moderation/queue?scope=REPORT')
      .set('Authorization', 'Bearer token')
      .expect(200);
    const reportItem = reportRes.body.data[0];
    expect(reportItem.id).toBe(reportId);
    expect(reportItem.reporterNote).toBe('Catatan pelapor rahasia tanpa buka identitas');
    expect(reportItem.reporterId).toBeUndefined();
    expect(reportItem.reporterUsername).toBeUndefined();
    expect(JSON.stringify(reportRes.body)).not.toContain(reporterId);
  });

  it('handles APPROVE, HOLD, REMOVE, report resolution, conflict 409, idempotency, and blocks self-moderation', async () => {
    // Self-moderation rejected
    await request(app.getHttpServer())
      .post(`/api/v1/moderation/cases/${ownPostId}/decision`)
      .set('Authorization', 'Bearer token')
      .set('Idempotency-Key', '70000000-7000-4000-8000-000000000002')
      .send({ targetType: 'POST', decision: 'APPROVE', reasonCode: 'APPROVED_SAFE' })
      .expect(403);

    // HOLD keeps status PENDING
    const holdRes = await request(app.getHttpServer())
      .post(`/api/v1/moderation/cases/${pendingPostId}/decision`)
      .set('Authorization', 'Bearer token')
      .set('Idempotency-Key', '70000000-7000-4000-8000-000000000003')
      .send({ targetType: 'POST', decision: 'HOLD', reasonCode: 'NEEDS_MORE_CONTEXT' })
      .expect(201);
    expect(holdRes.body.data.newStatus).toBe('PENDING');
    expect(postStatuses[pendingPostId]).toBe('PENDING');

    // APPROVE moves PENDING -> APPROVED
    const approveKey = '70000000-7000-4000-8000-000000000004';
    const approveRes = await request(app.getHttpServer())
      .post(`/api/v1/moderation/cases/${pendingPostId}/decision`)
      .set('Authorization', 'Bearer token')
      .set('Idempotency-Key', approveKey)
      .send({ targetType: 'POST', decision: 'APPROVE', reasonCode: 'APPROVED_SAFE' })
      .expect(201);
    expect(approveRes.body.data.newStatus).toBe('APPROVED');
    expect(postStatuses[pendingPostId]).toBe('APPROVED');

    // Audit metadata must not contain post body or reporter note
    expect(auditEntries.length).toBeGreaterThanOrEqual(2);
    expect(JSON.stringify(auditEntries)).not.toContain('Cerita pemulihan');
    expect(JSON.stringify(auditEntries)).not.toContain('Catatan pelapor');

    // Same key + same payload replays safely with accurate previousStatus/newStatus
    const replayRes = await request(app.getHttpServer())
      .post(`/api/v1/moderation/cases/${pendingPostId}/decision`)
      .set('Authorization', 'Bearer token')
      .set('Idempotency-Key', approveKey)
      .send({ targetType: 'POST', decision: 'APPROVE', reasonCode: 'APPROVED_SAFE' })
      .expect(201);
    expect(replayRes.body.data.previousStatus).toBe('PENDING');
    expect(replayRes.body.data.newStatus).toBe('APPROVED');

    // New key trying to APPROVE already-APPROVED post conflicts with 409
    await request(app.getHttpServer())
      .post(`/api/v1/moderation/cases/${pendingPostId}/decision`)
      .set('Authorization', 'Bearer token')
      .set('Idempotency-Key', '70000000-7000-4000-8000-000000000005')
      .send({ targetType: 'POST', decision: 'APPROVE', reasonCode: 'APPROVED_SAFE' })
      .expect(409);

    // REMOVE on APPROVED post also resolves open reports on it
    const removeRes = await request(app.getHttpServer())
      .post(`/api/v1/moderation/cases/${approvedPostId}/decision`)
      .set('Authorization', 'Bearer token')
      .set('Idempotency-Key', '70000000-7000-4000-8000-000000000006')
      .send({
        targetType: 'POST',
        decision: 'REMOVE',
        reasonCode: 'PROMO_GAMBLING',
        reportId,
      })
      .expect(201);
    expect(removeRes.body.data.newStatus).toBe('REMOVED');
    expect(reportStatus).toBe('RESOLVED');
  });

  it('dismisses an open report, blocks self-report dismissal with 403, and rejects duplicate dismiss with 409', async () => {
    // Moderator cannot dismiss a report against their own post
    await request(app.getHttpServer())
      .post(`/api/v1/moderation/reports/${selfReportId}/dismiss`)
      .set('Authorization', 'Bearer token')
      .set('Idempotency-Key', '70000000-7000-4000-8000-000000000099')
      .send({ reasonCode: 'NO_VIOLATION' })
      .expect(403);

    const res = await request(app.getHttpServer())
      .post(`/api/v1/moderation/reports/${reportId}/dismiss`)
      .set('Authorization', 'Bearer token')
      .set('Idempotency-Key', '70000000-7000-4000-8000-000000000007')
      .send({ reasonCode: 'NO_VIOLATION' })
      .expect(201);
    expect(res.body.data.status).toBe('DISMISSED');

    await request(app.getHttpServer())
      .post(`/api/v1/moderation/reports/${reportId}/dismiss`)
      .set('Authorization', 'Bearer token')
      .set('Idempotency-Key', '70000000-7000-4000-8000-000000000008')
      .send({ reasonCode: 'NO_VIOLATION' })
      .expect(409);
  });

  it('issues WARN/SUSPEND sanctions, blocks self-sanction and retired moderator access, and supports revoke', async () => {
    // Self-sanction rejected
    await request(app.getHttpServer())
      .post('/api/v1/moderation/sanctions')
      .set('Authorization', 'Bearer token')
      .set('Idempotency-Key', '70000000-7000-4000-8000-000000000009')
      .send({ userId: adminId, action: 'WARN', reasonCode: 'SPAM' })
      .expect(422);

    activeActor = 'MODERATOR';
    await request(app.getHttpServer())
      .post('/api/v1/moderation/sanctions')
      .set('Authorization', 'Bearer token')
      .set('Idempotency-Key', '70000000-7000-4000-8000-000000000010')
      .send({ userId: adminId, action: 'SUSPEND', reasonCode: 'SPAM', durationHours: 24 })
      .expect(403);

    activeActor = 'ADMIN';

    // SUSPEND without durationHours rejected 422
    await request(app.getHttpServer())
      .post('/api/v1/moderation/sanctions')
      .set('Authorization', 'Bearer token')
      .set('Idempotency-Key', '70000000-7000-4000-8000-000000000011')
      .send({ userId: authorId, action: 'SUSPEND', reasonCode: 'PROMO_GAMBLING' })
      .expect(422);

    // Valid SUSPEND succeeds
    const suspendRes = await request(app.getHttpServer())
      .post('/api/v1/moderation/sanctions')
      .set('Authorization', 'Bearer token')
      .set('Idempotency-Key', '70000000-7000-4000-8000-000000000012')
      .send({
        userId: authorId,
        action: 'SUSPEND',
        reasonCode: 'PROMO_GAMBLING',
        durationHours: 48,
      })
      .expect(201);
    expect(suspendRes.body.data.action).toBe('SUSPEND');
    expect(suspendRes.body.data.endsAt).toBeTruthy();

    // Revoke succeeds once, second attempt conflicts 409
    const revokeRes = await request(app.getHttpServer())
      .post(`/api/v1/moderation/sanctions/${sanctionId}/revoke`)
      .set('Authorization', 'Bearer token')
      .set('Idempotency-Key', '70000000-7000-4000-8000-000000000013')
      .send({ reasonCode: 'APPEAL_ACCEPTED' })
      .expect(201);
    expect(revokeRes.body.data.revokedAt).toBeTruthy();

    await request(app.getHttpServer())
      .post(`/api/v1/moderation/sanctions/${sanctionId}/revoke`)
      .set('Authorization', 'Bearer token')
      .set('Idempotency-Key', '70000000-7000-4000-8000-000000000014')
      .send({ reasonCode: 'APPEAL_ACCEPTED' })
      .expect(409);
  });

  it('reads and toggles community_write_enabled kill switch with audit trail and lists moderation audit logs', async () => {
    const before = await request(app.getHttpServer())
      .get('/api/v1/moderation/feature-flags/community-write')
      .set('Authorization', 'Bearer token')
      .expect(200);
    expect(before.body.data.enabled).toBe(false);

    const toggled = await request(app.getHttpServer())
      .put('/api/v1/moderation/feature-flags/community-write')
      .set('Authorization', 'Bearer token')
      .set('Idempotency-Key', '70000000-7000-4000-8000-000000000015')
      .send({ enabled: true, reasonCode: 'MODERATOR_ON_DUTY' })
      .expect(200);
    expect(toggled.body.data.enabled).toBe(true);
    expect(writeEnabled).toBe(true);

    const logs = await request(app.getHttpServer())
      .get('/api/v1/moderation/audit-logs')
      .set('Authorization', 'Bearer token')
      .expect(200);
    expect(logs.body.data).toHaveLength(1);
    expect(logs.body.data[0].action).toBe('COMMUNITY_WRITE_FLAG_UPDATED');
    expect(logs.body.data[0].metadata).toEqual({
      oldEnabled: false,
      newEnabled: true,
      reasonCode: 'MODERATOR_ON_DUTY',
    });
  });
});
