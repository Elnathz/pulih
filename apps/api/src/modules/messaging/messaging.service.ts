import { randomUUID } from 'node:crypto';
import {
  BadRequestException,
  ConflictException,
  HttpException,
  Injectable,
  NotFoundException,
  ServiceUnavailableException,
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
import { emitNeutralNotification } from '../notifications/notifications-rules.js';
import { MessagingGateway } from './messaging.gateway.js';
import {
  MESSAGE_RATE_LIMIT_MAX,
  MESSAGE_RATE_LIMIT_WINDOW_MS,
  decodeMessageCursor,
  decryptMessageBody,
  deriveAppointmentConversationStatus,
  deriveAssignmentConversationStatus,
  encodeMessageCursor,
  encryptMessageBody,
  isMessagePositionAfter,
  sanitizeMessageText,
  type MessagePosition,
} from './messaging-rules.js';
import type {
  ConversationItemDto,
  ConversationParticipantDto,
  ListMessagesQueryDto,
  MarkConversationReadDto,
  MessageItemDto,
  MessageListEnvelopeDto,
  ReadReceiptDto,
  SendMessageDto,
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

function toMessageDto(
  row: {
    id: string;
    conversationId: string;
    senderId: string;
    clientMessageId: string;
    bodyCiphertext: string;
    createdAt: Date;
    sender: { username: string };
  },
  viewerId: string,
): MessageItemDto {
  return {
    id: row.id,
    conversationId: row.conversationId,
    senderId: row.senderId,
    senderUsername: row.sender.username,
    clientMessageId: row.clientMessageId,
    text: decryptMessageBody(row.bodyCiphertext, row.conversationId, row.id),
    isMine: row.senderId === viewerId,
    createdAt: row.createdAt.toISOString(),
  };
}

@Injectable()
export class MessagingService {
  constructor(
    private readonly database: PrismaService,
    private readonly messagingSocket: MessagingGateway,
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
        removedAt: null,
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
      return this.toConversationDto(loaded, actor.profileId);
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
            removedAt: null,
            OR: [
              { createdAt: { gt: afterCursor.createdAt } },
              { createdAt: afterCursor.createdAt, id: { gt: afterCursor.id } },
            ],
          },
          orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
          take: limit + 1,
          select: {
            id: true,
            conversationId: true,
            senderId: true,
            clientMessageId: true,
            bodyCiphertext: true,
            createdAt: true,
            sender: { select: { username: true } },
          },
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
          removedAt: null,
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
        select: {
          id: true,
          conversationId: true,
          senderId: true,
          clientMessageId: true,
          bodyCiphertext: true,
          createdAt: true,
          sender: { select: { username: true } },
        },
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

  async sendMessage(
    conversationId: string,
    input: SendMessageDto,
    actor: MessagingActor,
  ): Promise<MessageItemDto> {
    const sanitizedText = sanitizeMessageText(input.text);
    const clientMessageId = input.clientMessageId.toLowerCase();
    const now = new Date();

    const result = await this.withDatabase(() =>
      this.database.getClient().$transaction(async (tx) => {
        const conversation = await tx.conversation.findUnique({
          where: { id: conversationId },
          select: {
            id: true,
            kind: true,
            assignmentId: true,
            status: true,
            assignment: { select: { status: true, workerId: true } },
            appointment: { select: { status: true } },
            members: {
              where: { revokedAt: null },
              select: { userId: true },
            },
          },
        });
        if (
          !conversation ||
          !conversation.members.some((m) => m.userId === actor.profileId)
        ) {
          throw new NotFoundException();
        }

        const existing = await tx.message.findUnique({
          where: {
            conversationId_senderId_clientMessageId: {
              conversationId,
              senderId: actor.profileId,
              clientMessageId,
            },
          },
          select: {
            id: true,
            conversationId: true,
            senderId: true,
            clientMessageId: true,
            bodyCiphertext: true,
            createdAt: true,
            removedAt: true,
            sender: { select: { username: true } },
          },
        });
        if (existing && existing.removedAt === null) {
          return { dto: toMessageDto(existing, actor.profileId), fresh: false };
        }

        const effectiveStatus = resolveEffectiveStatus(conversation);
        if (effectiveStatus !== 'OPEN') {
          if (conversation.status !== effectiveStatus) {
            await tx.conversation.update({
              where: { id: conversationId },
              data: { status: effectiveStatus },
            });
          }
          throw new ConflictException();
        }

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

        const messageId = randomUUID();
        const bodyCiphertext = encryptMessageBody(
          sanitizedText,
          conversationId,
          messageId,
        );
        const created = await tx.message.create({
          data: {
            id: messageId,
            conversationId,
            senderId: actor.profileId,
            clientMessageId,
            bodyCiphertext,
            createdAt: now,
          },
          select: {
            id: true,
            conversationId: true,
            senderId: true,
            clientMessageId: true,
            bodyCiphertext: true,
            createdAt: true,
            sender: { select: { username: true } },
          },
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
      }),
    );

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
          removedAt: null,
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
            removedAt: null,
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
