import { type INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { vi } from 'vitest';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/app.setup.js';
import { AuthService } from '../src/modules/auth/auth.service.js';
import { PrismaService } from '../src/modules/database/prisma.service.js';

const userId = '11111111-1111-4111-8111-111111111111';
const otherUserId = '22222222-2222-4222-8222-222222222222';
const postId = '33333333-3333-4333-8333-333333333333';
const commentId = '44444444-4444-4444-8444-444444444444';
const replyId = '55555555-5555-4555-8555-555555555555';
const idemKey = '66666666-6666-4666-8666-666666666666';
const now = new Date('2026-12-03T05:00:00.000Z');

describe('Ruang Cerita HTTP boundaries (WBS 3.1 / F02)', () => {
  let app: INestApplication<App>;
  let writeEnabled = true;
  let activeSuspend = false;
  let recentPostCount = 0;

  const approvedPostRow = {
    id: postId,
    authorId: otherUserId,
    category: 'JOURNEY',
    body: 'Hari ke-7 fokus pemulihan dan rutinitas sehat.',
    status: 'APPROVED',
    revision: 1,
    editedAt: null,
    createdAt: now,
    updatedAt: now,
    author: { username: 'rekan_pulih' },
    _count: { reactions: 2 },
    reactions: [{ userId }],
    bookmarks: [],
  };

  const pendingCreatedPost = {
    ...approvedPostRow,
    id: '77777777-7777-4777-8777-777777777777',
    authorId: userId,
    body: 'Cerita baru menunggu moderasi.',
    status: 'PENDING',
    author: { username: 'samaran' },
    _count: { reactions: 0 },
    reactions: [],
    bookmarks: [],
  };

  const mockTx = {
    $queryRaw: vi.fn().mockImplementation((strings: TemplateStringsArray) => {
      const sql = strings.join(' ');
      if (sql.includes('FROM pulih_private.profiles')) {
        return Promise.resolve([{ id: userId, username: 'samaran' }]);
      }
      if (sql.includes('AS permitted')) {
        return Promise.resolve([{ permitted: true }]);
      }
      return Promise.resolve([]);
    }),
    featureFlag: {
      findUnique: vi.fn().mockImplementation(() =>
        Promise.resolve({ enabled: writeEnabled }),
      ),
    },
    sanction: {
      findFirst: vi.fn().mockImplementation(() =>
        Promise.resolve(
          activeSuspend
            ? {
                id: '88888888-8888-4888-8888-888888888888',
                endsAt: new Date('2026-12-10T00:00:00.000Z'),
              }
            : null,
        ),
      ),
    },
    userBlock: {
      findMany: vi.fn().mockResolvedValue([]),
      findFirst: vi.fn().mockResolvedValue(null),
      upsert: vi.fn().mockResolvedValue({ blockerId: userId, blockedId: otherUserId }),
      deleteMany: vi.fn().mockResolvedValue({ count: 1 }),
    },
    profile: {
      findUnique: vi.fn().mockResolvedValue({ id: otherUserId, status: 'ACTIVE' }),
    },
    idempotencyKey: {
      deleteMany: vi.fn().mockResolvedValue({ count: 0 }),
      findUnique: vi.fn().mockResolvedValue(null),
      create: vi.fn().mockResolvedValue({}),
    },
    post: {
      count: vi.fn().mockImplementation(() => Promise.resolve(recentPostCount)),
      findMany: vi.fn().mockResolvedValue([approvedPostRow]),
      findUnique: vi.fn().mockResolvedValue(approvedPostRow),
      create: vi.fn().mockResolvedValue(pendingCreatedPost),
      update: vi.fn().mockResolvedValue({
        ...pendingCreatedPost,
        revision: 2,
        status: 'PENDING',
        editedAt: now,
      }),
    },
    comment: {
      count: vi.fn().mockResolvedValue(0),
      groupBy: vi.fn().mockResolvedValue([{ postId, _count: { _all: 1 } }]),
      findMany: vi.fn().mockResolvedValue([]),
      findUnique: vi.fn().mockImplementation(({ where }: { where: { id: string } }) => {
        if (where.id === replyId) {
          return Promise.resolve({
            id: replyId,
            postId,
            authorId: otherUserId,
            parentId: commentId,
            status: 'APPROVED',
          });
        }
        return Promise.resolve({
          id: commentId,
          postId,
          authorId: otherUserId,
          parentId: null,
          status: 'APPROVED',
        });
      }),
      create: vi.fn().mockResolvedValue({
        id: '99999999-9999-4999-8999-999999999999',
        postId,
        authorId: userId,
        parentId: null,
        body: 'Komentar suportif.',
        status: 'PENDING',
        editedAt: null,
        createdAt: now,
        updatedAt: now,
        author: { username: 'samaran' },
      }),
    },
    reaction: {
      upsert: vi.fn().mockResolvedValue({}),
      deleteMany: vi.fn().mockResolvedValue({ count: 1 }),
      count: vi.fn().mockResolvedValue(3),
    },
    bookmark: {
      upsert: vi.fn().mockResolvedValue({}),
      deleteMany: vi.fn().mockResolvedValue({ count: 1 }),
    },
    contentReport: {
      findFirst: vi.fn().mockResolvedValue(null),
      create: vi.fn().mockResolvedValue({
        id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
        status: 'OPEN',
        reasonCode: 'SPAM',
        createdAt: now,
      }),
    },
    auditLog: {
      create: vi.fn().mockResolvedValue({}),
    },
  };

  beforeAll(async () => {
    vi.stubEnv('APP_ENCRYPTION_KEY', Buffer.alloc(32, 9).toString('base64'));
    vi.stubEnv('KEY_VERSION', '1');

    const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(AuthService)
      .useValue({
        authenticate: vi.fn((token: string) =>
          Promise.resolve({
            authUserId: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
            profile: {
              id: userId,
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
          ...mockTx,
          $transaction: vi.fn((fn: (tx: typeof mockTx) => unknown) => fn(mockTx)),
        }),
      })
      .compile();

    app = moduleRef.createNestApplication();
    configureApp(app);
    await app.init();
  });

  beforeEach(() => {
    writeEnabled = true;
    activeSuspend = false;
    recentPostCount = 0;
  });

  afterAll(async () => {
    vi.unstubAllEnvs();
    await app.close();
  });

  it('requires USER authentication and disables caching on community endpoints', async () => {
    const server = app.getHttpServer();
    await request(server).get('/api/v1/community/posts').expect(401);
    await request(server)
      .get('/api/v1/community/posts')
      .set('Authorization', 'Bearer admin-only')
      .expect(403);

    const status = await request(server)
      .get('/api/v1/community/status')
      .set('Authorization', 'Bearer member')
      .expect(200);
    expect(status.headers['cache-control']).toContain('no-store');
    expect(status.body).toEqual({
      data: { writeEnabled: true, suspendedUntil: null },
    });

    const feed = await request(server)
      .get('/api/v1/community/posts')
      .set('Authorization', 'Bearer member')
      .expect(200);
    expect(feed.headers['cache-control']).toContain('no-store');
    expect(feed.body.data).toHaveLength(1);
    expect(feed.body.data[0]).toMatchObject({
      id: postId,
      authorUsername: 'rekan_pulih',
      status: 'APPROVED',
      supportCount: 2,
      commentCount: 1,
      supportedByMe: true,
    });
    expect(feed.body.data[0]).not.toHaveProperty('authorKaryaLevel');
  });

  it('publishes only the tier for an author who chooses to show it', async () => {
    mockTx.post.findMany.mockResolvedValueOnce([{
      ...approvedPostRow,
      author: { username: 'rekan_pulih', showKaryaLevel: true, _count: { dailyCheckins: 55 } },
    }]);
    const feed = await request(app.getHttpServer()).get('/api/v1/community/posts')
      .set('Authorization', 'Bearer member').expect(200);
    expect(feed.body.data[0]).toMatchObject({ authorKaryaLevel: 2 });
    expect(feed.body.data[0]).not.toHaveProperty('author');
    expect(feed.body.data[0]).not.toHaveProperty('checkinDays');
    expect(feed.body.data[0]).not.toHaveProperty('maximumRewardIdr');
  });

  it('enforces kill switch (503), suspend sanction (403), rate limit (429), and content filter (422) on post creation', async () => {
    const server = app.getHttpServer();
    const validBody = { category: 'JOURNEY', body: 'Hari ini tetap tenang dan fokus.' };

    await request(server)
      .post('/api/v1/community/posts')
      .set('Authorization', 'Bearer member')
      .send(validBody)
      .expect(400);

    writeEnabled = false;
    const disabled = await request(server)
      .post('/api/v1/community/posts')
      .set('Authorization', 'Bearer member')
      .set('Idempotency-Key', idemKey)
      .send(validBody)
      .expect(503);
    expect(disabled.body.error.code).toBe('COMMUNITY_WRITE_DISABLED');

    writeEnabled = true;
    activeSuspend = true;
    await request(server)
      .post('/api/v1/community/posts')
      .set('Authorization', 'Bearer member')
      .set('Idempotency-Key', idemKey)
      .send(validBody)
      .expect(403);

    activeSuspend = false;
    recentPostCount = 5;
    await request(server)
      .post('/api/v1/community/posts')
      .set('Authorization', 'Bearer member')
      .set('Idempotency-Key', idemKey)
      .send(validBody)
      .expect(429);

    recentPostCount = 0;
    await request(server)
      .post('/api/v1/community/posts')
      .set('Authorization', 'Bearer member')
      .set('Idempotency-Key', idemKey)
      .send({ category: 'JOURNEY', body: 'Hubungi WA 081234567890 sekarang' })
      .expect(422);

    const created = await request(server)
      .post('/api/v1/community/posts')
      .set('Authorization', 'Bearer member')
      .set('Idempotency-Key', idemKey)
      .send(validBody)
      .expect(200);
    expect(created.body.data.status).toBe('PENDING');
  });

  it('enforces single-level reply limit, self-block rejection, and safe report submission', async () => {
    const server = app.getHttpServer();

    await request(server)
      .post(`/api/v1/community/posts/${postId}/comments`)
      .set('Authorization', 'Bearer member')
      .set('Idempotency-Key', idemKey)
      .send({ body: 'Balasan level dua', parentId: replyId })
      .expect(422);

    const comment = await request(server)
      .post(`/api/v1/community/posts/${postId}/comments`)
      .set('Authorization', 'Bearer member')
      .set('Idempotency-Key', idemKey)
      .send({ body: 'Semangat terus ya!' })
      .expect(200);
    expect(comment.body.data.status).toBe('PENDING');

    await request(server)
      .put(`/api/v1/community/blocks/${userId}`)
      .set('Authorization', 'Bearer member')
      .expect(422);

    await request(server)
      .put(`/api/v1/community/blocks/${otherUserId}`)
      .set('Authorization', 'Bearer member')
      .expect(200);

    const report = await request(server)
      .post('/api/v1/community/reports')
      .set('Authorization', 'Bearer member')
      .set('Idempotency-Key', idemKey)
      .send({
        targetType: 'POST',
        targetId: postId,
        reasonCode: 'SPAM',
        note: 'Catatan privat sintetis',
      })
      .expect(200);
    expect(report.body.data).toMatchObject({ status: 'OPEN', reasonCode: 'SPAM' });
    expect(JSON.stringify(report.body)).not.toContain('Catatan privat sintetis');
  });
});
