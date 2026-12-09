import {
  HttpException,
  Injectable,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';
import type { Prisma } from '../../generated/prisma/client.js';
import type { NotificationType } from '../../generated/prisma/enums.js';
import { PrismaService } from '../database/prisma.service.js';
import {
  decodeNotificationCursor,
  encodeNotificationCursor,
} from './notifications-rules.js';
import type {
  ListNotificationsQueryDto,
  NotificationItemDto,
  NotificationListEnvelopeDto,
  NotificationReadAllDto,
} from './notifications.dto.js';

export interface NotificationActor {
  profileId: string;
  roles: string[];
  requestId: string;
}

function toNotificationDto(row: {
  id: string;
  type: NotificationType;
  entityType: string;
  entityId: string | null;
  title: string;
  body: string;
  actionHref: string | null;
  readAt: Date | null;
  createdAt: Date;
}): NotificationItemDto {
  return {
    id: row.id,
    type: row.type,
    entityType: row.entityType,
    entityId: row.entityId,
    title: row.title,
    body: row.body,
    actionHref: row.actionHref,
    readAt: row.readAt ? row.readAt.toISOString() : null,
    createdAt: row.createdAt.toISOString(),
  };
}

@Injectable()
export class NotificationsService {
  constructor(private readonly database: PrismaService) {}

  async list(
    query: ListNotificationsQueryDto,
    actor: NotificationActor,
  ): Promise<NotificationListEnvelopeDto> {
    const limit = query.limit ?? 20;
    const cursor = query.cursor ? decodeNotificationCursor(query.cursor) : null;

    return this.withDatabase(async () => {
      const client = this.database.getClient();
      const where: Prisma.NotificationWhereInput = {
        recipientId: actor.profileId,
        ...(query.unreadOnly ? { readAt: null } : {}),
        ...(cursor
          ? {
              OR: [
                { createdAt: { lt: cursor.createdAt } },
                { createdAt: cursor.createdAt, id: { lt: cursor.id } },
              ],
            }
          : {}),
      };

      const [rows, unreadCount] = await Promise.all([
        client.notification.findMany({
          where,
          orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
          take: limit + 1,
        }),
        client.notification.count({
          where: { recipientId: actor.profileId, readAt: null },
        }),
      ]);

      const hasMore = rows.length > limit;
      const page = hasMore ? rows.slice(0, limit) : rows;
      const last = page[page.length - 1];

      return {
        data: page.map(toNotificationDto),
        meta: {
          unreadCount,
          hasMore,
          ...(hasMore && last
            ? { nextCursor: encodeNotificationCursor(last.createdAt, last.id) }
            : {}),
        },
      };
    });
  }

  async markRead(
    id: string,
    actor: NotificationActor,
  ): Promise<NotificationItemDto> {
    return this.withDatabase(async () => {
      const client = this.database.getClient();
      const existing = await client.notification.findFirst({
        where: { id, recipientId: actor.profileId },
      });
      if (!existing) {
        throw new NotFoundException();
      }
      if (existing.readAt !== null) {
        return toNotificationDto(existing);
      }
      const updated = await client.notification.update({
        where: { id: existing.id },
        data: { readAt: new Date() },
      });
      return toNotificationDto(updated);
    });
  }

  async markAllRead(actor: NotificationActor): Promise<NotificationReadAllDto> {
    return this.withDatabase(async () => {
      const now = new Date();
      const result = await this.database.getClient().notification.updateMany({
        where: { recipientId: actor.profileId, readAt: null },
        data: { readAt: now },
      });
      return {
        markedCount: result.count,
        markedAt: now.toISOString(),
      };
    });
  }

  private async withDatabase<T>(action: () => Promise<T>): Promise<T> {
    try {
      return await action();
    } catch (error) {
      if (error instanceof HttpException) throw error;
      throw new ServiceUnavailableException();
    }
  }
}
