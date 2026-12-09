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

const USER_A_ID = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const AUTH_A_ID = '11111111-1111-4111-8111-111111111111';
const CIRCLE_PEMULIHAN_ID = 'a7f07001-0000-4000-8000-000000000001';
const CIRCLE_KEUANGAN_ID = 'a7f07001-0000-4000-8000-000000000003';
const UNKNOWN_CIRCLE_ID = 'ffffffff-ffff-4fff-8fff-ffffffffffff';

function makeInMemoryCirclesPrisma() {
  const circles = new Map([
    [
      CIRCLE_PEMULIHAN_ID,
      {
        id: CIRCLE_PEMULIHAN_ID,
        slug: 'pemulihan',
        title: 'Lingkar Pemulihan Harian',
        description: 'Ruang berbagi langkah kecil.',
        rules: 'Gunakan nama samaran.',
        active: true,
      },
    ],
    [
      CIRCLE_KEUANGAN_ID,
      {
        id: CIRCLE_KEUANGAN_ID,
        slug: 'keuangan',
        title: 'Lingkar Tata Ulang Keuangan',
        description: 'Berbagi disiplin anggaran.',
        rules: 'Dilarang menawarkan pinjaman.',
        active: true,
      },
    ],
  ]);

  const members = new Set<string>();
  const posts: Array<{
    id: string;
    authorId: string;
    circleId: string | null;
    category: 'JOURNEY' | 'SUPPORT' | 'MILESTONE' | 'PRODUCTIVITY';
    body: string;
    status: 'PENDING' | 'APPROVED' | 'REJECTED' | 'REMOVED';
    revision: number;
    editedAt: Date | null;
    createdAt: Date;
    updatedAt: Date;
  }> = [];
  const idempotency = new Map<string, Record<string, unknown>>();
  let writeEnabled = true;

  const hydratePost = (post: (typeof posts)[number]) => ({
    ...post,
    author: { username: 'usera' },
    circle: post.circleId ? circles.get(post.circleId) ?? null : null,
    _count: { reactions: 0 },
    reactions: [],
    bookmarks: [],
  });

  const client = {
    $queryRaw: vi.fn(async () => [{ id: USER_A_ID, permitted: true }]),
    consent: {
      findMany: vi
        .fn()
        .mockResolvedValue([{ purpose: 'terms' }, { purpose: 'privacy' }]),
    },
    featureFlag: {
      findUnique: vi.fn(async () => ({ enabled: writeEnabled })),
    },
    sanction: {
      findFirst: vi.fn(async () => null),
    },
    userBlock: {
      findMany: vi.fn(async () => []),
    },
    circle: {
      findMany: vi.fn(async () =>
        [...circles.values()]
          .filter((c) => c.active)
          .sort((a, b) => a.slug.localeCompare(b.slug))
          .map((c) => ({
            ...c,
            _count: {
              members: [...members].filter((m) => m.startsWith(`${c.id}:`)).length,
            },
            members: members.has(`${c.id}:${USER_A_ID}`)
              ? [{ userId: USER_A_ID }]
              : [],
          })),
      ),
      findUnique: vi.fn(async ({ where }: { where: { id: string } }) => {
        return circles.get(where.id) ?? null;
      }),
    },
    circleMember: {
      findUnique: vi.fn(
        async ({
          where,
        }: {
          where: { circleId_userId: { circleId: string; userId: string } };
        }) => {
          const key = `${where.circleId_userId.circleId}:${where.circleId_userId.userId}`;
          return members.has(key) ? { userId: where.circleId_userId.userId } : null;
        },
      ),
      upsert: vi.fn(
        async ({
          where,
        }: {
          where: { circleId_userId: { circleId: string; userId: string } };
        }) => {
          members.add(
            `${where.circleId_userId.circleId}:${where.circleId_userId.userId}`,
          );
          return where.circleId_userId;
        },
      ),
      deleteMany: vi.fn(
        async ({
          where,
        }: {
          where: { circleId: string; userId: string };
        }) => {
          const key = `${where.circleId}:${where.userId}`;
          const had = members.delete(key);
          return { count: had ? 1 : 0 };
        },
      ),
      count: vi.fn(async ({ where }: { where: { circleId: string } }) => {
        return [...members].filter((m) => m.startsWith(`${where.circleId}:`)).length;
      }),
    },
    post: {
      count: vi.fn(async () => 0),
      create: vi.fn(
        async ({
          data,
        }: {
          data: {
            id: string;
            authorId: string;
            circleId?: string | null;
            category: 'JOURNEY' | 'SUPPORT' | 'MILESTONE' | 'PRODUCTIVITY';
            body: string;
            status: 'PENDING';
            revision: number;
          };
        }) => {
          const now = new Date();
          const row = {
            id: data.id,
            authorId: data.authorId,
            circleId: data.circleId ?? null,
            category: data.category,
            body: data.body,
            status: data.status,
            revision: data.revision,
            editedAt: null,
            createdAt: now,
            updatedAt: now,
          };
          posts.push(row);
          return hydratePost(row);
        },
      ),
      findUnique: vi.fn(async ({ where }: { where: { id: string } }) => {
        const found = posts.find((p) => p.id === where.id);
        return found ? hydratePost(found) : null;
      }),
      findMany: vi.fn(
        async ({
          where,
        }: {
          where: { status?: string; circleId?: string | null };
        }) => {
          return posts
            .filter((p) => {
              if (where.status && p.status !== where.status) return false;
              if ('circleId' in where && p.circleId !== where.circleId) {
                return false;
              }
              return true;
            })
            .map(hydratePost);
        },
      ),
    },
    comment: {
      groupBy: vi.fn(async () => []),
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
      create: vi.fn(async ({ data }: { data: Record<string, unknown> }) => data),
    },
    $transaction: vi.fn(
      async <T>(fn: (tx: typeof client) => Promise<T>): Promise<T> => fn(client),
    ),
  };

  return {
    client,
    posts,
    setWriteEnabled(next: boolean) {
      writeEnabled = next;
    },
  };
}

describe('F07 Recovery Circles (D-037) e2e', () => {
  let app: INestApplication;
  let store: ReturnType<typeof makeInMemoryCirclesPrisma>;

  beforeAll(async () => {
    process.env.APP_ENCRYPTION_KEY = Buffer.alloc(32, 13).toString('base64');
    process.env.KEY_VERSION = '1';
    store = makeInMemoryCirclesPrisma();

    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(PrismaService)
      .useValue({ getClient: () => store.client })
      .overrideProvider(AuthService)
      .useValue({
        authenticate: async (token: string) => {
          if (token !== 'token-user-a') throw new UnauthorizedException();
          return {
            authUserId: AUTH_A_ID,
            profile: {
              id: USER_A_ID,
              username: 'usera',
              timezone: 'Asia/Jakarta',
              locale: 'id',
              status: 'ACTIVE',
              adultConfirmed: true,
              hideStreak: false,
              roles: ['USER'],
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

  it('requires authentication for circles and supports idempotent join/leave', async () => {
    await request(app.getHttpServer() as App)
      .get('/api/v1/community/circles')
      .expect(401);

    const initial = await request(app.getHttpServer() as App)
      .get('/api/v1/community/circles')
      .set('Authorization', 'Bearer token-user-a')
      .expect(200);
    expect(initial.body.data).toHaveLength(2);
    expect(initial.body.data[0].joined).toBe(false);

    // Join twice idempotently -> memberCount stays 1
    const firstJoin = await request(app.getHttpServer() as App)
      .post(`/api/v1/community/circles/${CIRCLE_PEMULIHAN_ID}/join`)
      .set('Authorization', 'Bearer token-user-a')
      .expect(200);
    expect(firstJoin.body.data).toMatchObject({
      id: CIRCLE_PEMULIHAN_ID,
      joined: true,
      memberCount: 1,
    });

    const secondJoin = await request(app.getHttpServer() as App)
      .post(`/api/v1/community/circles/${CIRCLE_PEMULIHAN_ID}/join`)
      .set('Authorization', 'Bearer token-user-a')
      .expect(200);
    expect(secondJoin.body.data.memberCount).toBe(1);

    // Unknown circle -> 404
    await request(app.getHttpServer() as App)
      .post(`/api/v1/community/circles/${UNKNOWN_CIRCLE_ID}/join`)
      .set('Authorization', 'Bearer token-user-a')
      .expect(404);

    // Leave idempotently -> memberCount returns to 0
    const left = await request(app.getHttpServer() as App)
      .delete(`/api/v1/community/circles/${CIRCLE_PEMULIHAN_ID}/join`)
      .set('Authorization', 'Bearer token-user-a')
      .expect(200);
    expect(left.body.data).toMatchObject({
      id: CIRCLE_PEMULIHAN_ID,
      joined: false,
      memberCount: 0,
    });
  });

  it('enforces membership, pre-moderation PENDING, anti-contact filter, kill switch, and feed isolation on circle posts', async () => {
    // Posting before joining -> 403
    await request(app.getHttpServer() as App)
      .post('/api/v1/community/posts')
      .set('Authorization', 'Bearer token-user-a')
      .set('Idempotency-Key', '11111111-1111-4111-8111-111111111111')
      .send({
        category: 'JOURNEY',
        circleId: CIRCLE_PEMULIHAN_ID,
        body: 'Belajar menahan dorongan hari ini.',
      })
      .expect(403);

    // Join circle
    await request(app.getHttpServer() as App)
      .post(`/api/v1/community/circles/${CIRCLE_PEMULIHAN_ID}/join`)
      .set('Authorization', 'Bearer token-user-a')
      .expect(200);

    // External WhatsApp link/contact blocked -> 422
    await request(app.getHttpServer() as App)
      .post('/api/v1/community/posts')
      .set('Authorization', 'Bearer token-user-a')
      .set('Idempotency-Key', '22222222-2222-4222-8222-222222222222')
      .send({
        category: 'JOURNEY',
        circleId: CIRCLE_PEMULIHAN_ID,
        body: 'Ayo gabung grup WA 081234567890 sekarang',
      })
      .expect(422);

    // Kill switch disabled -> 503
    store.setWriteEnabled(false);
    await request(app.getHttpServer() as App)
      .post('/api/v1/community/posts')
      .set('Authorization', 'Bearer token-user-a')
      .set('Idempotency-Key', '33333333-3333-4333-8333-333333333333')
      .send({
        category: 'JOURNEY',
        circleId: CIRCLE_PEMULIHAN_ID,
        body: 'Hari ini berhasil melewati pemicu sore.',
      })
      .expect(503);
    store.setWriteEnabled(true);

    // Valid post in circle -> 200 PENDING with circle metadata
    const created = await request(app.getHttpServer() as App)
      .post('/api/v1/community/posts')
      .set('Authorization', 'Bearer token-user-a')
      .set('Idempotency-Key', '44444444-4444-4444-8444-444444444444')
      .send({
        category: 'JOURNEY',
        circleId: CIRCLE_PEMULIHAN_ID,
        body: 'Hari ini berhasil melewati pemicu sore dengan Jeda.',
      })
      .expect(200);
    expect(created.body.data.status).toBe('PENDING');
    expect(created.body.data.circle).toEqual({
      id: CIRCLE_PEMULIHAN_ID,
      slug: 'pemulihan',
      title: 'Lingkar Pemulihan Harian',
    });

    // While PENDING, does not appear in circle feed
    const beforeApprove = await request(app.getHttpServer() as App)
      .get(`/api/v1/community/posts?circleId=${CIRCLE_PEMULIHAN_ID}`)
      .set('Authorization', 'Bearer token-user-a')
      .expect(200);
    expect(beforeApprove.body.data).toHaveLength(0);

    // Approve post -> appears in circle feed, NOT in general Ruang Cerita feed
    store.posts[0].status = 'APPROVED';
    const circleFeed = await request(app.getHttpServer() as App)
      .get(`/api/v1/community/posts?circleId=${CIRCLE_PEMULIHAN_ID}`)
      .set('Authorization', 'Bearer token-user-a')
      .expect(200);
    expect(circleFeed.body.data).toHaveLength(1);
    expect(circleFeed.body.data[0].circle.slug).toBe('pemulihan');

    const generalFeed = await request(app.getHttpServer() as App)
      .get('/api/v1/community/posts')
      .set('Authorization', 'Bearer token-user-a')
      .expect(200);
    expect(generalFeed.body.data).toHaveLength(0);
  });
});
