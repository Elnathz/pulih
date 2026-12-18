import { randomUUID } from 'node:crypto';
import {
  BadRequestException,
  ConflictException,
  HttpException,
  Injectable,
  NotFoundException,
  ServiceUnavailableException,
  UnprocessableEntityException,
} from '@nestjs/common';
import type { Prisma } from '../../generated/prisma/client.js';
import type {
  AppointmentStatus,
  ConversationKind,
  ConversationStatus,
  JobAssignmentStatus,
} from '../../generated/prisma/enums.js';
import { TooManyRequestsException } from '../../common/api-exception.filter.js';
import { PrismaService } from '../database/prisma.service.js';
import { karyaImageMatchesMime } from '../karya/karya-image.js';
import { StorageService } from '../karya/storage.service.js';
import { emitNeutralNotification } from '../notifications/notifications-rules.js';
import { MessagingGateway } from './messaging.gateway.js';
import {
  MAX_MESSAGE_PHOTO_BYTES,
  MESSAGE_PHOTO_URL_TTL_SECONDS,
  MESSAGE_RATE_LIMIT_MAX,
  MESSAGE_RATE_LIMIT_WINDOW_MS,
  decodeMessageCursor,
  decryptMessageBody,
  deriveAppointmentConversationStatus,
  deriveAssignmentConversationStatus,
  encodeMessageCursor,
  encryptMessageBody,
  isMessagePositionAfter,
  messagePhotoMetadata,
  sanitizeMessageText,
  type MessagePosition,
} from './messaging-rules.js';
import type {
  ConversationItemDto,
  ConversationParticipantDto,
  EditMessageDto,
  ListMessagesQueryDto,
  MarkConversationReadDto,
  MessageItemDto,
  MessageListEnvelopeDto,
  MessagePhotoUrlDto,
  ReadReceiptDto,
  SendMessageDto,
  SendMessagePhotoDto,
} from './messaging.dto.js';

export interface MessagingActor {
  profileId: string;
  roles: string[];
  requestId: string;
}

interface ConversationRow {
  id: string;
  kind: ConversationKind;
  assignmentId: string | null;
  appointmentId: string | null;
  status: ConversationStatus;
  createdAt: Date;
  updatedAt: Date;
  assignment: {
    id: string;
    status: JobAssignmentStatus;
    workerId: string;
    job: {
      title: string;
      partner: {
        ownerId: string;
      };
    };
  } | null;
  appointment: {
    id: string;
    status: AppointmentStatus;
    userId: string;
    professional: {
      displayName: string;
      userId: string | null;
    };
  } | null;
  members: Array<{
    userId: string;
    lastReadMessageId: string | null;
    revokedAt: Date | null;
    user: {
      id: string;
      username: string;
    };
  }>;
  messages: Array<{
    id: string;
    createdAt: Date;
  }>;
}

const conversationInclude = {
  assignment: {
    select: {
      id: true,
      status: true,
      workerId: true,
      job: {
        select: {
          title: true,
          partner: { select: { ownerId: true } },
        },
      },
    },
  },
  appointment: {
    select: {
      id: true,
      status: true,
      userId: true,
      professional: {
        select: { displayName: true, userId: true },
      },
    },
  },
  members: {
    where: { revokedAt: null },
    orderBy: { joinedAt: 'asc' as const },
    select: {
      userId: true,
      lastReadMessageId: true,
      revokedAt: true,
      user: { select: { id: true, username: true } },
    },
  },
  messages: {
    where: { removedAt: null },
    orderBy: [{ createdAt: 'desc' as const }, { id: 'desc' as const }],
    take: 1,
    select: { id: true, createdAt: true },
  },
} satisfies Prisma.ConversationInclude;

function resolveEffectiveStatus(row: {
  status: ConversationStatus;
  assignment: { status: JobAssignmentStatus } | null;
  appointment: { status: AppointmentStatus } | null;
}): ConversationStatus {
  if (row.status === 'CLOSED') return 'CLOSED';
  if (row.assignment) {
    return deriveAssignmentConversationStatus(row.assignment.status);
  }
  if (row.appointment) {
    return deriveAppointmentConversationStatus(row.appointment.status);
  }
  return row.status;
}

function resolveContextTitle(row: ConversationRow): string {
  if (row.assignment) {
    return `Karya: ${row.assignment.job.title}`;
  }
  if (row.appointment) {
    return `Konsultasi: ${row.appointment.professional.displayName}`;
  }
  return 'Percakapan Terkait Tugas';
}

function resolveParticipantRoleLabel(
  row: ConversationRow,
  userId: string,
): string {
  if (row.assignment) {
    if (userId === row.assignment.job.partner.ownerId) return 'Mitra';
    if (userId === row.assignment.workerId) return 'Peserta';
  }
  if (row.appointment) {
    if (userId === row.appointment.professional.userId) return 'Profesional';
    if (userId === row.appointment.userId) return 'Pengguna';
  }
  return 'Peserta';
}

const messageSelect = {
  id: true,
  conversationId: true,
  senderId: true,
  clientMessageId: true,
  bodyCiphertext: true,
  createdAt: true,
  editedAt: true,
  removedAt: true,
  photoMimeType: true,
  sender: { select: { username: true } },
} satisfies Prisma.MessageSelect;

type MessageRow = Prisma.MessageGetPayload<{ select: typeof messageSelect }>;

function toMessageDto(row: MessageRow, viewerId: string): MessageItemDto {
  const photo = !row.removedAt && messagePhotoMetadata(row.photoMimeType);
  return {
    id: row.id,
    conversationId: row.conversationId,
    senderId: row.senderId,
    senderUsername: row.sender.username,
    clientMessageId: row.clientMessageId,
    text: row.removedAt ? '' : decryptMessageBody(row.bodyCiphertext, row.conversationId, row.id),
    isMine: row.senderId === viewerId,
    createdAt: row.createdAt.toISOString(),
    ...(row.removedAt ? { removedAt: row.removedAt.toISOString() } : {}),
    ...(row.editedAt && !row.removedAt ? { editedAt: row.editedAt.toISOString() } : {}),
    ...(photo ? { photo } : {}),
  };
}

@Injectable()
export class MessagingService {
  constructor(
    private readonly database: PrismaService,
    private readonly messagingSocket: MessagingGateway,
    private readonly storage: StorageService,
  ) {}

  private async countUnread(
    conversationId: string,
    viewerId: string,
    lastReadMessageId: string | null,
  ): Promise<number> {
    const client = this.database.getClient();
    if (!lastReadMessageId) {
      return client.message.count({
        where: {
          conversationId,
          removedAt: null,
          senderId: { not: viewerId },
        },
      });
    }
    const anchor = await client.message.findFirst({
      where: {
        id: lastReadMessageId,
        conversationId,
      },
      select: { id: true, createdAt: true },
    });
    if (!anchor) {
      return client.message.count({
        where: {
          conversationId,
          removedAt: null,
          senderId: { not: viewerId },
        },
      });
    }
    return client.message.count({
      where: {
        conversationId,
        removedAt: null,
        senderId: { not: viewerId },
        OR: [
          { createdAt: { gt: anchor.createdAt } },
          { createdAt: anchor.createdAt, id: { gt: anchor.id } },
        ],
      },
    });
  }

  private async toConversationDto(
    row: ConversationRow,
    viewerId: string,
    includePeerRead = false,
  ): Promise<ConversationItemDto> {
    const effectiveStatus = resolveEffectiveStatus(row);
    const selfMember = row.members.find((item) => item.userId === viewerId);
    const unreadCount = await this.countUnread(
      row.id,
      viewerId,
      selfMember?.lastReadMessageId ?? null,
    );
    const participants: ConversationParticipantDto[] = row.members.map(
      (member) => ({
        userId: member.userId,
        username: member.user.username,
        roleLabel: resolveParticipantRoleLabel(row, member.userId),
      }),
    );
    const peerAnchorId = includePeerRead && row.members.find(({ userId }) => userId !== viewerId)?.lastReadMessageId;
    const peerAnchor = peerAnchorId ? await this.database.getClient().message.findFirst({
      where: { id: peerAnchorId, conversationId: row.id },
      select: { id: true, createdAt: true },
    }) : null;
    return {
      id: row.id,
      kind: row.kind,
      assignmentId: row.assignmentId,
      appointmentId: row.appointmentId,
      contextTitle: resolveContextTitle(row),
      status: effectiveStatus,
      canWrite: effectiveStatus === 'OPEN',
      unreadCount,
      lastMessageAt: row.messages[0]?.createdAt.toISOString() ?? null,
      participants,
      ...(peerAnchor ? { peerReadThrough: { messageId: peerAnchor.id, createdAt: peerAnchor.createdAt.toISOString() } } : {}),
      createdAt: row.createdAt.toISOString(),
      updatedAt: row.updatedAt.toISOString(),
    };
  }

  async openForAssignment(
    assignmentId: string,
    actor: MessagingActor,
  ): Promise<ConversationItemDto> {
    return this.withDatabase(async () => {
      const client = this.database.getClient();
      const assignment = await client.jobAssignment.findUnique({
        where: { id: assignmentId },
        select: {
          id: true,
          status: true,
          workerId: true,
          job: {
            select: {
              title: true,
              partner: { select: { ownerId: true } },
            },
          },
        },
      });
      if (!assignment) {
        throw new NotFoundException();
      }
      const partnerOwnerId = assignment.job.partner.ownerId;
      if (
        actor.profileId !== assignment.workerId &&
        actor.profileId !== partnerOwnerId
      ) {
        throw new NotFoundException();
      }

      const liveStatus = deriveAssignmentConversationStatus(assignment.status);
      const memberIds = [...new Set([assignment.workerId, partnerOwnerId])];

      const conversationId = await client.$transaction(async (tx) => {
        const existing = await tx.conversation.findUnique({
          where: { assignmentId: assignment.id },
          select: { id: true, status: true },
        });
        if (existing) {
          if (existing.status !== 'CLOSED' && existing.status !== liveStatus) {
            await tx.conversation.update({
              where: { id: existing.id },
              data: { status: liveStatus },
            });
          }
          for (const memberId of memberIds) {
            await tx.conversationMember.upsert({
              where: {
                conversationId_userId: {
                  conversationId: existing.id,
                  userId: memberId,
                },
              },
              update: { revokedAt: null },
              create: {
                conversationId: existing.id,
                userId: memberId,
              },
            });
          }
          return existing.id;
        }

        const createdId = randomUUID();
        await tx.conversation.create({
          data: {
            id: createdId,
            kind: 'JOB',
            assignmentId: assignment.id,
            status: liveStatus,
            members: {
              create: memberIds.map((userId) => ({ userId })),
            },
          },
        });
        return createdId;
      });

      const loaded = await client.conversation.findUnique({
        where: { id: conversationId },
        include: conversationInclude,
      });
      if (!loaded) {
        throw new NotFoundException();
      }
      return this.toConversationDto(loaded, actor.profileId, true);
    });
  }

  async listConversations(
    actor: MessagingActor,
  ): Promise<ConversationItemDto[]> {
    return this.withDatabase(async () => {
      const client = this.database.getClient();
      const rows = await client.conversation.findMany({
        where: {
          members: {
            some: { userId: actor.profileId, revokedAt: null },
          },
        },
        orderBy: [{ updatedAt: 'desc' }, { id: 'desc' }],
        take: 50,
        include: conversationInclude,
      });
      const result: ConversationItemDto[] = [];
      for (const row of rows) {
        result.push(await this.toConversationDto(row, actor.profileId));
      }
      return result;
    });
  }

  async listMessages(
    conversationId: string,
    query: ListMessagesQueryDto,
    actor: MessagingActor,
  ): Promise<MessageListEnvelopeDto> {
    if (query.cursor && query.before) {
      throw new BadRequestException();
    }
    const limit = query.limit ?? 30;
    const afterCursor = query.cursor ? decodeMessageCursor(query.cursor) : null;
    const beforeCursor = query.before ? decodeMessageCursor(query.before) : null;

    return this.withDatabase(async () => {
      const client = this.database.getClient();
      const membership = await client.conversationMember.findUnique({
        where: {
          conversationId_userId: {
            conversationId,
            userId: actor.profileId,
          },
        },
        select: { revokedAt: true },
      });
      if (!membership || membership.revokedAt !== null) {
        throw new NotFoundException();
      }

      if (afterCursor) {
        const rows = await client.message.findMany({
          where: {
            conversationId,
            OR: [
              { createdAt: { gt: afterCursor.createdAt } },
              { createdAt: afterCursor.createdAt, id: { gt: afterCursor.id } },
            ],
          },
          orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
          take: limit + 1,
          select: messageSelect,
        });
        const hasMore = rows.length > limit;
        const page = hasMore ? rows.slice(0, limit) : rows;
        const last = page[page.length - 1];
        return {
          data: page.map((row) => toMessageDto(row, actor.profileId)),
          meta: {
            hasMore,
            ...(last
              ? { nextCursor: encodeMessageCursor(last.createdAt, last.id) }
              : {}),
          },
        };
      }

      const rows = await client.message.findMany({
        where: {
          conversationId,
          ...(beforeCursor
            ? {
                OR: [
                  { createdAt: { lt: beforeCursor.createdAt } },
                  {
                    createdAt: beforeCursor.createdAt,
                    id: { lt: beforeCursor.id },
                  },
                ],
              }
            : {}),
        },
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        take: limit + 1,
        select: messageSelect,
      });
      const hasMore = rows.length > limit;
      const pageDesc = hasMore ? rows.slice(0, limit) : rows;
      const page = [...pageDesc].reverse();
      const first = page[0];
      const last = page[page.length - 1];
      return {
        data: page.map((row) => toMessageDto(row, actor.profileId)),
        meta: {
          hasMore,
          ...(hasMore && first
            ? { prevCursor: encodeMessageCursor(first.createdAt, first.id) }
            : {}),
          ...(last
            ? { nextCursor: encodeMessageCursor(last.createdAt, last.id) }
            : {}),
        },
      };
    });
  }

  private async findVisibleMessage(
    conversationId: string,
    messageId: string,
    actor: MessagingActor,
  ) {
    const row = await this.database.getClient().message.findFirst({
      where: {
        id: messageId,
        conversationId,
        conversation: { members: { some: { userId: actor.profileId, revokedAt: null } } },
      },
      select: { ...messageSelect, photoObjectKey: true },
    });
    if (!row) throw new NotFoundException();
    return row;
  }

  async getMessage(conversationId: string, messageId: string, actor: MessagingActor): Promise<MessageItemDto> {
    return this.withDatabase(async () =>
      toMessageDto(await this.findVisibleMessage(conversationId, messageId, actor), actor.profileId),
    );
  }

  async getMessagePhoto(conversationId: string, messageId: string, actor: MessagingActor): Promise<MessagePhotoUrlDto> {
    return this.withDatabase(async () => {
      const row = await this.findVisibleMessage(conversationId, messageId, actor);
      if (row.removedAt || !row.photoObjectKey) throw new NotFoundException();
      const ticket = await this.storage.createSignedDownloadUrl(row.photoObjectKey, MESSAGE_PHOTO_URL_TTL_SECONDS);
      return { url: ticket.downloadUrl, expiresIn: ticket.expiresInSeconds };
    });
  }

  private async getConversationForWrite(tx: Prisma.TransactionClient, conversationId: string, actor: MessagingActor) {
    const load = () => tx.conversation.findUnique({
      where: { id: conversationId },
      select: {
        id: true,
        kind: true,
        assignmentId: true,
        appointmentId: true,
        status: true,
        assignment: { select: { status: true, workerId: true } },
        appointment: { select: { status: true } },
        members: { where: { revokedAt: null }, select: { userId: true } },
      },
    });
    const conversation = await load();
    if (!conversation?.members.some(({ userId }) => userId === actor.profileId)) {
      throw new NotFoundException();
    }
    if (typeof tx.$queryRaw !== 'function') return conversation;

    // Lock the context first, matching consultation status transitions.
    if (conversation.assignmentId) {
      await tx.$queryRaw`SELECT id FROM pulih_private.job_assignments WHERE id = ${conversation.assignmentId}::uuid FOR SHARE`;
    } else if (conversation.appointmentId) {
      await tx.$queryRaw`SELECT id FROM pulih_private.appointments WHERE id = ${conversation.appointmentId}::uuid FOR SHARE`;
    }
    await tx.$queryRaw`SELECT id FROM pulih_private.conversations WHERE id = ${conversationId}::uuid FOR UPDATE`;
    await this.lockActiveMembership(tx, conversationId, actor.profileId);
    const locked = await load();
    if (!locked) throw new NotFoundException();
    return locked;
  }

  async changeMessage(
    conversationId: string,
    messageId: string,
    actor: MessagingActor,
    edit?: EditMessageDto,
  ): Promise<MessageItemDto> {
    const text = edit ? sanitizeMessageText(edit.text) : undefined;
    const result = await this.withDatabase(() =>
      this.database.getClient().$transaction(async (tx) => {
        const conversation = await this.getConversationForWrite(tx, conversationId, actor);
        const where = { id: messageId, conversationId, senderId: actor.profileId };
        const select = { ...messageSelect, photoObjectKey: true };
        const row = await tx.message.findFirst({ where, select });
        if (!row) throw new NotFoundException();
        if (resolveEffectiveStatus(conversation) !== 'OPEN') throw new ConflictException();
        if (row.removedAt) {
          if (edit) throw new ConflictException();
          return { row, changed: false };
        }
        if (text !== undefined && text === decryptMessageBody(row.bodyCiphertext, conversationId, messageId)) {
          return { row, changed: false };
        }

        const now = new Date();
        const next = await tx.message.update({
          where: { ...where, removedAt: null },
          data: text === undefined
            ? { removedAt: now, bodyCiphertext: '' }
            : { editedAt: now, bodyCiphertext: encryptMessageBody(text, conversationId, messageId) },
          select,
        });
        await tx.messagingOutbox.create({ data: { id: randomUUID(), conversationId, messageId, eventType: 'MESSAGE_CHANGED' } });
        await tx.auditLog.create({ data: {
          actorId: actor.profileId,
          action: edit ? 'MESSAGING_MESSAGE_EDITED' : 'MESSAGING_MESSAGE_RETRACTED',
          entityType: 'message',
          entityId: messageId,
          requestId: actor.requestId,
          metadata: { conversationId, kind: conversation.kind },
          occurredAt: now,
        } });
        return { row: next, changed: true };
      }, { timeout: 15_000 }),
    );
    if (result.changed) {
      await this.messagingSocket.publishPending(conversationId).catch(() => undefined);
    }
    const photoObjectKey = result.row.photoObjectKey;
    if (result.row.removedAt && photoObjectKey) {
      // Keep the key on the hidden tombstone so a retry can finish a failed removal.
      await this.storage.removePrivateObject(photoObjectKey).then(() =>
        this.database.getClient().message.updateMany({
          where: { id: messageId, photoObjectKey, removedAt: { not: null } },
          data: { photoObjectKey: null, photoMimeType: null },
        }),
      ).catch(() => undefined);
    }
    return toMessageDto(result.row, actor.profileId);
  }

  sendMessage(conversationId: string, input: SendMessageDto, actor: MessagingActor): Promise<MessageItemDto> {
    return this.createMessage(conversationId, input, sanitizeMessageText(input.text), actor);
  }

  sendMessagePhoto(
    conversationId: string,
    input: SendMessagePhotoDto,
    file: { buffer: Buffer; mimetype: string } | undefined,
    actor: MessagingActor,
  ): Promise<MessageItemDto> {
    if (!file || file.buffer.length > MAX_MESSAGE_PHOTO_BYTES || !karyaImageMatchesMime(file.buffer, file.mimetype)) {
      throw new UnprocessableEntityException();
    }
    const text = input.text?.trim() ? sanitizeMessageText(input.text) : '';
    return this.createMessage(conversationId, input, text, actor, file);
  }

  private async createMessage(
    conversationId: string,
    input: SendMessagePhotoDto,
    sanitizedText: string,
    actor: MessagingActor,
    photo?: { buffer: Buffer; mimetype: string },
  ): Promise<MessageItemDto> {
    const clientMessageId = input.clientMessageId.toLowerCase();
    const messageId = randomUUID();
    let uploadedKey: string | undefined;

    const result = await this.withDatabase(() =>
      this.database.getClient().$transaction(async (tx) => {
        const conversation = await this.getConversationForWrite(tx, conversationId, actor);
        if (photo && conversation.kind !== 'JOB') throw new NotFoundException();

        const existing = await tx.message.findUnique({
          where: {
            conversationId_senderId_clientMessageId: {
              conversationId,
              senderId: actor.profileId,
              clientMessageId,
            },
          },
          select: messageSelect,
        });
        if (existing) {
          return { dto: toMessageDto(existing, actor.profileId), fresh: false };
        }

        const effectiveStatus = resolveEffectiveStatus(conversation);
        if (effectiveStatus !== 'OPEN') {
          throw new ConflictException();
        }

        const now = new Date();
        const windowStart = new Date(
          now.getTime() - MESSAGE_RATE_LIMIT_WINDOW_MS,
        );
        const recentCount = await tx.message.count({
          where: {
            conversationId,
            senderId: actor.profileId,
            createdAt: { gte: windowStart },
          },
        });
        if (recentCount >= MESSAGE_RATE_LIMIT_MAX) {
          throw new TooManyRequestsException(60);
        }

        const bodyCiphertext = encryptMessageBody(
          sanitizedText,
          conversationId,
          messageId,
        );
        if (photo) {
          const extension = photo.mimetype === 'image/png' ? 'png' : 'jpg';
          uploadedKey = `messaging/job/${conversation.id}/${messageId}.${extension}`;
          await this.storage.storeKaryaImage(uploadedKey, photo.buffer, photo.mimetype);
        }
        const created = await tx.message.create({
          data: {
            id: messageId,
            conversationId,
            senderId: actor.profileId,
            clientMessageId,
            bodyCiphertext,
            ...(photo ? { photoObjectKey: uploadedKey, photoMimeType: photo.mimetype } : {}),
            createdAt: now,
          },
          select: messageSelect,
        });
        await tx.messagingOutbox.create({
          data: {
            id: randomUUID(),
            conversationId,
            messageId,
            eventType: 'MESSAGE_NEW',
          },
        });
        await tx.conversation.update({
          where: { id: conversationId },
          data: { updatedAt: now },
        });
        await this.advanceMemberReadAnchor(tx, conversationId, actor.profileId, {
          id: created.id,
          createdAt: created.createdAt,
        });
        await tx.auditLog.create({
          data: {
            actorId: actor.profileId,
            action: 'MESSAGING_MESSAGE_SENT',
            entityType: 'message',
            entityId: messageId,
            requestId: actor.requestId,
            metadata: {
              conversationId,
              kind: conversation.kind,
            },
            occurredAt: now,
          },
        });
        for (const member of conversation.members) {
          if (member.userId === actor.profileId) continue;
          const actionHref =
            conversation.kind === 'JOB' && conversation.assignmentId
              ? member.userId === conversation.assignment?.workerId
                ? `/karya/saya/${conversation.assignmentId}`
                : '/partner'
              : '/konsultasi';
          await emitNeutralNotification(tx, {
            recipientId: member.userId,
            type: 'MESSAGE_RECEIVED',
            entityId: conversationId,
            actionHref,
            now,
          });
        }
        return { dto: toMessageDto(created, actor.profileId), fresh: true };
      }, { timeout: 15_000 }),
    ).catch(async (error: unknown) => {
      const key = uploadedKey;
      if (key) {
        // Confirm rollback before removing the file if the commit response was lost.
        await this.database.getClient().message.findFirst({
          where: { id: messageId, conversationId }, select: { id: true },
        }).then((saved) => saved ? undefined : this.storage.removePrivateObject(key))
          .catch(() => undefined);
      }
      throw error;
    });

    // The message is already committed. A socket or outbox read failure must
    // never turn a saved message into a 5xx for the sender.
    if (result.fresh) {
      await this.messagingSocket
        .publishPending(conversationId)
        .catch(() => undefined);
    }
    return result.dto;
  }

  private async lockActiveMembership(
    tx: Prisma.TransactionClient,
    conversationId: string,
    userId: string,
  ): Promise<{ lastReadMessageId: string | null }> {
    const rawExecutor = (
      tx as unknown as {
        $queryRaw?: <R = unknown>(
          query: TemplateStringsArray,
          ...values: unknown[]
        ) => Promise<R>;
      }
    ).$queryRaw;
    if (typeof rawExecutor === 'function') {
      const rows = await tx.$queryRaw<
        Array<{
          last_read_message_id: string | null;
          revoked_at: Date | null;
        }>
      >`
        SELECT last_read_message_id, revoked_at
        FROM pulih_private.conversation_members
        WHERE conversation_id = ${conversationId}::uuid
          AND user_id = ${userId}::uuid
        FOR UPDATE
      `;
      const row = rows[0];
      if (!row || row.revoked_at !== null) {
        throw new NotFoundException();
      }
      return { lastReadMessageId: row.last_read_message_id };
    }

    const membership = await tx.conversationMember.findUnique({
      where: {
        conversationId_userId: { conversationId, userId },
      },
      select: { lastReadMessageId: true, revokedAt: true },
    });
    if (!membership || membership.revokedAt !== null) {
      throw new NotFoundException();
    }
    return { lastReadMessageId: membership.lastReadMessageId };
  }

  private async advanceMemberReadAnchor(
    tx: Prisma.TransactionClient,
    conversationId: string,
    userId: string,
    target: MessagePosition,
  ): Promise<{ effectiveMessageId: string; advanced: boolean }> {
    const membership = await this.lockActiveMembership(tx, conversationId, userId);

    if (membership.lastReadMessageId === target.id) {
      return { effectiveMessageId: target.id, advanced: false };
    }

    if (membership.lastReadMessageId !== null) {
      const currentAnchor = await tx.message.findFirst({
        where: {
          id: membership.lastReadMessageId,
          conversationId,
        },
        select: { id: true, createdAt: true },
      });
      if (currentAnchor && !isMessagePositionAfter(target, currentAnchor)) {
        return { effectiveMessageId: currentAnchor.id, advanced: false };
      }
    }

    await tx.conversationMember.update({
      where: {
        conversationId_userId: { conversationId, userId },
      },
      data: { lastReadMessageId: target.id },
    });

    return { effectiveMessageId: target.id, advanced: true };
  }

  async markRead(
    conversationId: string,
    input: MarkConversationReadDto,
    actor: MessagingActor,
  ): Promise<ReadReceiptDto> {
    const now = new Date();
    const result = await this.withDatabase(() =>
      this.database.getClient().$transaction(async (tx) => {
        await this.lockActiveMembership(tx, conversationId, actor.profileId);

        const target = await tx.message.findFirst({
          where: {
            id: input.lastReadMessageId,
            conversationId,
          },
          select: { id: true, createdAt: true },
        });
        if (!target) {
          throw new NotFoundException();
        }

        const { effectiveMessageId, advanced } =
          await this.advanceMemberReadAnchor(
            tx,
            conversationId,
            actor.profileId,
            target,
          );

        return {
          dto: {
            conversationId,
            lastReadMessageId: effectiveMessageId,
            markedAt: now.toISOString(),
          },
          advanced,
        };
      }),
    );

    // Only emit live read hints when the authoritative anchor moved forward;
    // stale or duplicate requests must never broadcast backward movement.
    if (result.advanced) {
      this.messagingSocket.emitRead({
        conversationId,
        userId: actor.profileId,
        lastReadMessageId: result.dto.lastReadMessageId,
        readAt: new Date(result.dto.markedAt),
      });
    }

    return result.dto;
  }

  private async withDatabase<T>(action: () => Promise<T>): Promise<T> {
    try {
      return await action();
    } catch (error) {
      if (error instanceof HttpException) throw error;
      if (
        typeof error === 'object' &&
        error !== null &&
        'code' in error &&
        (error as { code?: string }).code === 'P2002'
      ) {
        throw new ConflictException();
      }
      throw new ServiceUnavailableException();
    }
  }
}
