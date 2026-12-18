import {
  ForbiddenException,
  UnauthorizedException,
  type INestApplication,
} from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/app.setup.js';
import type { JobAssignmentStatus } from '../src/generated/prisma/enums.js';
import { AuthService } from '../src/modules/auth/auth.service.js';
import { PrismaService } from '../src/modules/database/prisma.service.js';
import { StorageService } from '../src/modules/karya/storage.service.js';

const WORKER_ID = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const PARTNER_ID = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
const STRANGER_ID = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc';
const ASSIGNMENT_ID = 'f1300001-0000-4000-8000-000000000001';

function makeInMemoryMessagingPrisma() {
  const usernames = new Map([
    [WORKER_ID, 'pekerja_pulih'],
    [PARTNER_ID, 'mitra_aksara'],
    [STRANGER_ID, 'orang_asing'],
  ]);

  const assignment = {
    id: ASSIGNMENT_ID,
    status: 'IN_PROGRESS' as JobAssignmentStatus,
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
      kind: 'JOB' | 'CONSULTATION';
      assignmentId: string | null;
      appointmentId: string | null;
      status: 'OPEN' | 'READ_ONLY' | 'CLOSED';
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
      revokedAt: Date | null;
      lastReadMessageId: string | null;
    }
  >();

  type StoredMessage = {
    id: string;
    conversationId: string;
    senderId: string;
    clientMessageId: string;
    bodyCiphertext: string;
    createdAt: Date;
    removedAt: Date | null;
    editedAt?: Date;
    photoObjectKey?: string | null;
    photoMimeType?: string | null;
  };
  const messages: StoredMessage[] = [];
  const withSender = (row: StoredMessage) => ({
    ...row,
    sender: { username: usernames.get(row.senderId) ?? 'user' },
  });

  const auditLogs: Array<Record<string, unknown>> = [];

  const hydrateConversation = (
    conv: ReturnType<typeof conversations.get>,
    filterMemberUserId?: string,
  ) => {
    if (!conv) return null;
    const convMembers = [...members.values()]
      .filter(
        (m) =>
          m.conversationId === conv.id &&
          m.revokedAt === null &&
          (!filterMemberUserId || m.userId === filterMemberUserId),
      )
      .map((m) => ({
        ...m,
        user: {
          id: m.userId,
          username: usernames.get(m.userId) ?? 'user',
        },
      }));
    const convMessages = messages
      .filter((m) => m.conversationId === conv.id && m.removedAt === null)
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
      .slice(0, 1)
      .map((m) => ({ id: m.id, createdAt: m.createdAt }));
    return {
      ...conv,
      assignment: conv.assignmentId === ASSIGNMENT_ID ? assignment : null,
      appointment: null,
      members: convMembers,
      messages: convMessages,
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
          select,
        }: {
          where: { id?: string; assignmentId?: string };
          select?: { members?: { where?: { userId?: string } } };
        }) => {
          const found = where.id
            ? conversations.get(where.id)
            : [...conversations.values()].find(
                (c) => c.assignmentId === where.assignmentId,
              );
          if (!found) return null;
          return hydrateConversation(found, select?.members?.where?.userId);
        },
      ),
      findMany: vi.fn(
        async ({
          where,
        }: {
          where: { members: { some: { userId: string } } };
        }) => {
          const userId = where.members.some.userId;
          return [...conversations.values()]
            .filter((conv) => {
              const member = members.get(`${conv.id}:${userId}`);
              return member && member.revokedAt === null;
            })
            .map((conv) => hydrateConversation(conv));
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
            status: 'OPEN' | 'READ_ONLY';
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
      update: vi.fn(
        async ({
          where,
          data,
        }: {
          where: { id: string };
          data: Partial<{ status: 'OPEN' | 'READ_ONLY' | 'CLOSED'; updatedAt: Date }>;
        }) => {
          const conv = conversations.get(where.id);
          if (!conv) throw new Error('missing conversation');
          Object.assign(conv, data);
          return conv;
        },
      ),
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
      upsert: vi.fn(
        async ({
          where,
        }: {
          where: {
            conversationId_userId: { conversationId: string; userId: string };
          };
        }) => {
          const { conversationId, userId } = where.conversationId_userId;
          const key = `${conversationId}:${userId}`;
          const existing = members.get(key);
          if (existing) {
            existing.revokedAt = null;
            return existing;
          }
          const created = {
            conversationId,
            userId,
            joinedAt: new Date(),
            revokedAt: null,
            lastReadMessageId: null,
          };
          members.set(key, created);
          return created;
        },
      ),
      update: vi.fn(
        async ({
          where,
          data,
        }: {
          where: {
            conversationId_userId: { conversationId: string; userId: string };
          };
          data: { lastReadMessageId: string };
        }) => {
          const { conversationId, userId } = where.conversationId_userId;
          const m = members.get(`${conversationId}:${userId}`);
          if (!m) throw new Error('missing member');
          m.lastReadMessageId = data.lastReadMessageId;
          return m;
        },
      ),
    },
    message: {
      findUnique: vi.fn(
        async ({
          where,
        }: {
          where: {
            conversationId_senderId_clientMessageId: {
              conversationId: string;
              senderId: string;
              clientMessageId: string;
            };
          };
        }) => {
          const key = where.conversationId_senderId_clientMessageId;
          const found = messages.find(
            (m) =>
              m.conversationId === key.conversationId &&
              m.senderId === key.senderId &&
              m.clientMessageId === key.clientMessageId,
          );
          if (!found) return null;
          return {
            ...found,
            sender: { username: usernames.get(found.senderId) ?? 'user' },
          };
        },
      ),
      findFirst: vi.fn(
        async ({
          where,
        }: {
          where: {
            id: string;
            conversationId: string;
            senderId?: string;
            removedAt?: null;
            conversation?: { members: { some: { userId: string } } };
          };
        }) => {
          const viewer = where.conversation?.members.some.userId;
          if (viewer && members.get(`${where.conversationId}:${viewer}`)?.revokedAt !== null) return null;
          const found = messages.find(
            (m) =>
              m.id === where.id &&
              m.conversationId === where.conversationId &&
              (where.senderId === undefined || m.senderId === where.senderId) &&
              (where.removedAt === undefined || m.removedAt === where.removedAt),
          );
          return found ? withSender(found) : null;
        },
      ),
      update: vi.fn(async ({ where, data }: {
        where: { id: string; conversationId: string; senderId: string; removedAt: null };
        data: Partial<StoredMessage>;
      }) => {
        const row = messages.find((m) => m.id === where.id && m.conversationId === where.conversationId &&
          m.senderId === where.senderId && m.removedAt === where.removedAt);
        if (!row) throw new Error('missing editable message');
        Object.assign(row, data);
        return withSender(row);
      }),
      updateMany: vi.fn(async ({ where, data }: {
        where: { id: string; photoObjectKey: string; removedAt: { not: null } };
        data: Partial<StoredMessage>;
      }) => {
        const row = messages.find((m) => m.id === where.id && m.photoObjectKey === where.photoObjectKey &&
          m.removedAt !== where.removedAt.not);
        if (!row) return { count: 0 };
        Object.assign(row, data);
        return { count: 1 };
      }),
      findMany: vi.fn(
        async ({
          where,
          orderBy,
          take,
        }: {
          where: {
            conversationId: string;
            OR?: Array<{
              createdAt: { gt?: Date; lt?: Date } | Date;
              id?: { gt?: string; lt?: string };
            }>;
          };
          orderBy?: Array<{ createdAt?: 'asc' | 'desc'; id?: 'asc' | 'desc' }>;
          take: number;
        }) => {
          const isDesc = orderBy?.[0]?.createdAt === 'desc';
          return messages
            .filter((m) => {
              if (m.conversationId !== where.conversationId) {
                return false;
              }
              if (where.OR && where.OR.length > 0) {
                const firstCond = where.OR[0]?.createdAt as
                  | { gt?: Date; lt?: Date }
                  | undefined;
                const secondId = where.OR[1]?.id;
                if (firstCond?.gt) {
                  const gtMs = firstCond.gt.getTime();
                  const curMs = m.createdAt.getTime();
                  if (
                    !(
                      curMs > gtMs ||
                      (curMs === gtMs && Boolean(secondId?.gt && m.id > secondId.gt))
                    )
                  ) {
                    return false;
                  }
                }
                if (firstCond?.lt) {
                  const ltMs = firstCond.lt.getTime();
                  const curMs = m.createdAt.getTime();
                  if (
                    !(
                      curMs < ltMs ||
                      (curMs === ltMs && Boolean(secondId?.lt && m.id < secondId.lt))
                    )
                  ) {
                    return false;
                  }
                }
              }
              return true;
            })
            .sort((a, b) => {
              const diff = a.createdAt.getTime() - b.createdAt.getTime();
              const cmp = diff !== 0 ? diff : a.id.localeCompare(b.id);
              return isDesc ? -cmp : cmp;
            })
            .slice(0, take)
            .map((m) => ({
              ...m,
              sender: { username: usernames.get(m.senderId) ?? 'user' },
            }));
        },
      ),
      count: vi.fn(
        async ({
          where,
        }: {
          where: {
            conversationId: string;
            removedAt?: null;
            senderId?: string | { not: string };
            createdAt?: { gte: Date };
            OR?: Array<{ createdAt: { gt: Date } | Date; id?: { gt: string } }>;
          };
        }) =>
          messages.filter((m) => {
            if (m.conversationId !== where.conversationId ||
                (where.removedAt === null && m.removedAt !== null)) {
              return false;
            }
            if (typeof where.senderId === 'string' && m.senderId !== where.senderId) {
              return false;
            }
            if (
              typeof where.senderId === 'object' &&
              where.senderId !== null &&
              'not' in where.senderId &&
              m.senderId === where.senderId.not
            ) {
              return false;
            }
            if (where.createdAt?.gte && m.createdAt < where.createdAt.gte) {
              return false;
            }
            if (where.OR && where.OR.length > 0) {
              const gtDate = (where.OR[0]?.createdAt as { gt?: Date })?.gt;
              const gtId = where.OR[1]?.id?.gt;
              if (gtDate) {
                const afterDate = m.createdAt.getTime() > gtDate.getTime();
                const sameDateAfterId =
                  m.createdAt.getTime() === gtDate.getTime() &&
                  Boolean(gtId && m.id > gtId);
                if (!afterDate && !sameDateAfterId) return false;
              }
            }
            return true;
          }).length,
      ),
      create: vi.fn(
        async ({
          data,
        }: {
          data: Omit<StoredMessage, 'removedAt'>;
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
    auditLog: {
      create: vi.fn(async ({ data }: { data: Record<string, unknown> }) => {
        auditLogs.push(data);
        return data;
      }),
    },
    // WBS 5.4: sendMessage writes one outbox row in the same transaction.
    // The REST spec only asserts the row is created, not the socket drain.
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
    assignment,
    messages,
    auditLogs,
    members,
  };
}

describe('F13 Messaging REST-first E2E (D-038)', () => {
  let app: INestApplication;
  let store: ReturnType<typeof makeInMemoryMessagingPrisma>;
  const objects = new Map<string, Buffer>();

  beforeEach(async () => {
    process.env.APP_ENCRYPTION_KEY = Buffer.alloc(32, 41).toString('base64');
    process.env.KEY_VERSION = '1';
    process.env.CONSENT_CURRENT_VERSIONS = JSON.stringify({
      terms: '2026-11-30-v1',
      privacy: '2026-12-07-v2',
    });

    store = makeInMemoryMessagingPrisma();
    objects.clear();

    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(PrismaService)
      .useValue({ getClient: store.getClient })
      .overrideProvider(StorageService)
      .useValue({
        storeKaryaImage: async (key: string, content: Buffer) => objects.set(key, content),
        createSignedDownloadUrl: async (key: string, expiresInSeconds: number) => {
          if (!objects.has(key)) throw new Error('missing photo');
          return { objectKey: key, downloadUrl: `https://test.invalid/private/${key}?token=synthetic`, expiresInSeconds };
        },
        removePrivateObject: async (key: string) => objects.delete(key),
      })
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
          if (token === 'stranger') {
            return {
              authUserId: STRANGER_ID,
              profile: {
                id: STRANGER_ID,
                username: 'orang_asing',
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

  afterEach(async () => {
    await app.close();
  });

  it('lets only the sender edit and retract a message, preserving a tombstone for both participants', async () => {
    const http = request(app.getHttpServer() as App);
    const opened = await http.post(`/api/v1/conversations/for-assignment/${ASSIGNMENT_ID}`)
      .set('Authorization', 'Bearer worker').expect(200);
    const messagesUrl = `/api/v1/conversations/${opened.body.data.id}/messages`;
    const input = { clientMessageId: '11111111-1111-4111-8111-111111111101', text: 'Pesan awal' };
    const sent = await http.post(messagesUrl).set('Authorization', 'Bearer worker')
      .send(input).expect(201);
    const url = `${messagesUrl}/${sent.body.data.id}`;

    await http.patch(url).set('Authorization', 'Bearer partner').send({ text: 'Ubah milik orang lain' }).expect(404);
    const edited = await http.patch(url).set('Authorization', 'Bearer worker').send({ text: 'Pesan perbaikan' }).expect(200);
    expect(edited.body.data).toMatchObject({ id: sent.body.data.id, text: 'Pesan perbaikan', editedAt: expect.any(String) });
    const seen = await http.get(url).set('Authorization', 'Bearer partner').expect(200);
    expect(seen.body.data).toMatchObject({ text: 'Pesan perbaikan', isMine: false });
    await http.post(`/api/v1/conversations/${opened.body.data.id}/read`)
      .set('Authorization', 'Bearer partner').send({ lastReadMessageId: sent.body.data.id }).expect(200);

    const removed = await http.delete(url).set('Authorization', 'Bearer worker').expect(200);
    const tombstone = { id: sent.body.data.id, text: '', removedAt: expect.any(String) };
    expect(removed.body.data).toMatchObject(tombstone);
    const page = await http.get(messagesUrl).set('Authorization', 'Bearer partner').expect(200);
    expect(page.body.data).toEqual([expect.objectContaining(tombstone)]);
    const replay = await http.post(messagesUrl).set('Authorization', 'Bearer worker').send(input).expect(201);
    expect(replay.body.data).toMatchObject(tombstone);
    const updatedConversation = await http.post(`/api/v1/conversations/for-assignment/${ASSIGNMENT_ID}`)
      .set('Authorization', 'Bearer worker').expect(200);
    expect(updatedConversation.body.data.peerReadThrough?.messageId).toBe(sent.body.data.id);
    await http.patch(url).set('Authorization', 'Bearer worker').send({ text: 'Pulihkan pesan' }).expect(409);
    expect(JSON.stringify(store.auditLogs)).not.toContain('Pesan perbaikan');
  });

  it('serves private photos only to participants and revokes access after retraction', async () => {
    const http = request(app.getHttpServer() as App);
    const opened = await http.post(`/api/v1/conversations/for-assignment/${ASSIGNMENT_ID}`)
      .set('Authorization', 'Bearer worker').expect(200);
    const conversationId = opened.body.data.id as string;
    const url = `/api/v1/conversations/${conversationId}/messages/photo`;
    const clientMessageId = '11111111-1111-4111-8111-111111111101';
    const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+j2ioAAAAASUVORK5CYII=', 'base64');
    await http.post(url).set('Authorization', 'Bearer worker')
      .field('clientMessageId', clientMessageId)
      .attach('file', Buffer.from('plain text'), { filename: 'photo.png', contentType: 'image/png' })
      .expect(422);
    await http.post(url).set('Authorization', 'Bearer worker').field('clientMessageId', clientMessageId)
      .attach('file', png, { filename: 'photo.jpg', contentType: 'image/jpeg' }).expect(422);
    await http.post(url).set('Authorization', 'Bearer stranger').field('clientMessageId', clientMessageId)
      .attach('file', png, { filename: 'photo.png', contentType: 'image/png' }).expect(404);
    const sent = await http.post(url).set('Authorization', 'Bearer worker').field('clientMessageId', clientMessageId)
      .attach('file', png, { filename: 'photo.png', contentType: 'image/png' }).expect(201);
    expect(sent.body.data).toMatchObject({ text: '', photo: { mimeType: 'image/png' } });
    expect(JSON.stringify(sent.body)).not.toContain('messaging/job/');
    await http.post(url).set('Authorization', 'Bearer worker').field('clientMessageId', clientMessageId)
      .attach('file', png, { filename: 'photo.png', contentType: 'image/png' }).expect(201);
    expect(objects.size).toBe(1);

    const messageUrl = `/api/v1/conversations/${conversationId}/messages/${sent.body.data.id}`;
    await http.get(`${messageUrl}/photo`).set('Authorization', 'Bearer stranger').expect(404);
    const photo = await http.get(`${messageUrl}/photo`).set('Authorization', 'Bearer partner').expect(200);
    expect(photo.body.data).toEqual({ url: expect.stringContaining('token=synthetic'), expiresIn: 60 });
    expect(photo.headers['cache-control']).toBe('no-store');
    const partner = store.members.get(`${conversationId}:${PARTNER_ID}`);
    if (!partner) throw new Error('missing partner membership');
    partner.revokedAt = new Date();
    await http.get(`${messageUrl}/photo`).set('Authorization', 'Bearer partner').expect(404);
    partner.revokedAt = null;

    store.assignment.status = 'PAID';
    await http.patch(messageUrl).set('Authorization', 'Bearer worker').send({ text: 'Harus ditolak' }).expect(409);
    await http.delete(messageUrl).set('Authorization', 'Bearer worker').expect(409);
    await http.get(`${messageUrl}/photo`).set('Authorization', 'Bearer partner').expect(200);
    store.assignment.status = 'IN_PROGRESS';
    const removed = await http.delete(messageUrl).set('Authorization', 'Bearer worker').expect(200);
    expect(removed.body.data).not.toHaveProperty('photo');
    expect(objects.size).toBe(0);
    await http.get(`${messageUrl}/photo`).set('Authorization', 'Bearer partner').expect(404);
  });

  it.each(['ASSIGNED', 'SUBMITTED'] as const)(
    'shares a writable conversation between the worker and partner when %s',
    async (status) => {
      store.assignment.status = status;
      const http = request(app.getHttpServer() as App);
      const assignmentConversationUrl = `/api/v1/conversations/for-assignment/${ASSIGNMENT_ID}`;
      const workerConversation = await http
        .post(assignmentConversationUrl)
        .set('Authorization', 'Bearer worker')
        .expect(200);
      const partnerConversation = await http
        .post(assignmentConversationUrl)
        .set('Authorization', 'Bearer partner')
        .expect(200);

      const conversationId = workerConversation.body.data.id as string;
      expect(workerConversation.body.data.canWrite).toBe(true);
      expect(partnerConversation.body.data).toMatchObject({
        id: conversationId,
        canWrite: true,
      });

      const messagesUrl = `/api/v1/conversations/${conversationId}/messages`;
      const workerText = 'Apakah ringkasan perlu mencantumkan sumber?';
      const partnerText = 'Ya, cantumkan sumber di bagian akhir.';
      const workerMessage = await http
        .post(messagesUrl)
        .set('Authorization', 'Bearer worker')
        .send({
          clientMessageId: '11111111-1111-4111-8111-111111111101',
          text: workerText,
        })
        .expect(201);
      const partnerMessage = await http
        .post(messagesUrl)
        .set('Authorization', 'Bearer partner')
        .send({
          clientMessageId: '22222222-2222-4222-8222-222222222201',
          text: partnerText,
        })
        .expect(201);

      const workerHistory = await http
        .get(messagesUrl)
        .set('Authorization', 'Bearer worker')
        .expect(200);
      const partnerHistory = await http
        .get(messagesUrl)
        .set('Authorization', 'Bearer partner')
        .expect(200);

      expect(workerHistory.body.data).toContainEqual(
        expect.objectContaining({
          id: partnerMessage.body.data.id,
          senderId: PARTNER_ID,
          text: partnerText,
          isMine: false,
        }),
      );
      expect(partnerHistory.body.data).toContainEqual(
        expect.objectContaining({
          id: workerMessage.body.data.id,
          senderId: WORKER_ID,
          text: workerText,
          isMine: false,
        }),
      );
    },
  );

  it('scopes conversations strictly to assignment members, encrypts messages, enforces idempotency, rate limit, and read-only on PAID', async () => {
    const http = request(app.getHttpServer() as App);

    await http
      .post(`/api/v1/conversations/for-assignment/${ASSIGNMENT_ID}`)
      .set('Authorization', 'Bearer stranger')
      .expect(404);

    const openedByWorker = await http
      .post(`/api/v1/conversations/for-assignment/${ASSIGNMENT_ID}`)
      .set('Authorization', 'Bearer worker')
      .expect(200);

    const convId = openedByWorker.body.data.id as string;
    expect(openedByWorker.body.data.kind).toBe('JOB');
    expect(openedByWorker.body.data.canWrite).toBe(true);

    const openedByPartner = await http
      .post(`/api/v1/conversations/for-assignment/${ASSIGNMENT_ID}`)
      .set('Authorization', 'Bearer partner')
      .expect(200);
    expect(openedByPartner.body.data.id).toBe(convId);

    const firstClientId = '11111111-1111-4111-8111-111111111101';
    const secretText = 'Halo mitra, draf ringkasan literasi sudah siap dicek.';
    const sent = await http
      .post(`/api/v1/conversations/${convId}/messages`)
      .set('Authorization', 'Bearer worker')
      .send({ clientMessageId: firstClientId, text: secretText })
      .expect(201);

    const firstMsgId = sent.body.data.id as string;
    expect(sent.body.data.text).toBe(secretText);
    expect(store.messages[0]?.bodyCiphertext).not.toContain('ringkasan');
    expect(JSON.stringify(store.auditLogs)).not.toContain('ringkasan');

    const replay = await http
      .post(`/api/v1/conversations/${convId}/messages`)
      .set('Authorization', 'Bearer worker')
      .send({ clientMessageId: firstClientId, text: secretText })
      .expect(201);
    expect(replay.body.data.id).toBe(firstMsgId);
    expect(store.messages).toHaveLength(1);

    await http
      .get(`/api/v1/conversations/${convId}/messages`)
      .set('Authorization', 'Bearer stranger')
      .expect(404);

    await http
      .post(`/api/v1/conversations/${convId}/messages`)
      .set('Authorization', 'Bearer stranger')
      .send({
        clientMessageId: '11111111-1111-4111-8111-111111111199',
        text: 'Menyusup',
      })
      .expect(404);

    const partnerInboxBefore = await http
      .get('/api/v1/conversations')
      .set('Authorization', 'Bearer partner')
      .expect(200);
    expect(partnerInboxBefore.body.data[0].unreadCount).toBe(1);

    await http
      .post(`/api/v1/conversations/${convId}/read`)
      .set('Authorization', 'Bearer partner')
      .send({ lastReadMessageId: firstMsgId })
      .expect(200);

    const partnerInboxAfter = await http
      .get('/api/v1/conversations')
      .set('Authorization', 'Bearer partner')
      .expect(200);
    expect(partnerInboxAfter.body.data[0].unreadCount).toBe(0);

    for (let i = 2; i <= 20; i += 1) {
      const hex = i.toString(16).padStart(2, '0');
      await http
        .post(`/api/v1/conversations/${convId}/messages`)
        .set('Authorization', 'Bearer worker')
        .send({
          clientMessageId: `11111111-1111-4111-8111-1111111111${hex}`,
          text: `Pesan ke-${i}`,
        })
        .expect(201);
    }

    const latestId = store.messages[store.messages.length - 1]?.id as string;
    const forwardRead = await http
      .post(`/api/v1/conversations/${convId}/read`)
      .set('Authorization', 'Bearer partner')
      .send({ lastReadMessageId: latestId })
      .expect(200);
    expect(forwardRead.body.data.lastReadMessageId).toBe(latestId);

    // Stale read on firstMsgId must keep anchor at latestId and unreadCount at 0.
    const staleRead = await http
      .post(`/api/v1/conversations/${convId}/read`)
      .set('Authorization', 'Bearer partner')
      .send({ lastReadMessageId: firstMsgId })
      .expect(200);
    expect(staleRead.body.data.lastReadMessageId).toBe(latestId);

    const partnerAfterStale = await http
      .get('/api/v1/conversations')
      .set('Authorization', 'Bearer partner')
      .expect(200);
    expect(partnerAfterStale.body.data[0].unreadCount).toBe(0);

    const rateLimited = await http
      .post(`/api/v1/conversations/${convId}/messages`)
      .set('Authorization', 'Bearer worker')
      .send({
        clientMessageId: '11111111-1111-4111-8111-1111111111ff',
        text: 'Pesan ke-21 harus dibatasi',
      })
      .expect(429);
    expect(rateLimited.headers['retry-after']).toBe('60');

    const latestPage = await http
      .get(`/api/v1/conversations/${convId}/messages?limit=5`)
      .set('Authorization', 'Bearer partner')
      .expect(200);
    expect(latestPage.body.data).toHaveLength(5);
    expect(latestPage.body.data[0].text).toBe('Pesan ke-16');
    expect(latestPage.body.data[4].text).toBe('Pesan ke-20');
    expect(latestPage.body.meta.hasMore).toBe(true);
    expect(latestPage.body.meta.prevCursor).toBeTruthy();
    expect(latestPage.body.meta.nextCursor).toBeTruthy();

    const olderPage = await http
      .get(
        `/api/v1/conversations/${convId}/messages?limit=5&before=${encodeURIComponent(latestPage.body.meta.prevCursor as string)}`,
      )
      .set('Authorization', 'Bearer partner')
      .expect(200);
    expect(olderPage.body.data).toHaveLength(5);
    expect(olderPage.body.data[0].text).toBe('Pesan ke-11');
    expect(olderPage.body.data[4].text).toBe('Pesan ke-15');
    expect(olderPage.body.meta.hasMore).toBe(true);

    const polled = await http
      .get(
        `/api/v1/conversations/${convId}/messages?limit=5&cursor=${encodeURIComponent(olderPage.body.meta.nextCursor as string)}`,
      )
      .set('Authorization', 'Bearer partner')
      .expect(200);
    expect(polled.body.data).toHaveLength(5);
    expect(polled.body.data[0].text).toBe('Pesan ke-16');
    expect(polled.body.data[4].text).toBe('Pesan ke-20');
    expect(polled.body.meta.hasMore).toBe(false);

    await http
      .get(
        `/api/v1/conversations/${convId}/messages?cursor=${encodeURIComponent(olderPage.body.meta.nextCursor as string)}&before=${encodeURIComponent(latestPage.body.meta.prevCursor as string)}`,
      )
      .set('Authorization', 'Bearer partner')
      .expect(400);

    store.assignment.status = 'PAID';
    const inboxReadOnly = await http
      .get('/api/v1/conversations')
      .set('Authorization', 'Bearer partner')
      .expect(200);
    expect(inboxReadOnly.body.data[0].status).toBe('READ_ONLY');
    expect(inboxReadOnly.body.data[0].canWrite).toBe(false);

    await http
      .post(`/api/v1/conversations/${convId}/messages`)
      .set('Authorization', 'Bearer partner')
      .send({
        clientMessageId: '22222222-2222-4222-8222-222222222201',
        text: 'Tidak boleh terkirim setelah PAID',
      })
      .expect(409);
  });
});
