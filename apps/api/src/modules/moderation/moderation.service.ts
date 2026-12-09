import { randomUUID } from 'node:crypto';
import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  HttpException,
  Injectable,
  NotFoundException,
  ServiceUnavailableException,
  UnprocessableEntityException,
} from '@nestjs/common';
import type { Prisma } from '../../generated/prisma/client.js';
import type {
  ContentStatus,
  ModerationDecision,
  ModerationTargetType,
  ReportStatus,
} from '../../generated/prisma/enums.js';
import {
  communityRequestHash,
  decodeCommunityCursor,
  decryptReportNote,
  encodeCommunityCursor,
} from '../community/community-text.js';
import { PrismaService } from '../database/prisma.service.js';
import {
  moderationAuditEntityTypes,
  type CommunityWriteFlagDto,
  type CreateSanctionDto,
  type DismissReportDto,
  type ModerationAuditListEnvelopeDto,
  type ModerationAuditQueryDto,
  type ModerationDecisionDto,
  type ModerationDecisionResultDto,
  type ModerationQueueEnvelopeDto,
  type ModerationQueueItemDto,
  type ModerationQueueQueryDto,
  type ReportDismissResultDto,
  type RevokeSanctionDto,
  type SanctionItemDto,
  type SanctionListEnvelopeDto,
  type SanctionsQueryDto,
  type UpdateCommunityWriteFlagDto,
} from './moderation.dto.js';

const writeFlagKey = 'community_write_enabled';
const writeFlagEnv = 'default';
const idempotencyLifetime = 86_400_000;
const contentStatuses = new Set<string>(['PENDING', 'APPROVED', 'REJECTED', 'REMOVED']);
const reportStatuses = new Set<string>(['OPEN', 'RESOLVED', 'DISMISSED']);

export interface ModerationActor {
  profileId: string;
  roles: string[];
  requestId: string;
}

interface LockedContentRow {
  id: string;
  author_id: string;
  status: ContentStatus;
}

interface LockedReportRow {
  id: string;
  post_id: string | null;
  comment_id: string | null;
  status: ReportStatus;
  target_author_id?: string | null;
}

interface LockedSanctionRow {
  id: string;
  user_id: string;
  action: 'WARN' | 'SUSPEND';
  revoked_at: Date | null;
}

interface LockedFlagRow {
  id: string;
  enabled: boolean;
  updated_at: Date;
}

function nextContentStatus(
  current: ContentStatus,
  decision: ModerationDecision,
): ContentStatus | null {
  switch (decision) {
    case 'APPROVE':
      return current === 'PENDING' ? 'APPROVED' : null;
    case 'HOLD':
      return current === 'PENDING' ? 'PENDING' : null;
    case 'REJECT':
      return current === 'PENDING' ? 'REJECTED' : null;
    case 'REMOVE':
      return current === 'PENDING' || current === 'APPROVED' ? 'REMOVED' : null;
  }
}

function toSanctionDto(row: {
  id: string;
  userId: string;
  issuedBy: string | null;
  revokedBy: string | null;
  action: 'WARN' | 'SUSPEND';
  reasonCode: string;
  startsAt: Date;
  endsAt: Date | null;
  revokedAt: Date | null;
  createdAt: Date;
  user: { username: string };
}): SanctionItemDto {
  return {
    id: row.id,
    userId: row.userId,
    username: row.user.username,
    action: row.action,
    reasonCode: row.reasonCode,
    issuedBy: row.issuedBy,
    revokedBy: row.revokedBy,
    startsAt: row.startsAt.toISOString(),
    endsAt: row.endsAt ? row.endsAt.toISOString() : null,
    revokedAt: row.revokedAt ? row.revokedAt.toISOString() : null,
    createdAt: row.createdAt.toISOString(),
  };
}

@Injectable()
export class ModerationService {
  constructor(private readonly database: PrismaService) {}

  async listQueue(
    query: ModerationQueueQueryDto,
  ): Promise<ModerationQueueEnvelopeDto> {
    const cursor = query.cursor ? decodeCommunityCursor(query.cursor) : null;
    return this.withDatabase(async () => {
      const client = this.database.getClient();

      if (query.scope === 'POST') {
        const status = this.resolveContentStatus(query.status, 'PENDING');
        const rows = await client.post.findMany({
          where: {
            status,
            ...(cursor
              ? {
                  OR: [
                    { createdAt: { gt: cursor.createdAt } },
                    { createdAt: cursor.createdAt, id: { gt: cursor.id } },
                  ],
                }
              : {}),
          },
          select: {
            id: true,
            authorId: true,
            category: true,
            body: true,
            status: true,
            revision: true,
            createdAt: true,
            updatedAt: true,
            author: { select: { username: true } },
            circle: { select: { id: true, slug: true, title: true } },
          },
          orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
          take: query.limit + 1,
        });
        const hasMore = rows.length > query.limit;
        const page = hasMore ? rows.slice(0, query.limit) : rows;
        const last = page[page.length - 1];
        return {
          data: page.map<ModerationQueueItemDto>((row) => ({
            scope: 'POST',
            id: row.id,
            postId: row.id,
            status: row.status,
            category: row.category,
            circle: row.circle
              ? { id: row.circle.id, slug: row.circle.slug, title: row.circle.title }
              : null,
            body: row.body,
            revision: row.revision,
            authorId: row.authorId,
            authorUsername: row.author.username,
            createdAt: row.createdAt.toISOString(),
            updatedAt: row.updatedAt.toISOString(),
          })),
          ...(hasMore && last
            ? { meta: { nextCursor: encodeCommunityCursor(last) } }
            : {}),
        };
      }

      if (query.scope === 'COMMENT') {
        const status = this.resolveContentStatus(query.status, 'PENDING');
        const rows = await client.comment.findMany({
          where: {
            status,
            ...(cursor
              ? {
                  OR: [
                    { createdAt: { gt: cursor.createdAt } },
                    { createdAt: cursor.createdAt, id: { gt: cursor.id } },
                  ],
                }
              : {}),
          },
          select: {
            id: true,
            postId: true,
            authorId: true,
            parentId: true,
            body: true,
            status: true,
            createdAt: true,
            updatedAt: true,
            author: { select: { username: true } },
            post: {
              select: {
                id: true,
                authorId: true,
                body: true,
                status: true,
                author: { select: { username: true } },
              },
            },
            parent: {
              select: {
                id: true,
                body: true,
                author: { select: { username: true } },
              },
            },
          },
          orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
          take: query.limit + 1,
        });
        const hasMore = rows.length > query.limit;
        const page = hasMore ? rows.slice(0, query.limit) : rows;
        const last = page[page.length - 1];
        return {
          data: page.map<ModerationQueueItemDto>((row) => ({
            scope: 'COMMENT',
            id: row.id,
            commentId: row.id,
            postId: row.postId,
            parentId: row.parentId,
            status: row.status,
            body: row.body,
            authorId: row.authorId,
            authorUsername: row.author.username,
            targetType: 'POST',
            targetId: row.post.id,
            targetStatus: row.post.status,
            targetBody: row.post.body,
            targetAuthorId: row.post.authorId,
            targetAuthorUsername: row.post.author.username,
            parentBody: row.parent?.body ?? null,
            parentAuthorUsername: row.parent?.author.username ?? null,
            createdAt: row.createdAt.toISOString(),
            updatedAt: row.updatedAt.toISOString(),
          })),
          ...(hasMore && last
            ? { meta: { nextCursor: encodeCommunityCursor(last) } }
            : {}),
        };
      }

      const status = this.resolveReportStatus(query.status, 'OPEN');
      const rows = await client.contentReport.findMany({
        where: {
          status,
          ...(cursor
            ? {
                OR: [
                  { createdAt: { gt: cursor.createdAt } },
                  { createdAt: cursor.createdAt, id: { gt: cursor.id } },
                ],
              }
            : {}),
        },
        select: {
          id: true,
          reporterId: true,
          postId: true,
          commentId: true,
          reasonCode: true,
          noteCiphertext: true,
          status: true,
          createdAt: true,
          updatedAt: true,
          post: {
            select: {
              id: true,
              authorId: true,
              body: true,
              status: true,
              author: { select: { username: true } },
            },
          },
          comment: {
            select: {
              id: true,
              postId: true,
              authorId: true,
              body: true,
              status: true,
              author: { select: { username: true } },
            },
          },
        },
        orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
        take: query.limit + 1,
      });

      const hasMore = rows.length > query.limit;
      const page = hasMore ? rows.slice(0, query.limit) : rows;
      const last = page[page.length - 1];
      return {
        data: page.map<ModerationQueueItemDto>((row) => {
          const isPost = row.post !== null;
          const target = row.post ?? row.comment;
          const reporterNote = row.noteCiphertext
            ? decryptReportNote(row.noteCiphertext, row.reporterId, row.id)
            : null;
          // Reporter identity (reporterId) is strictly used for decryption AAD and never exposed.
          return {
            scope: 'REPORT',
            id: row.id,
            status: row.status,
            reasonCode: row.reasonCode,
            reporterNote,
            targetType: isPost ? 'POST' : 'COMMENT',
            targetId: target ? target.id : (row.postId ?? row.commentId),
            targetStatus: target ? target.status : null,
            targetBody: target ? target.body : null,
            targetAuthorId: target ? target.authorId : null,
            targetAuthorUsername: target ? target.author.username : null,
            postId: row.postId ?? row.comment?.postId ?? null,
            commentId: row.commentId,
            createdAt: row.createdAt.toISOString(),
            updatedAt: row.updatedAt.toISOString(),
          };
        }),
        ...(hasMore && last
          ? { meta: { nextCursor: encodeCommunityCursor(last) } }
          : {}),
      };
    });
  }

  async decideCase(
    targetId: string,
    input: ModerationDecisionDto,
    actor: ModerationActor,
    key: string,
  ): Promise<ModerationDecisionResultDto> {
    const trimmedNote = input.note?.trim() || null;
    const operation = 'moderation_decision';
    const requestHash = communityRequestHash(operation, {
      targetId,
      targetType: input.targetType,
      decision: input.decision,
      reasonCode: input.reasonCode,
      note: trimmedNote,
      reportId: input.reportId ?? null,
    });

    return this.withDatabase(() =>
      this.database.getClient().$transaction(async (tx) => {
        const now = new Date();
        const replay = await this.findIdempotentReplay(
          tx,
          actor.profileId,
          key,
          operation,
          requestHash,
          now,
        );
        if (replay) {
          const existing = await tx.moderationAction.findUnique({
            where: { id: replay.resourceId },
          });
          if (!existing) throw new ConflictException();
          const replayAudit = await tx.auditLog.findFirst({
            where: {
              entityType: input.targetType === 'POST' ? 'post' : 'comment',
              entityId: targetId,
              action: `MODERATION_${existing.decision}`,
            },
            orderBy: [{ occurredAt: 'desc' }],
          });
          const auditMeta =
            replayAudit?.metadata &&
            typeof replayAudit.metadata === 'object' &&
            !Array.isArray(replayAudit.metadata)
              ? (replayAudit.metadata as Record<string, unknown>)
              : {};
          const currentTarget = await this.readTargetStatus(
            tx,
            input.targetType,
            targetId,
          );
          const fallbackNew =
            nextContentStatus('PENDING', existing.decision) ??
            currentTarget ??
            'PENDING';
          return {
            actionId: existing.id,
            targetType: existing.targetType,
            targetId: existing.targetId,
            decision: existing.decision,
            previousStatus:
              typeof auditMeta.oldStatus === 'string' &&
              contentStatuses.has(auditMeta.oldStatus)
                ? (auditMeta.oldStatus as ContentStatus)
                : 'PENDING',
            newStatus:
              typeof auditMeta.newStatus === 'string' &&
              contentStatuses.has(auditMeta.newStatus)
                ? (auditMeta.newStatus as ContentStatus)
                : fallbackNew,
            reasonCode: existing.reasonCode,
            resolvedReportsCount:
              typeof auditMeta.resolvedReportsCount === 'number'
                ? auditMeta.resolvedReportsCount
                : 0,
            createdAt: existing.createdAt.toISOString(),
          };
        }

        const locked = await this.lockTarget(tx, input.targetType, targetId);
        if (!locked) throw new NotFoundException();
        if (locked.author_id === actor.profileId) {
          throw new ForbiddenException();
        }

        const nextStatus = nextContentStatus(locked.status, input.decision);
        if (!nextStatus) {
          throw new ConflictException();
        }

        if (input.reportId) {
          const reportRows = await tx.$queryRaw<LockedReportRow[]>`
            SELECT id, post_id, comment_id, status
            FROM pulih_private.content_reports
            WHERE id = ${input.reportId}::uuid
            FOR UPDATE
          `;
          const report = reportRows[0];
          if (!report) throw new NotFoundException();
          const matchesTarget =
            (input.targetType === 'POST' && report.post_id === targetId) ||
            (input.targetType === 'COMMENT' && report.comment_id === targetId);
          if (!matchesTarget) {
            throw new UnprocessableEntityException();
          }
        }

        if (nextStatus !== locked.status) {
          if (input.targetType === 'POST') {
            await tx.post.update({
              where: { id: targetId },
              data: { status: nextStatus },
            });
          } else {
            await tx.comment.update({
              where: { id: targetId },
              data: { status: nextStatus },
            });
          }
        }

        let resolvedReportsCount = 0;
        if (input.decision === 'REJECT' || input.decision === 'REMOVE') {
          const updatedReports = await tx.contentReport.updateMany({
            where: {
              status: 'OPEN',
              ...(input.targetType === 'POST'
                ? { postId: targetId }
                : { commentId: targetId }),
            },
            data: { status: 'RESOLVED' },
          });
          resolvedReportsCount = updatedReports.count;
        }

        const actionId = randomUUID();
        const createdAction = await tx.moderationAction.create({
          data: {
            id: actionId,
            moderatorId: actor.profileId,
            reportId: input.reportId ?? null,
            targetType: input.targetType,
            targetId,
            decision: input.decision,
            reasonCode: input.reasonCode,
            note: trimmedNote,
          },
        });

        await tx.idempotencyKey.create({
          data: {
            userId: actor.profileId,
            key,
            operation,
            requestHash,
            resourceId: actionId,
            resultStatus: 201,
            expiresAt: new Date(now.getTime() + idempotencyLifetime),
          },
        });

        await tx.auditLog.create({
          data: {
            actorId: actor.profileId,
            action: `MODERATION_${input.decision}`,
            entityType: input.targetType === 'POST' ? 'post' : 'comment',
            entityId: targetId,
            requestId: actor.requestId,
            metadata: {
              actionId,
              targetType: input.targetType,
              decision: input.decision,
              oldStatus: locked.status,
              newStatus: nextStatus,
              reasonCode: input.reasonCode,
              resolvedReportsCount,
            },
            occurredAt: now,
          },
        });

        return {
          actionId: createdAction.id,
          targetType: input.targetType,
          targetId,
          decision: input.decision,
          previousStatus: locked.status,
          newStatus: nextStatus,
          reasonCode: input.reasonCode,
          resolvedReportsCount,
          createdAt: createdAction.createdAt.toISOString(),
        };
      }),
    );
  }

  async dismissReport(
    reportId: string,
    input: DismissReportDto,
    actor: ModerationActor,
    key: string,
  ): Promise<ReportDismissResultDto> {
    const trimmedNote = input.note?.trim() || null;
    const operation = 'moderation_dismiss_report';
    const requestHash = communityRequestHash(operation, {
      reportId,
      reasonCode: input.reasonCode,
      note: trimmedNote,
    });

    return this.withDatabase(() =>
      this.database.getClient().$transaction(async (tx) => {
        const now = new Date();
        const replay = await this.findIdempotentReplay(
          tx,
          actor.profileId,
          key,
          operation,
          requestHash,
          now,
        );
        if (replay) {
          const existing = await tx.contentReport.findUnique({
            where: { id: replay.resourceId },
          });
          if (!existing) throw new ConflictException();
          return {
            id: existing.id,
            status: existing.status,
            updatedAt: existing.updatedAt.toISOString(),
          };
        }

        const rows = await tx.$queryRaw<LockedReportRow[]>`
          SELECT
            r.id,
            r.post_id,
            r.comment_id,
            r.status,
            COALESCE(p.author_id, c.author_id) AS target_author_id
          FROM pulih_private.content_reports r
          LEFT JOIN pulih_private.posts p ON p.id = r.post_id
          LEFT JOIN pulih_private.comments c ON c.id = r.comment_id
          WHERE r.id = ${reportId}::uuid
          FOR UPDATE OF r
        `;
        const locked = rows[0];
        if (!locked) throw new NotFoundException();
        if (locked.target_author_id === actor.profileId) {
          throw new ForbiddenException();
        }
        if (locked.status !== 'OPEN') throw new ConflictException();

        const updated = await tx.contentReport.update({
          where: { id: reportId },
          data: { status: 'DISMISSED' },
        });

        await tx.idempotencyKey.create({
          data: {
            userId: actor.profileId,
            key,
            operation,
            requestHash,
            resourceId: reportId,
            resultStatus: 201,
            expiresAt: new Date(now.getTime() + idempotencyLifetime),
          },
        });

        await tx.auditLog.create({
          data: {
            actorId: actor.profileId,
            action: 'CONTENT_REPORT_DISMISSED',
            entityType: 'content_report',
            entityId: reportId,
            requestId: actor.requestId,
            metadata: {
              oldStatus: locked.status,
              newStatus: 'DISMISSED',
              reasonCode: input.reasonCode,
            },
            occurredAt: now,
          },
        });

        return {
          id: updated.id,
          status: updated.status,
          updatedAt: updated.updatedAt.toISOString(),
        };
      }),
    );
  }

  async listSanctions(
    query: SanctionsQueryDto,
  ): Promise<SanctionListEnvelopeDto> {
    const cursor = query.cursor ? decodeCommunityCursor(query.cursor) : null;
    return this.withDatabase(async () => {
      const client = this.database.getClient();
      const now = new Date();
      const where: Prisma.SanctionWhereInput = {
        ...(query.userId ? { userId: query.userId } : {}),
        ...(query.activeOnly
          ? {
              revokedAt: null,
              startsAt: { lte: now },
              OR: [{ endsAt: null }, { endsAt: { gt: now } }],
            }
          : {}),
        ...(cursor
          ? {
              AND: [
                {
                  OR: [
                    { createdAt: { lt: cursor.createdAt } },
                    { createdAt: cursor.createdAt, id: { lt: cursor.id } },
                  ],
                },
              ],
            }
          : {}),
      };

      const rows = await client.sanction.findMany({
        where,
        include: { user: { select: { username: true } } },
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        take: query.limit + 1,
      });

      const hasMore = rows.length > query.limit;
      const page = hasMore ? rows.slice(0, query.limit) : rows;
      const last = page[page.length - 1];
      return {
        data: page.map(toSanctionDto),
        ...(hasMore && last
          ? { meta: { nextCursor: encodeCommunityCursor(last) } }
          : {}),
      };
    });
  }

  async createSanction(
    input: CreateSanctionDto,
    actor: ModerationActor,
    key: string,
  ): Promise<SanctionItemDto> {
    if (input.userId === actor.profileId) {
      throw new UnprocessableEntityException();
    }
    if (input.action === 'SUSPEND' && input.durationHours === undefined) {
      throw new UnprocessableEntityException();
    }
    if (input.action === 'WARN' && input.durationHours !== undefined) {
      throw new UnprocessableEntityException();
    }

    const operation = 'moderation_sanction_create';
    const requestHash = communityRequestHash(operation, {
      userId: input.userId,
      action: input.action,
      reasonCode: input.reasonCode,
      durationHours: input.durationHours ?? null,
    });

    return this.withDatabase(() =>
      this.database.getClient().$transaction(async (tx) => {
        const now = new Date();
        const replay = await this.findIdempotentReplay(
          tx,
          actor.profileId,
          key,
          operation,
          requestHash,
          now,
        );
        if (replay) {
          const existing = await tx.sanction.findUnique({
            where: { id: replay.resourceId },
            include: { user: { select: { username: true } } },
          });
          if (!existing) throw new ConflictException();
          return toSanctionDto(existing);
        }

        const targetProfile = await tx.profile.findUnique({
          where: { id: input.userId },
          select: {
            id: true,
            username: true,
            status: true,
            roles: { select: { role: { select: { code: true } } } },
          },
        });
        if (!targetProfile) throw new NotFoundException();

        const targetIsAdmin = targetProfile.roles.some(
          (entry) => entry.role.code === 'ADMIN',
        );
        const actorIsAdmin = actor.roles.includes('ADMIN');
        if (targetIsAdmin && !actorIsAdmin) {
          throw new ForbiddenException();
        }

        const sanctionId = randomUUID();
        const endsAt =
          input.action === 'SUSPEND' && input.durationHours !== undefined
            ? new Date(now.getTime() + input.durationHours * 3_600_000)
            : null;

        const created = await tx.sanction.create({
          data: {
            id: sanctionId,
            userId: input.userId,
            issuedBy: actor.profileId,
            action: input.action,
            reasonCode: input.reasonCode,
            startsAt: now,
            endsAt,
          },
          include: { user: { select: { username: true } } },
        });

        await tx.idempotencyKey.create({
          data: {
            userId: actor.profileId,
            key,
            operation,
            requestHash,
            resourceId: sanctionId,
            resultStatus: 201,
            expiresAt: new Date(now.getTime() + idempotencyLifetime),
          },
        });

        await tx.auditLog.create({
          data: {
            actorId: actor.profileId,
            action: `SANCTION_${input.action}_ISSUED`,
            entityType: 'sanction',
            entityId: sanctionId,
            requestId: actor.requestId,
            metadata: {
              targetUserId: input.userId,
              sanctionAction: input.action,
              reasonCode: input.reasonCode,
              endsAt: endsAt ? endsAt.toISOString() : null,
            },
            occurredAt: now,
          },
        });

        return toSanctionDto(created);
      }),
    );
  }

  async revokeSanction(
    sanctionId: string,
    input: RevokeSanctionDto,
    actor: ModerationActor,
    key: string,
  ): Promise<SanctionItemDto> {
    const operation = 'moderation_sanction_revoke';
    const requestHash = communityRequestHash(operation, {
      sanctionId,
      reasonCode: input.reasonCode,
    });

    return this.withDatabase(() =>
      this.database.getClient().$transaction(async (tx) => {
        const now = new Date();
        const replay = await this.findIdempotentReplay(
          tx,
          actor.profileId,
          key,
          operation,
          requestHash,
          now,
        );
        if (replay) {
          const existing = await tx.sanction.findUnique({
            where: { id: replay.resourceId },
            include: { user: { select: { username: true } } },
          });
          if (!existing) throw new ConflictException();
          return toSanctionDto(existing);
        }

        const rows = await tx.$queryRaw<LockedSanctionRow[]>`
          SELECT id, user_id, action, revoked_at
          FROM pulih_private.sanctions
          WHERE id = ${sanctionId}::uuid
          FOR UPDATE
        `;
        const locked = rows[0];
        if (!locked) throw new NotFoundException();
        if (locked.user_id === actor.profileId) {
          throw new ForbiddenException();
        }
        if (locked.revoked_at !== null) {
          throw new ConflictException();
        }

        const updated = await tx.sanction.update({
          where: { id: sanctionId },
          data: { revokedAt: now, revokedBy: actor.profileId },
          include: { user: { select: { username: true } } },
        });

        await tx.idempotencyKey.create({
          data: {
            userId: actor.profileId,
            key,
            operation,
            requestHash,
            resourceId: sanctionId,
            resultStatus: 201,
            expiresAt: new Date(now.getTime() + idempotencyLifetime),
          },
        });

        await tx.auditLog.create({
          data: {
            actorId: actor.profileId,
            action: 'SANCTION_REVOKED',
            entityType: 'sanction',
            entityId: sanctionId,
            requestId: actor.requestId,
            metadata: {
              targetUserId: locked.user_id,
              sanctionAction: locked.action,
              reasonCode: input.reasonCode,
            },
            occurredAt: now,
          },
        });

        return toSanctionDto(updated);
      }),
    );
  }

  async getCommunityWriteFlag(): Promise<CommunityWriteFlagDto> {
    return this.withDatabase(async () => {
      const flag = await this.database.getClient().featureFlag.findUnique({
        where: {
          key_environment: { key: writeFlagKey, environment: writeFlagEnv },
        },
        select: { key: true, environment: true, enabled: true, updatedAt: true },
      });
      if (!flag) {
        return {
          key: writeFlagKey,
          environment: writeFlagEnv,
          enabled: false,
          updatedAt: new Date(0).toISOString(),
        };
      }
      return {
        key: flag.key,
        environment: flag.environment,
        enabled: flag.enabled,
        updatedAt: flag.updatedAt.toISOString(),
      };
    });
  }

  async updateCommunityWriteFlag(
    input: UpdateCommunityWriteFlagDto,
    actor: ModerationActor,
    key: string,
  ): Promise<CommunityWriteFlagDto> {
    const operation = 'moderation_flag_community_write';
    const requestHash = communityRequestHash(operation, {
      enabled: input.enabled,
      reasonCode: input.reasonCode,
    });

    return this.withDatabase(() =>
      this.database.getClient().$transaction(async (tx) => {
        const now = new Date();
        const replay = await this.findIdempotentReplay(
          tx,
          actor.profileId,
          key,
          operation,
          requestHash,
          now,
        );
        if (replay) {
          const existing = await tx.featureFlag.findUnique({
            where: {
              key_environment: { key: writeFlagKey, environment: writeFlagEnv },
            },
          });
          if (!existing) throw new ServiceUnavailableException();
          return {
            key: existing.key,
            environment: existing.environment,
            enabled: existing.enabled,
            updatedAt: existing.updatedAt.toISOString(),
          };
        }

        const rows = await tx.$queryRaw<LockedFlagRow[]>`
          SELECT id, enabled, updated_at
          FROM pulih_private.feature_flags
          WHERE key = ${writeFlagKey} AND environment = ${writeFlagEnv}
          FOR UPDATE
        `;
        const locked = rows[0];
        if (!locked) {
          throw new ServiceUnavailableException();
        }

        const updated = await tx.featureFlag.update({
          where: { id: locked.id },
          data: { enabled: input.enabled },
        });

        await tx.idempotencyKey.create({
          data: {
            userId: actor.profileId,
            key,
            operation,
            requestHash,
            resourceId: locked.id,
            resultStatus: 200,
            expiresAt: new Date(now.getTime() + idempotencyLifetime),
          },
        });

        await tx.auditLog.create({
          data: {
            actorId: actor.profileId,
            action: 'COMMUNITY_WRITE_FLAG_UPDATED',
            entityType: 'feature_flag',
            entityId: locked.id,
            requestId: actor.requestId,
            metadata: {
              oldEnabled: locked.enabled,
              newEnabled: input.enabled,
              reasonCode: input.reasonCode,
            },
            occurredAt: now,
          },
        });

        return {
          key: updated.key,
          environment: updated.environment,
          enabled: updated.enabled,
          updatedAt: updated.updatedAt.toISOString(),
        };
      }),
    );
  }

  async listAuditLogs(
    query: ModerationAuditQueryDto,
  ): Promise<ModerationAuditListEnvelopeDto> {
    const cursor = query.cursor ? decodeCommunityCursor(query.cursor) : null;
    return this.withDatabase(async () => {
      const client = this.database.getClient();
      const rows = await client.auditLog.findMany({
        where: {
          entityType: query.entityType
            ? query.entityType
            : { in: [...moderationAuditEntityTypes] },
          ...(cursor
            ? {
                OR: [
                  { occurredAt: { lt: cursor.createdAt } },
                  { occurredAt: cursor.createdAt, id: { lt: cursor.id } },
                ],
              }
            : {}),
        },
        orderBy: [{ occurredAt: 'desc' }, { id: 'desc' }],
        take: query.limit + 1,
      });

      const hasMore = rows.length > query.limit;
      const page = hasMore ? rows.slice(0, query.limit) : rows;
      const last = page[page.length - 1];
      return {
        data: page.map((row) => ({
          id: row.id,
          actorId: row.actorId,
          action: row.action,
          entityType: row.entityType,
          entityId: row.entityId,
          requestId: row.requestId,
          metadata:
            row.metadata && typeof row.metadata === 'object' && !Array.isArray(row.metadata)
              ? (row.metadata as Record<string, unknown>)
              : {},
          occurredAt: row.occurredAt.toISOString(),
        })),
        ...(hasMore && last
          ? {
              meta: {
                nextCursor: encodeCommunityCursor({
                  createdAt: last.occurredAt,
                  id: last.id,
                }),
              },
            }
          : {}),
      };
    });
  }

  private resolveContentStatus(
    raw: ContentStatus | ReportStatus | undefined,
    fallback: ContentStatus,
  ): ContentStatus {
    if (!raw) return fallback;
    if (!contentStatuses.has(raw)) throw new BadRequestException();
    return raw as ContentStatus;
  }

  private resolveReportStatus(
    raw: ContentStatus | ReportStatus | undefined,
    fallback: ReportStatus,
  ): ReportStatus {
    if (!raw) return fallback;
    if (!reportStatuses.has(raw)) throw new BadRequestException();
    return raw as ReportStatus;
  }

  private async lockTarget(
    tx: Prisma.TransactionClient,
    targetType: ModerationTargetType,
    targetId: string,
  ): Promise<LockedContentRow | null> {
    if (targetType === 'POST') {
      const rows = await tx.$queryRaw<LockedContentRow[]>`
        SELECT id, author_id, status
        FROM pulih_private.posts
        WHERE id = ${targetId}::uuid
        FOR UPDATE
      `;
      return rows[0] ?? null;
    }
    const rows = await tx.$queryRaw<LockedContentRow[]>`
      SELECT id, author_id, status
      FROM pulih_private.comments
      WHERE id = ${targetId}::uuid
      FOR UPDATE
    `;
    return rows[0] ?? null;
  }

  private async readTargetStatus(
    tx: Prisma.TransactionClient,
    targetType: ModerationTargetType,
    targetId: string,
  ): Promise<ContentStatus | null> {
    if (targetType === 'POST') {
      const post = await tx.post.findUnique({
        where: { id: targetId },
        select: { status: true },
      });
      return post?.status ?? null;
    }
    const comment = await tx.comment.findUnique({
      where: { id: targetId },
      select: { status: true },
    });
    return comment?.status ?? null;
  }

  private async findIdempotentReplay(
    tx: Prisma.TransactionClient,
    userId: string,
    key: string,
    operation: string,
    requestHash: string,
    now: Date,
  ): Promise<{ resourceId: string } | null> {
    await tx.idempotencyKey.deleteMany({
      where: { userId, key, operation, expiresAt: { lte: now } },
    });
    const existing = await tx.idempotencyKey.findUnique({
      where: { userId_operation_key: { userId, operation, key } },
    });
    if (!existing) return null;
    if (existing.requestHash !== requestHash) {
      throw new ConflictException();
    }
    return { resourceId: existing.resourceId };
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
