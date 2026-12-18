import { Injectable } from '@nestjs/common';
import {
  ConnectedSocket,
  MessageBody,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
  type OnGatewayConnection,
  type OnGatewayDisconnect,
  type OnGatewayInit,
} from '@nestjs/websockets';
import type { MessagingJoinAck, MessagingMessageNewEvent } from '@pulih/contracts';
import type { Server, Socket } from 'socket.io';
import { parseCorsOrigins } from '../../app.setup.js';
import { Public } from '../auth/auth.decorators.js';
import { AuthService } from '../auth/auth.service.js';
import { PrismaService } from '../database/prisma.service.js';
import { decryptMessageBody, messagePhotoMetadata } from './messaging-rules.js';
import {
  JoinAttemptLimiter,
  MESSAGING_SOCKET_EVENT_NAMES,
  MESSAGING_SOCKET_MAX_CONNECTIONS_PER_USER,
  MESSAGING_SOCKET_MAX_JOIN_ATTEMPTS_PER_WINDOW,
  MESSAGING_SOCKET_JOIN_WINDOW_MS,
  MESSAGING_SOCKET_PATH,
  MESSAGING_SOCKET_RESERVATION_TTL_MS,
  computeExpiryDelayMs,
  conversationRoom,
  hasMessagingRole,
  isOriginAllowed,
  readConversationId,
  readHandshakeToken,
  shouldDropOutboxRow,
} from './messaging-socket-rules.js';

const OUTBOX_BATCH_SIZE = 50;

// Mirrors MESSAGING_SOCKET_ERRORS in packages/contracts/src/socket.ts. The API
// does not import runtime values from contracts, so keep both lists in sync.
const SOCKET_ERRORS = {
  unauthorized: 'UNAUTHORIZED',
  notFound: 'NOT_FOUND',
  rateLimited: 'RATE_LIMITED',
  tooManyConnections: 'TOO_MANY_CONNECTIONS',
} as const;

@Injectable()
// The global HTTP AuthGuard cannot read an HTTP request in a socket context.
// The handshake is authenticated in `afterInit`, and every join re-checks
// membership, so the HTTP guard is skipped for this class only.
@Public()
@WebSocketGateway({
  path: MESSAGING_SOCKET_PATH,
  serveClient: false,
  maxHttpBufferSize: 16 * 1024,
  // Read the allowlist per handshake, not at decorator time: main.ts loads
  // `.env` after this module is imported. The middleware in `afterInit` is the
  // actual gate; this only keeps browser CORS errors readable.
  cors: {
    credentials: false,
    origin: (origin, callback) => {
      const allowed = parseCorsOrigins(process.env.CORS_ORIGINS);
      callback(null, origin === undefined || allowed.includes(origin));
    },
  },
})
export class MessagingGateway
  implements OnGatewayInit, OnGatewayConnection, OnGatewayDisconnect
{
  @WebSocketServer()
  private server?: Server;

  private readonly socketsByUser = new Map<string, Map<string, number>>();
  private readonly expiryTimers = new Map<string, NodeJS.Timeout>();
  private readonly joinLimiter = new JoinAttemptLimiter(
    MESSAGING_SOCKET_MAX_JOIN_ATTEMPTS_PER_WINDOW,
    MESSAGING_SOCKET_JOIN_WINDOW_MS,
  );

  constructor(
    private readonly auth: AuthService,
    private readonly database: PrismaService,
  ) {}

  afterInit(server: Server): void {
    const allowedOrigins = parseCorsOrigins(process.env.CORS_ORIGINS);
    server.use((socket, next) => {
      this.authorize(socket, allowedOrigins)
        .then((error) => next(error ?? undefined))
        .catch(() => next(new Error(SOCKET_ERRORS.unauthorized)));
    });
  }

  handleConnection(socket: Socket): void {
    const profileId = socket.data.profileId as string | undefined;
    if (!profileId) {
      socket.disconnect(true);
      return;
    }
    const sockets = this.socketsByUser.get(profileId) ?? new Map<string, number>();
    sockets.set(socket.id, Date.now());
    this.socketsByUser.set(profileId, sockets);

    const expiresAt = Number(socket.data.expiresAt);
    const delay = computeExpiryDelayMs(expiresAt, Date.now());
    const timer = setTimeout(() => socket.disconnect(true), delay);
    timer.unref?.();
    this.expiryTimers.set(socket.id, timer);
  }

  handleDisconnect(socket: Socket): void {
    const timer = this.expiryTimers.get(socket.id);
    if (timer) clearTimeout(timer);
    this.expiryTimers.delete(socket.id);
    this.joinLimiter.clear(socket.id);

    const profileId = socket.data.profileId as string | undefined;
    if (!profileId) return;
    const sockets = this.socketsByUser.get(profileId);
    sockets?.delete(socket.id);
    if (sockets && sockets.size === 0) this.socketsByUser.delete(profileId);
  }

  @SubscribeMessage(MESSAGING_SOCKET_EVENT_NAMES.join)
  async handleJoin(
    @ConnectedSocket() socket: Socket,
    @MessageBody() payload: unknown,
  ): Promise<MessagingJoinAck> {
    const profileId = socket.data.profileId as string | undefined;
    if (!profileId) return { ok: false, code: SOCKET_ERRORS.unauthorized };
    if (!this.joinLimiter.allow(socket.id)) {
      return { ok: false, code: SOCKET_ERRORS.rateLimited };
    }
    const conversationId = readConversationId(payload);
    if (!conversationId) return { ok: false, code: SOCKET_ERRORS.notFound };

    try {
      const membership = await this.database
        .getClient()
        .conversationMember.findUnique({
          where: {
            conversationId_userId: { conversationId, userId: profileId },
          },
          select: { revokedAt: true },
        });
      // Same answer for "does not exist" and "not a member" so the socket
      // cannot be used to enumerate other people's conversations.
      if (!membership || membership.revokedAt !== null) {
        return { ok: false, code: SOCKET_ERRORS.notFound };
      }
      await socket.join(conversationRoom(conversationId));
      // Let the ack reach the client before replaying crash leftovers.
      setImmediate(() => {
        void this.publishPending(conversationId).catch(() => undefined);
      });
      return { ok: true };
    } catch {
      return { ok: false, code: SOCKET_ERRORS.notFound };
    }
  }

  @SubscribeMessage(MESSAGING_SOCKET_EVENT_NAMES.leave)
  async handleLeave(
    @ConnectedSocket() socket: Socket,
    @MessageBody() payload: unknown,
  ): Promise<MessagingJoinAck> {
    const conversationId = readConversationId(payload);
    if (!conversationId) return { ok: false, code: SOCKET_ERRORS.notFound };
    await socket.leave(conversationRoom(conversationId));
    return { ok: true };
  }

  /**
   * Emits unpublished message events. Concurrent drains can emit duplicates.
   * Clients dedupe new messages and reload current state on change. Rows are marked
   * published only after the emit call, so a crash replays them on next join.
   */
  async publishPending(conversationId?: string): Promise<void> {
    if (!this.server) return;
    const client = this.database.getClient();
    const rows = await client.messagingOutbox.findMany({
      where: {
        publishedAt: null,
        ...(conversationId ? { conversationId } : {}),
      },
      orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
      take: OUTBOX_BATCH_SIZE,
      select: {
        id: true,
        conversationId: true,
        eventType: true,
        attempts: true,
        message: {
          select: {
            id: true,
            conversationId: true,
            senderId: true,
            clientMessageId: true,
            bodyCiphertext: true,
            createdAt: true,
            removedAt: true,
            editedAt: true,
            photoMimeType: true,
            sender: { select: { username: true } },
          },
        },
      },
    });
    if (rows.length === 0) return;

    const published: string[] = [];
    for (const row of rows) {
      try {
        const room = this.server.to(conversationRoom(row.conversationId));
        if (row.eventType === 'MESSAGE_CHANGED') {
          room.emit(MESSAGING_SOCKET_EVENT_NAMES.messageChanged, {
            conversationId: row.conversationId,
            messageId: row.message.id,
          });
          published.push(row.id);
          continue;
        }
        if (row.message.removedAt !== null) {
          published.push(row.id);
          continue;
        }
        const photo = messagePhotoMetadata(row.message.photoMimeType);
        const event: MessagingMessageNewEvent = {
          id: row.message.id,
          conversationId: row.message.conversationId,
          senderId: row.message.senderId,
          senderUsername: row.message.sender.username,
          clientMessageId: row.message.clientMessageId,
          text: decryptMessageBody(
            row.message.bodyCiphertext,
            row.message.conversationId,
            row.message.id,
          ),
          createdAt: row.message.createdAt.toISOString(),
          ...(row.message.editedAt ? { editedAt: row.message.editedAt.toISOString() } : {}),
          ...(photo ? { photo } : {}),
        };
        room.emit(MESSAGING_SOCKET_EVENT_NAMES.messageNew, event);
        published.push(row.id);
      } catch {
        const attemptsAfterFailure = row.attempts + 1;
        await client.messagingOutbox
          .update({
            where: { id: row.id },
            data: {
              attempts: { increment: 1 },
              // Drop a row that can never decrypt so it stops occupying the
              // 50-row drain window forever. REST history stays authoritative.
              ...(shouldDropOutboxRow(attemptsAfterFailure)
                ? { publishedAt: new Date() }
                : {}),
            },
          })
          .catch(() => undefined);
      }
    }

    if (published.length > 0) {
      await client.messagingOutbox.updateMany({
        where: { id: { in: published }, publishedAt: null },
        data: { publishedAt: new Date() },
      });
    }
  }

  emitRead(input: {
    conversationId: string;
    userId: string;
    lastReadMessageId: string;
    readAt: Date;
  }): void {
    if (!this.server) return;
    this.server
      .to(conversationRoom(input.conversationId))
      .emit(MESSAGING_SOCKET_EVENT_NAMES.messageRead, {
        conversationId: input.conversationId,
        userId: input.userId,
        lastReadMessageId: input.lastReadMessageId,
        readAt: input.readAt.toISOString(),
      });
  }

  /** Called when a member is removed so their open sockets stop receiving. */
  async evictConversation(
    conversationId: string,
    userId: string,
  ): Promise<void> {
    const room = conversationRoom(conversationId);
    const sockets = await this.server?.in(room).fetchSockets();
    for (const socket of sockets ?? []) {
      if (socket.data.profileId === userId) socket.leave(room);
    }
  }

  private async authorize(
    socket: Socket,
    allowedOrigins: string[],
  ): Promise<Error | null> {
    const origin = socket.handshake.headers.origin;
    if (!isOriginAllowed(origin, allowedOrigins)) {
      return new Error(SOCKET_ERRORS.unauthorized);
    }
    const token = readHandshakeToken(socket.handshake.auth);
    if (!token) return new Error(SOCKET_ERRORS.unauthorized);

    let identity;
    let expiresAt: Date;
    try {
      const result = await this.auth.authenticateSocket(token);
      identity = result.identity;
      expiresAt = result.expiresAt;
    } catch {
      return new Error(SOCKET_ERRORS.unauthorized);
    }

    const profile = identity.profile;
    if (!profile || profile.status !== 'ACTIVE' || !hasMessagingRole(profile.roles)) {
      return new Error(SOCKET_ERRORS.unauthorized);
    }
    if (identity.hasRequiredConsents === false) {
      return new Error(SOCKET_ERRORS.unauthorized);
    }
    if (!this.canAccept(profile.id)) {
      return new Error(SOCKET_ERRORS.tooManyConnections);
    }
    // Reserve the slot before the handshake completes, otherwise two parallel
    // connections at the cap could both pass the check above.
    const sockets = this.socketsByUser.get(profile.id) ?? new Map<string, number>();
    sockets.set(socket.id, Date.now());
    this.socketsByUser.set(profile.id, sockets);

    socket.data.profileId = profile.id;
    socket.data.expiresAt = expiresAt.getTime();
    return null;
  }

  private canAccept(profileId: string): boolean {
    const sockets = this.socketsByUser.get(profileId);
    if (!sockets) return true;
    const now = Date.now();
    for (const [socketId, seenAt] of sockets) {
      const live = this.server?.sockets.sockets.has(socketId) ?? false;
      // A slot reserved in `authorize` that never reached `handleConnection`
      // (transport died mid-handshake) would otherwise block the user forever.
      if (!live && now - seenAt > MESSAGING_SOCKET_RESERVATION_TTL_MS) {
        sockets.delete(socketId);
      }
    }
    if (sockets.size === 0) this.socketsByUser.delete(profileId);
    return sockets.size < MESSAGING_SOCKET_MAX_CONNECTIONS_PER_USER;
  }
}
