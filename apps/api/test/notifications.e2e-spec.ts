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

const WORKER_ID = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const PARTNER_ID = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
const ASSIGNMENT_ID = 'f1300001-0000-4000-8000-000000000055';

function makeInMemoryNotificationsPrisma() {
  const usernames = new Map([
    [WORKER_ID, 'pekerja_pulih'],
    [PARTNER_ID, 'mitra_aksara'],
  ]);

  const assignment = {
    id: ASSIGNMENT_ID,
    status: 'IN_PROGRESS' as const,
    workerId: WORKER_ID,
    job: {
      title: 'Ringkas Panduan Literasi Keuangan',
      partner: { ownerId: PARTNER_ID },
    },
  };

  const conversations = new Map<
    string,
    {
      id: string;
      kind: 'JOB';
      assignmentId: string;
      appointmentId: null;
      status: 'OPEN';
      createdAt: Date;
      updatedAt: Date;
    }
  >();

  const members = new Map<
    string,
    {
      conversationId: string;
      userId: string;
      joinedAt: Date;
      revokedAt: null;
      lastReadMessageId: string | null;
    }
  >();

  const messages: Array<{
    id: string;
    conversationId: string;
    senderId: string;
    clientMessageId: string;
    bodyCiphertext: string;
    createdAt: Date;
    removedAt: null;
  }> = [];

  const notifications: Array<{
    id: string;
    recipientId: string;
    type:
      | 'MESSAGE_RECEIVED'
      | 'CONSULTATION_REQUESTED'
      | 'CONSULTATION_CONFIRMED'
      | 'CONSULTATION_CANCELLED'
      | 'CONSULTATION_COMPLETED'
      | 'KARYA_SUBMISSION_REVIEWED'
      | 'KARYA_PAYMENT_CLAIMED'
      | 'KARYA_PAYMENT_CONFIRMED'
      | 'REPORT_STATUS_UPDATED';
    entityType: string;
    entityId: string | null;
    title: string;
    body: string;
    actionHref: string | null;
    readAt: Date | null;
    createdAt: Date;
  }> = [
    {
      id: '55555555-5555-4555-8555-555555555501',
      recipientId: PARTNER_ID,
      type: 'KARYA_PAYMENT_CONFIRMED',
      entityType: 'assignment',
      entityId: ASSIGNMENT_ID,
      title: 'Konfirmasi penerimaan tugas Karya',
      body: 'Peserta telah mengonfirmasi penerimaan pembayaran tugas Karya.',
      actionHref: '/partner',
      readAt: null,
      createdAt: new Date('2026-12-09T10:00:00.000Z'),
    },
  ];

  const hydrateConversation = (conv: ReturnType<typeof conversations.get>) => {
    if (!conv) return null;
    const convMembers = [...members.values()]
      .filter((m) => m.conversationId === conv.id && m.revokedAt === null)
      .map((m) => ({
        ...m,
        user: { id: m.userId, username: usernames.get(m.userId) ?? 'user' },
      }));
    return {
      ...conv,
      assignment,
      appointment: null,
      members: convMembers,
      messages: [],
    };
  };

  const client = {
    consent: {
      findMany: vi
        .fn()
        .mockResolvedValue([{ purpose: 'terms' }, { purpose: 'privacy' }]),
    },
    jobAssignment: {
      findUnique: vi.fn(async ({ where }: { where: { id: string } }) =>
        where.id === ASSIGNMENT_ID ? assignment : null,
      ),
    },
    conversation: {
      findUnique: vi.fn(
        async ({
          where,
        }: {
          where: { id?: string; assignmentId?: string };
        }) => {
          const found = where.id
            ? conversations.get(where.id)
            : [...conversations.values()].find(
                (c) => c.assignmentId === where.assignmentId,
              );
          return hydrateConversation(found);
        },
      ),
      create: vi.fn(
        async ({
          data,
        }: {
          data: {
            id: string;
            kind: 'JOB';
            assignmentId: string;
            status: 'OPEN';
            members: { create: Array<{ userId: string }> };
          };
        }) => {
          const now = new Date();
          const row = {
            id: data.id,
            kind: data.kind,
            assignmentId: data.assignmentId,
            appointmentId: null,
            status: data.status,
            createdAt: now,
            updatedAt: now,
          };
          conversations.set(row.id, row);
          for (const m of data.members.create) {
            members.set(`${row.id}:${m.userId}`, {
              conversationId: row.id,
              userId: m.userId,
              joinedAt: now,
              revokedAt: null,
              lastReadMessageId: null,
            });
          }
          return row;
        },
      ),
      update: vi.fn(async () => ({})),
    },
    conversationMember: {
      findUnique: vi.fn(
        async ({
          where,
        }: {
          where: {
            conversationId_userId: { conversationId: string; userId: string };
          };
        }) => {
          const { conversationId, userId } = where.conversationId_userId;
          return members.get(`${conversationId}:${userId}`) ?? null;
        },
      ),
      update: vi.fn(async () => ({})),
    },
    message: {
      findUnique: vi.fn(async () => null),
      count: vi.fn(async () => 0),
      create: vi.fn(
        async ({
          data,
        }: {
          data: {
            id: string;
            conversationId: string;
            senderId: string;
            clientMessageId: string;
            bodyCiphertext: string;
            createdAt: Date;
          };
        }) => {
          const row = { ...data, removedAt: null };
          messages.push(row);
          return {
            ...row,
            sender: { username: usernames.get(row.senderId) ?? 'user' },
          };
        },
      ),
    },
    notification: {
      create: vi.fn(
        async ({
          data,
        }: {
          data: (typeof notifications)[number];
        }) => {
          const created = { ...data, readAt: null };
          notifications.push(created);
          return created;
        },
      ),
      findMany: vi.fn(
        async ({
          where,
          take,
        }: {
          where: {
            recipientId: string;
            readAt?: null;
            OR?: Array<{ createdAt: { lt: Date } | Date; id?: { lt: string } }>;
          };
          take: number;
        }) =>
          notifications
            .filter((n) => {
              if (n.recipientId !== where.recipientId) return false;
              if (where.readAt === null && n.readAt !== null) return false;
              if (where.OR && where.OR.length > 0) {
                const ltDate = (where.OR[0]?.createdAt as { lt?: Date })?.lt;
                const ltId = where.OR[1]?.id?.lt;
                if (ltDate) {
                  const before = n.createdAt.getTime() < ltDate.getTime();
                  const tie =
                    n.createdAt.getTime() === ltDate.getTime() &&
                    Boolean(ltId && n.id < ltId);
                  if (!before && !tie) return false;
                }
              }
              return true;
            })
            .sort((a, b) => {
              const diff = b.createdAt.getTime() - a.createdAt.getTime();
              return diff !== 0 ? diff : b.id.localeCompare(a.id);
            })
            .slice(0, take),
      ),
      count: vi.fn(
        async ({
          where,
        }: {
          where: { recipientId: string; readAt: null };
        }) =>
          notifications.filter(
            (n) => n.recipientId === where.recipientId && n.readAt === null,
          ).length,
      ),
      findFirst: vi.fn(
        async ({
          where,
        }: {
          where: { id: string; recipientId: string };
        }) =>
          notifications.find(
            (n) => n.id === where.id && n.recipientId === where.recipientId,
          ) ?? null,
      ),
      update: vi.fn(
        async ({
          where,
          data,
        }: {
          where: { id: string };
          data: { readAt: Date };
        }) => {
          const row = notifications.find((n) => n.id === where.id);
          if (!row) throw new Error('missing notification');
          row.readAt = data.readAt;
          return row;
        },
      ),
      updateMany: vi.fn(
        async ({
          where,
          data,
        }: {
          where: { recipientId: string; readAt: null };
          data: { readAt: Date };
        }) => {
          let count = 0;
          for (const row of notifications) {
            if (row.recipientId === where.recipientId && row.readAt === null) {
              row.readAt = data.readAt;
              count += 1;
            }
          }
          return { count };
        },
      ),
    },
    auditLog: {
      create: vi.fn(async ({ data }: { data: Record<string, unknown> }) => data),
    },
    // WBS 5.4: sendMessage also writes one outbox row in the same transaction.
    messagingOutbox: {
      create: vi.fn(async ({ data }: { data: Record<string, unknown> }) => data),
    },
    $transaction: vi.fn(
      async <T>(fn: (tx: typeof client) => Promise<T>): Promise<T> =>
        fn(client),
    ),
  };

  return {
    getClient: () => client,
    notifications,
  };
}

describe('WBS 5.5 Notifications E2E', () => {
  let app: INestApplication;
  let store: ReturnType<typeof makeInMemoryNotificationsPrisma>;

  beforeAll(async () => {
    process.env.APP_ENCRYPTION_KEY = Buffer.alloc(32, 51).toString('base64');
    process.env.KEY_VERSION = '1';
    process.env.CONSENT_CURRENT_VERSIONS = JSON.stringify({
      terms: '2026-11-30-v1',
      privacy: '2026-12-07-v2',
    });

    store = makeInMemoryNotificationsPrisma();

    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(PrismaService)
      .useValue({ getClient: store.getClient })
      .overrideProvider(AuthService)
      .useValue({
        authenticate: vi.fn(async (token: string) => {
          if (token === 'worker') {
            return {
              authUserId: WORKER_ID,
              profile: {
                id: WORKER_ID,
                username: 'pekerja_pulih',
                timezone: 'Asia/Jakarta',
                locale: 'id',
                status: 'ACTIVE',
                adultConfirmed: true,
                hideStreak: false,
                roles: ['USER'],
              },
              hasRequiredConsents: true,
            };
          }
          if (token === 'partner') {
            return {
              authUserId: PARTNER_ID,
              profile: {
                id: PARTNER_ID,
                username: 'mitra_aksara',
                timezone: 'Asia/Jakarta',
                locale: 'id',
                status: 'ACTIVE',
                adultConfirmed: true,
                hideStreak: false,
                roles: ['USER', 'PARTNER'],
              },
              hasRequiredConsents: true,
            };
          }
          throw new UnauthorizedException();
        }),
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
    await app.close();
  });

  it('emits neutral notification on F13 message, enforces ownership on read, and supports read-all', async () => {
    const http = request(app.getHttpServer() as App);

    const opened = await http
      .post(`/api/v1/conversations/for-assignment/${ASSIGNMENT_ID}`)
      .set('Authorization', 'Bearer worker')
      .expect(200);
    const convId = opened.body.data.id as string;

    const secretText = 'Isi rahasia pesan yang tidak boleh bocor ke notifikasi.';
    await http
      .post(`/api/v1/conversations/${convId}/messages`)
      .set('Authorization', 'Bearer worker')
      .send({
        clientMessageId: '99999999-9999-4999-8999-999999999901',
        text: secretText,
      })
      .expect(201);

    const partnerList = await http
      .get('/api/v1/notifications?limit=1')
      .set('Authorization', 'Bearer partner')
      .expect(200);
    expect(partnerList.body.data).toHaveLength(1);
    expect(partnerList.body.data[0].type).toBe('MESSAGE_RECEIVED');
    expect(partnerList.body.data[0].body).not.toContain('rahasia');
    expect(partnerList.body.data[0].actionHref).toBe('/partner');
    expect(partnerList.body.meta.unreadCount).toBe(2);
    expect(partnerList.body.meta.hasMore).toBe(true);
    expect(partnerList.body.meta.nextCursor).toBeTruthy();

    const newestNotifId = partnerList.body.data[0].id as string;

    await http
      .post(`/api/v1/notifications/${newestNotifId}/read`)
      .set('Authorization', 'Bearer worker')
      .expect(404);

    const marked = await http
      .post(`/api/v1/notifications/${newestNotifId}/read`)
      .set('Authorization', 'Bearer partner')
      .expect(200);
    expect(marked.body.data.readAt).toBeTruthy();

    const markedReplay = await http
      .post(`/api/v1/notifications/${newestNotifId}/read`)
      .set('Authorization', 'Bearer partner')
      .expect(200);
    expect(markedReplay.body.data.readAt).toBe(marked.body.data.readAt);

    const unreadOnly = await http
      .get('/api/v1/notifications?unreadOnly=true')
      .set('Authorization', 'Bearer partner')
      .expect(200);
    expect(unreadOnly.body.data).toHaveLength(1);
    expect(unreadOnly.body.meta.unreadCount).toBe(1);

    const readAll = await http
      .post('/api/v1/notifications/read-all')
      .set('Authorization', 'Bearer partner')
      .expect(200);
    expect(readAll.body.data.markedCount).toBe(1);

    const afterAll = await http
      .get('/api/v1/notifications?unreadOnly=true')
      .set('Authorization', 'Bearer partner')
      .expect(200);
    expect(afterAll.body.data).toHaveLength(0);
    expect(afterAll.body.meta.unreadCount).toBe(0);

    await http
      .get('/api/v1/notifications?unreadOnly=bogus')
      .set('Authorization', 'Bearer partner')
      .expect(400);
  });
});
