import { UnauthorizedException, type INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import type {
  MessagingJoinAck,
  MessagingMessageNewEvent,
  MessagingMessageReadEvent,
} from '@pulih/contracts';
import type { AddressInfo } from 'node:net';
import { io, type Socket as ClientSocket } from 'socket.io-client';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/app.setup.js';
import { AuthService } from '../src/modules/auth/auth.service.js';
import { PrismaService } from '../src/modules/database/prisma.service.js';
import { MessagingGateway } from '../src/modules/messaging/messaging.gateway.js';

const WORKER_ID = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const PARTNER_ID = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
const STRANGER_ID = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc';
const CAP_ID = 'dddddddd-dddd-4ddd-8ddd-dddddddddddd';
const ASSIGNMENT_ID = 'f1300001-0000-4000-8000-000000000001';
const CONVERSATION_ID = 'f1300002-0000-4000-8000-000000000002';
const UNKNOWN_CONVERSATION_ID = 'f1300003-0000-4000-8000-000000000003';
const ALLOWED_ORIGIN = 'https://pulih.example';

const usernames = new Map([
  [WORKER_ID, 'pekerja_pulih'],
  [PARTNER_ID, 'mitra_aksara'],
  [STRANGER_ID, 'orang_asing'],
  [CAP_ID, 'ujung_koneksi'],
]);

interface FakeMessage {
  id: string;
  conversationId: string;
  senderId: string;
  clientMessageId: string;
  bodyCiphertext: string;
  createdAt: Date;
  editedAt?: Date;
  removedAt: Date | null;
}

interface FakeOutboxRow {
  id: string;
  conversationId: string;
  messageId: string;
  eventType: 'MESSAGE_NEW' | 'MESSAGE_CHANGED';
  attempts: number;
  createdAt: Date;
  publishedAt: Date | null;
}

function makeInMemoryMessagingPrisma() {
  const conversation = {
    id: CONVERSATION_ID,
    kind: 'JOB' as const,
    assignmentId: ASSIGNMENT_ID,
    status: 'OPEN' as const,
    assignment: { status: 'IN_PROGRESS' as const, workerId: WORKER_ID },
    appointment: null,
    members: [{ userId: WORKER_ID }, { userId: PARTNER_ID }],
  };

  const messages: FakeMessage[] = [];
  const outbox: FakeOutboxRow[] = [];
  const notifications: Array<Record<string, unknown>> = [];
  const auditLogs: Array<Record<string, unknown>> = [];

  const withSender = (row: FakeMessage) => ({
    ...row,
    sender: { username: usernames.get(row.senderId) ?? 'user' },
  });

  const client = {
    conversation: {
      findUnique: vi.fn(async ({ where }: { where: { id: string } }) =>
        where.id === conversation.id ? conversation : null,
      ),
      update: vi.fn(async () => conversation),
    },
    conversationMember: {
      findUnique: vi.fn(
        async ({
          where,
        }: {
          where: { conversationId_userId: { conversationId: string; userId: string } };
        }) => {
          if (where.conversationId_userId.conversationId !== conversation.id) {
            return null;
          }
          const member = conversation.members.find(
            (m) => m.userId === where.conversationId_userId.userId,
          );
          return member ? { revokedAt: null } : null;
        },
      ),
      update: vi.fn(async () => ({})),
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
          const row = messages.find(
            (m) =>
              m.conversationId === key.conversationId &&
              m.senderId === key.senderId &&
              m.clientMessageId === key.clientMessageId,
          );
          return row ? withSender(row) : null;
        },
      ),
      findFirst: vi.fn(
        async ({
          where,
        }: {
          where: { id: string; conversationId: string; senderId?: string; removedAt?: null };
        }) => {
          const row = messages.find(
            (m) =>
              m.id === where.id &&
              m.conversationId === where.conversationId &&
              (where.senderId === undefined || m.senderId === where.senderId) &&
              (where.removedAt === undefined || m.removedAt === where.removedAt),
          );
          return row ? withSender(row) : null;
        },
      ),
      update: vi.fn(async ({ where, data }: {
        where: { id: string; conversationId: string; senderId: string; removedAt: null };
        data: Partial<FakeMessage>;
      }) => {
        const row = messages.find((m) => m.id === where.id && m.conversationId === where.conversationId &&
          m.senderId === where.senderId && m.removedAt === where.removedAt);
        if (!row) throw new Error('missing editable message');
        Object.assign(row, data);
        return withSender(row);
      }),
      count: vi.fn(
        async ({
          where,
        }: {
          where: {
            conversationId: string;
            senderId: string;
            createdAt: { gte: Date };
          };
        }) =>
          messages.filter(
            (m) =>
              m.conversationId === where.conversationId &&
              m.senderId === where.senderId &&
              m.removedAt === null &&
              m.createdAt >= where.createdAt.gte,
          ).length,
      ),
      create: vi.fn(
        async ({
          data,
        }: {
          data: Omit<FakeMessage, 'removedAt'>;
        }) => {
          const row: FakeMessage = { ...data, removedAt: null };
          messages.push(row);
          return withSender(row);
        },
      ),
    },
    messagingOutbox: {
      create: vi.fn(
        async ({ data }: { data: Omit<FakeOutboxRow, 'attempts' | 'createdAt' | 'publishedAt'> }) => {
          const row: FakeOutboxRow = {
            ...data,
            attempts: 0,
            createdAt: new Date(),
            publishedAt: null,
          };
          outbox.push(row);
          return row;
        },
      ),
      findMany: vi.fn(
        async ({
          where,
          take,
        }: {
          where: {
            publishedAt: null;
            conversationId?: string;
          };
          orderBy?: unknown;
          take: number;
          select?: unknown;
        }) =>
          outbox
            .filter(
              (row) =>
                row.publishedAt === null &&
                (!where.conversationId ||
                  row.conversationId === where.conversationId),
            )
            .slice(0, take)
            .map((row) => {
              const message = messages.find((m) => m.id === row.messageId);
              return {
                id: row.id,
                conversationId: row.conversationId,
                eventType: row.eventType,
                attempts: row.attempts,
                message: message
                  ? withSender(message)
                  : {
                      id: row.messageId,
                      conversationId: row.conversationId,
                      senderId: WORKER_ID,
                      clientMessageId: 'missing',
                      bodyCiphertext: '',
                      createdAt: row.createdAt,
                      removedAt: null,
                      sender: { username: 'unknown' },
                    },
              };
            }),
      ),
      update: vi.fn(async ({ where }: { where: { id: string } }) => {
        const row = outbox.find((r) => r.id === where.id);
        if (row) row.attempts += 1;
        return row ?? null;
      }),
      updateMany: vi.fn(
        async ({
          where,
          data,
        }: {
          where: { id: { in: string[] }; publishedAt: null };
          data: { publishedAt: Date };
        }) => {
          let count = 0;
          for (const row of outbox) {
            if (
              where.id.in.includes(row.id) &&
              row.publishedAt === null
            ) {
              row.publishedAt = data.publishedAt;
              count += 1;
            }
          }
          return { count };
        },
      ),
    },
    notification: {
      create: vi.fn(async ({ data }: { data: Record<string, unknown> }) => {
        notifications.push(data);
        return data;
      }),
    },
    auditLog: {
      create: vi.fn(async ({ data }: { data: Record<string, unknown> }) => {
        auditLogs.push(data);
        return data;
      }),
    },
    $transaction: vi.fn(
      async <T>(fn: (tx: typeof client) => Promise<T>): Promise<T> => fn(client),
    ),
  };

  return {
    getClient: () => client,
    conversation,
    messages,
    outbox,
    notifications,
    auditLogs,
  };
}

function profileFor(id: string, roles: string[]) {
  return {
    id,
    username: usernames.get(id) ?? 'user',
    timezone: 'Asia/Jakarta',
    locale: 'id',
    status: 'ACTIVE' as const,
    adultConfirmed: true,
    hideStreak: false,
    roles,
  };
}

describe('F13 Messaging socket E2E (TDD 5.5, D-039)', () => {
  let app: INestApplication;
  let store: ReturnType<typeof makeInMemoryMessagingPrisma>;
  let gateway: MessagingGateway;
  let baseUrl: string;
  let http: ReturnType<typeof request>;
  let firstMessageId = '';

  beforeAll(async () => {
    process.env.APP_ENCRYPTION_KEY = Buffer.alloc(32, 42).toString('base64');
    process.env.KEY_VERSION = '1';
    process.env.CORS_ORIGINS = ALLOWED_ORIGIN;
    process.env.CONSENT_CURRENT_VERSIONS = JSON.stringify({
      terms: '2026-11-30-v1',
      privacy: '2026-12-07-v2',
    });

    store = makeInMemoryMessagingPrisma();

    const identity = (token: string) => {
      if (token === 'worker') {
        return {
          authUserId: WORKER_ID,
          profile: profileFor(WORKER_ID, ['USER']),
          hasRequiredConsents: true,
        };
      }
      if (token === 'partner') {
        return {
          authUserId: PARTNER_ID,
          profile: profileFor(PARTNER_ID, ['USER', 'PARTNER']),
          hasRequiredConsents: true,
        };
      }
      if (token === 'stranger') {
        return {
          authUserId: STRANGER_ID,
          profile: profileFor(STRANGER_ID, ['USER']),
          hasRequiredConsents: true,
        };
      }
      if (token === 'cap') {
        return {
          authUserId: CAP_ID,
          profile: profileFor(CAP_ID, ['USER']),
          hasRequiredConsents: true,
        };
      }
      throw new UnauthorizedException();
    };

    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(PrismaService)
      .useValue({ getClient: store.getClient })
      .overrideProvider(AuthService)
      .useValue({
        authenticate: vi.fn(async (token: string) => identity(token)),
        authenticateSocket: vi.fn(async (token: string) => ({
          identity: identity(token === 'short' ? 'worker' : token),
          expiresAt:
            token === 'short'
              ? new Date(Date.now() + 300)
              : new Date(Date.now() + 3_600_000),
        })),
        assertEmailVerified: async () => undefined,
        assertRequiredConsents: async () => undefined,
      })
      .compile();

    app = moduleRef.createNestApplication();
    configureApp(app);
    await app.listen(0);
    const address = app.getHttpServer().address() as AddressInfo;
    baseUrl = `http://127.0.0.1:${address.port}`;
    http = request(app.getHttpServer() as App);
    gateway = app.get(MessagingGateway);
  });

  afterAll(async () => {
    await app.close();
  });

  function open(
    token: string,
    extra?: { origin?: string },
  ): Promise<ClientSocket> {
    return new Promise((resolve, reject) => {
      const socket = io(baseUrl, {
        transports: ['websocket'],
        reconnection: false,
        forceNew: true,
        auth: { token },
        ...(extra?.origin ? { extraHeaders: { origin: extra.origin } } : {}),
      });
      const cleanup = () => {
        socket.off('connect', onConnect);
        socket.off('connect_error', onError);
      };
      const onConnect = () => {
        cleanup();
        resolve(socket);
      };
      const onError = (error: Error) => {
        cleanup();
        socket.close();
        reject(error);
      };
      socket.on('connect', onConnect);
      socket.on('connect_error', onError);
    });
  }

  function openExpectError(
    token: string,
    extra?: { origin?: string },
  ): Promise<string> {
    return new Promise((resolve, reject) => {
      const socket = io(baseUrl, {
        transports: ['websocket'],
        reconnection: false,
        forceNew: true,
        auth: { token },
        ...(extra?.origin ? { extraHeaders: { origin: extra.origin } } : {}),
      });
      const timer = setTimeout(() => {
        socket.close();
        reject(new Error('handshake did not fail'));
      }, 3000);
      socket.on('connect', () => {
        clearTimeout(timer);
        socket.close();
        reject(new Error('handshake unexpectedly succeeded'));
      });
      socket.on('connect_error', (error: Error) => {
        clearTimeout(timer);
        socket.close();
        resolve(error.message);
      });
    });
  }

  function join(socket: ClientSocket, conversationId: unknown): Promise<MessagingJoinAck> {
    return new Promise((resolve) => {
      socket.emit('conversation:join', { conversationId }, resolve);
    });
  }

  function close(socket: ClientSocket): Promise<void> {
    return new Promise((resolve) => {
      if (!socket.connected) {
        socket.close();
        resolve();
        return;
      }
      socket.once('disconnect', () => resolve());
      socket.close();
    });
  }

  function nextEvent<T>(socket: ClientSocket, event: string): Promise<T> {
    return new Promise((resolve, reject) => {
      const timer = setTimeout(
        () => reject(new Error(`timeout waiting for ${event}`)),
        3000,
      );
      socket.once(event, (payload: T) => {
        clearTimeout(timer);
        resolve(payload);
      });
    });
  }

  /** Resolves true when the event arrives inside the window, false otherwise. */
  function eventWithin(socket: ClientSocket, event: string, ms = 250): Promise<boolean> {
    return new Promise((resolve) => {
      const onEvent = () => {
        clearTimeout(timer);
        resolve(true);
      };
      const timer = setTimeout(() => {
        socket.off(event, onEvent);
        resolve(false);
      }, ms);
      socket.once(event, onEvent);
    });
  }

  it('rejects a handshake without a valid token or from a disallowed origin', async () => {
    expect(await openExpectError('')).toBe('UNAUTHORIZED');
    expect(await openExpectError('nobody')).toBe('UNAUTHORIZED');
    expect(
      await openExpectError('worker', { origin: 'https://evil.example' }),
    ).toBe('UNAUTHORIZED');
  });

  it('accepts an allowlisted browser origin', async () => {
    const socket = await open('worker', { origin: ALLOWED_ORIGIN });
    expect(socket.connected).toBe(true);
    await close(socket);
  });

  it('joins only conversations the socket user belongs to', async () => {
    const worker = await open('worker');
    const stranger = await open('stranger');

    expect(await join(worker, CONVERSATION_ID)).toEqual({ ok: true });
    // Same answer for "does not exist" and "not a member" so the socket cannot
    // be used to probe other people's conversations.
    expect(await join(worker, UNKNOWN_CONVERSATION_ID)).toEqual({
      ok: false,
      code: 'NOT_FOUND',
    });
    expect(await join(worker, '../../etc/passwd')).toEqual({
      ok: false,
      code: 'NOT_FOUND',
    });
    expect(await join(stranger, CONVERSATION_ID)).toEqual({
      ok: false,
      code: 'NOT_FOUND',
    });

    await close(stranger);
    await close(worker);
  });

  it('emits message:new after the REST send commits, only to the room', async () => {
    const worker = await open('worker');
    const partner = await open('partner');
    const stranger = await open('stranger');
    expect(await join(worker, CONVERSATION_ID)).toEqual({ ok: true });
    expect(await join(partner, CONVERSATION_ID)).toEqual({ ok: true });

    const partnerEvent = nextEvent<MessagingMessageNewEvent>(partner, 'message:new');
    const workerEvent = nextEvent<MessagingMessageNewEvent>(worker, 'message:new');

    const secretText = 'Ringkasan draf sudah siap dicek.';
    const sent = await http
      .post(`/api/v1/conversations/${CONVERSATION_ID}/messages`)
      .set('Authorization', 'Bearer worker')
      .send({
        clientMessageId: '33333333-3333-4333-8333-333333333301',
        text: secretText,
      })
      .expect(201);

    firstMessageId = sent.body.data.id as string;

    const [toPartner, toWorker] = await Promise.all([partnerEvent, workerEvent]);
    for (const event of [toPartner, toWorker]) {
      expect(event.id).toBe(sent.body.data.id);
      expect(event.conversationId).toBe(CONVERSATION_ID);
      expect(event.senderId).toBe(WORKER_ID);
      expect(event.senderUsername).toBe('pekerja_pulih');
      expect(event.text).toBe(secretText);
      expect(event.createdAt).toBe(sent.body.data.createdAt);
    }

    expect(await eventWithin(stranger, 'message:new')).toBe(false);

    // Already published rows are not replayed while the socket is still open.
    await gateway.publishPending(CONVERSATION_ID);
    expect(await eventWithin(partner, 'message:new')).toBe(false);
    expect(
      store.outbox.every((row) => row.publishedAt instanceof Date),
    ).toBe(true);

    await close(stranger);
    await close(partner);
    await close(worker);
  });

  it('broadcasts message:read when a member marks the conversation read', async () => {
    const worker = await open('worker');
    expect(await join(worker, CONVERSATION_ID)).toEqual({ ok: true });

    const messageId = store.messages[0]?.id as string;
    const receipt = nextEvent<MessagingMessageReadEvent>(worker, 'message:read');

    await http
      .post(`/api/v1/conversations/${CONVERSATION_ID}/read`)
      .set('Authorization', 'Bearer partner')
      .send({ lastReadMessageId: messageId })
      .expect(200);

    const event = await receipt;
    expect(event.conversationId).toBe(CONVERSATION_ID);
    expect(event.userId).toBe(PARTNER_ID);
    expect(event.lastReadMessageId).toBe(firstMessageId);
    expect(Number.isNaN(Date.parse(event.readAt))).toBe(false);

    // Repeating markRead on an already-read message must stay idempotent and not emit again.
    const dupRes = await http
      .post(`/api/v1/conversations/${CONVERSATION_ID}/read`)
      .set('Authorization', 'Bearer partner')
      .send({ lastReadMessageId: messageId })
      .expect(200);
    expect(dupRes.body.data.lastReadMessageId).toBe(messageId);
    expect(await eventWithin(worker, 'message:read')).toBe(false);

    await close(worker);
  });

  it('broadcasts only the message identifier to room members on each edit and retraction', async () => {
    const partner = await open('partner');
    const stranger = await open('stranger');
    expect(await join(partner, CONVERSATION_ID)).toEqual({ ok: true });
    const url = `/api/v1/conversations/${CONVERSATION_ID}/messages/${firstMessageId}`;
    const expected = { conversationId: CONVERSATION_ID, messageId: firstMessageId };
    const outsiderEvent = eventWithin(stranger, 'message:changed');
    const edit = nextEvent(partner, 'message:changed');
    await http.patch(url).set('Authorization', 'Bearer worker').send({ text: 'Draf diperbaiki.' }).expect(200);
    expect(await edit).toEqual(expected);

    const retraction = nextEvent(partner, 'message:changed');
    await http.delete(url).set('Authorization', 'Bearer worker').expect(200);
    expect(await retraction).toEqual(expected);
    expect(await outsiderEvent).toBe(false);
    await close(stranger);
    await close(partner);
  });

  it('disconnects the socket when the token expires', async () => {
    const socket = await open('short');
    await nextEvent<string>(socket, 'disconnect');
    expect(socket.connected).toBe(false);
    socket.close();
  });

  it('caps concurrent sockets per user', async () => {
    const sockets: ClientSocket[] = [];
    for (let i = 0; i < 10; i += 1) {
      sockets.push(await open('cap'));
    }
    expect(await openExpectError('cap')).toBe('TOO_MANY_CONNECTIONS');
    await Promise.all(sockets.map((socket) => close(socket)));
  });
});
