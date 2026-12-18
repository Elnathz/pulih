import { randomUUID } from 'node:crypto';
import {
  ConflictException,
  ForbiddenException,
  HttpException,
  Injectable,
  NotFoundException,
  ServiceUnavailableException,
  UnprocessableEntityException,
} from '@nestjs/common';
import type { Prisma } from '../../generated/prisma/client.js';
import {
  CommunityWriteDisabledException,
  TooManyRequestsException,
} from '../../common/api-exception.filter.js';
import { PrismaService } from '../database/prisma.service.js';
import { resolveKaryaLevel } from '../karya/karya-level.js';
import {
  communityRequestHash,
  decodeCommunityCursor,
  encodeCommunityCursor,
  encryptReportNote,
  sanitizeCommunityText,
} from './community-text.js';
import type {
  BlockItemDto,
  BlockStateDto,
  BookmarkStateDto,
  CircleItemDto,
  CommentItemDto,
  CommentListEnvelopeDto,
  CommunityFeedQueryDto,
  CommunityPageQueryDto,
  CommunityStatusDto,
  CreateCommentDto,
  CreatePostDto,
  CreateReportDto,
  PostItemDto,
  PostListEnvelopeDto,
  ReportResponseDto,
  SupportStateDto,
  UpdatePostDto,
} from './community.dto.js';

const writeFlagKey = 'community_write_enabled';
const writeFlagEnv = 'default';
const idempotencyLifetime = 86_400_000;
const postRateWindowMs = 10 * 60_000;
const postRateLimit = 5;
const commentRateWindowMs = 10 * 60_000;
const commentRateLimit = 15;

export interface CommunityActor {
  profileId: string;
  authUserId: string;
  requestId: string;
}

const communityAuthorSelect = {
  username: true,
  showKaryaLevel: true,
  _count: { select: { dailyCheckins: { where: { user: { showKaryaLevel: true } } } } },
} satisfies Prisma.ProfileSelect;

type CommunityAuthor = Prisma.ProfileGetPayload<{ select: typeof communityAuthorSelect }>;

function publicKaryaLevel(author: CommunityAuthor): { authorKaryaLevel?: number } {
  if (!author.showKaryaLevel) return {};
  const { level } = resolveKaryaLevel(author._count.dailyCheckins);
  return level > 0 ? { authorKaryaLevel: level } : {};
}

interface PostQueryRow {
  id: string;
  authorId: string;
  circleId?: string | null;
  category: PostItemDto['category'];
  body: string;
  status: PostItemDto['status'];
  revision: number;
  editedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
  author: CommunityAuthor;
  circle?: { id: string; slug: string; title: string } | null;
  _count: { reactions: number };
  reactions: { userId: string }[];
  bookmarks: { userId: string }[];
}

interface CommentQueryRow {
  id: string;
  postId: string;
  authorId: string;
  parentId: string | null;
  body: string;
  status: CommentItemDto['status'];
  editedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
  author: CommunityAuthor;
}

function toPostDto(
  row: PostQueryRow,
  viewerId: string,
  commentCount: number,
  latestModerationReasonCode: string | null = null,
): PostItemDto {
  return {
    id: row.id,
    authorId: row.authorId,
    authorUsername: row.author.username,
    ...publicKaryaLevel(row.author),
    category: row.category,
    circle: row.circle
      ? { id: row.circle.id, slug: row.circle.slug, title: row.circle.title }
      : null,
    body: row.body,
    status: row.status,
    revision: row.revision,
    supportCount: row._count.reactions,
    commentCount,
    supportedByMe: row.reactions.length > 0,
    bookmarkedByMe: row.bookmarks.length > 0,
    isOwner: row.authorId === viewerId,
    latestModerationReasonCode,
    editedAt: row.editedAt ? row.editedAt.toISOString() : null,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

function toCommentDto(row: CommentQueryRow, viewerId: string): CommentItemDto {
  return {
    id: row.id,
    postId: row.postId,
    authorId: row.authorId,
    authorUsername: row.author.username,
    ...publicKaryaLevel(row.author),
    parentId: row.parentId,
    body: row.body,
    status: row.status,
    isOwner: row.authorId === viewerId,
    editedAt: row.editedAt ? row.editedAt.toISOString() : null,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

function postSelect(viewerId: string) {
  return {
    id: true,
    authorId: true,
    circleId: true,
    category: true,
    body: true,
    status: true,
    revision: true,
    editedAt: true,
    createdAt: true,
    updatedAt: true,
    author: { select: communityAuthorSelect },
    circle: { select: { id: true, slug: true, title: true } },
    _count: { select: { reactions: true } },
    reactions: { where: { userId: viewerId }, select: { userId: true } },
    bookmarks: { where: { userId: viewerId }, select: { userId: true } },
  } satisfies Prisma.PostSelect;
}

const commentSelect = {
  id: true,
  postId: true,
  authorId: true,
  parentId: true,
  body: true,
  status: true,
  editedAt: true,
  createdAt: true,
  updatedAt: true,
  author: { select: communityAuthorSelect },
} satisfies Prisma.CommentSelect;

@Injectable()
export class CommunityService {
  constructor(private readonly database: PrismaService) {}

  async getStatus(userId: string): Promise<CommunityStatusDto> {
    return this.withDatabase(async () => {
      const now = new Date();
      const [flag, activeSuspend] = await Promise.all([
        this.database.getClient().featureFlag.findUnique({
          where: { key_environment: { key: writeFlagKey, environment: writeFlagEnv } },
          select: { enabled: true },
        }),
        this.database.getClient().sanction.findFirst({
          where: {
            userId,
            action: 'SUSPEND',
            revokedAt: null,
            startsAt: { lte: now },
            OR: [{ endsAt: null }, { endsAt: { gt: now } }],
          },
          orderBy: { endsAt: 'desc' },
          select: { endsAt: true },
        }),
      ]);
      return {
        writeEnabled: Boolean(flag?.enabled),
        suspendedUntil: activeSuspend?.endsAt
          ? activeSuspend.endsAt.toISOString()
          : null,
      };
    });
  }

  async listCircles(userId: string): Promise<CircleItemDto[]> {
    return this.withDatabase(async () => {
      const rows = await this.database.getClient().circle.findMany({
        where: { active: true },
        select: {
          id: true,
          slug: true,
          title: true,
          description: true,
          rules: true,
          _count: { select: { members: true } },
          members: { where: { userId }, select: { userId: true } },
        },
        orderBy: [{ slug: 'asc' }],
      });
      return rows.map((row) => ({
        id: row.id,
        slug: row.slug,
        title: row.title,
        description: row.description,
        rules: row.rules,
        memberCount: row._count.members,
        joined: row.members.length > 0,
      }));
    });
  }

  async setCircleMembership(
    circleId: string,
    join: boolean,
    actor: CommunityActor,
  ): Promise<CircleItemDto> {
    return this.withDatabase(() =>
      this.database.getClient().$transaction(async (tx) => {
        const circle = await tx.circle.findUnique({
          where: { id: circleId },
          select: {
            id: true,
            slug: true,
            title: true,
            description: true,
            rules: true,
            active: true,
          },
        });
        if (!circle || !circle.active) {
          throw new NotFoundException();
        }
        if (join) {
          await tx.circleMember.upsert({
            where: {
              circleId_userId: { circleId: circle.id, userId: actor.profileId },
            },
            create: { circleId: circle.id, userId: actor.profileId },
            update: {},
          });
        } else {
          await tx.circleMember.deleteMany({
            where: { circleId: circle.id, userId: actor.profileId },
          });
        }
        const memberCount = await tx.circleMember.count({
          where: { circleId: circle.id },
        });
        return {
          id: circle.id,
          slug: circle.slug,
          title: circle.title,
          description: circle.description,
          rules: circle.rules,
          memberCount,
          joined: join,
        };
      }),
    );
  }

  async listFeed(
    userId: string,
    query: CommunityFeedQueryDto,
  ): Promise<PostListEnvelopeDto> {
    const cursor = query.cursor ? decodeCommunityCursor(query.cursor) : null;
    return this.withDatabase(async () => {
      const client = this.database.getClient();
      if (query.circleId) {
        const circle = await client.circle.findUnique({
          where: { id: query.circleId },
          select: { id: true, active: true },
        });
        if (!circle || !circle.active) {
          throw new NotFoundException();
        }
      }
      const blockedIds = await this.blockedUserIds(client, userId);

      const where: Prisma.PostWhereInput = {
        status: 'APPROVED',
        ...(query.circleId
          ? { circleId: query.circleId }
          : !query.bookmarkedOnly
            ? { circleId: null }
            : {}),
        ...(query.category ? { category: query.category } : {}),
        ...(query.bookmarkedOnly ? { bookmarks: { some: { userId } } } : {}),
        ...(blockedIds.length > 0 ? { authorId: { notIn: blockedIds } } : {}),
        ...(cursor
          ? {
              OR: [
                { createdAt: { lt: cursor.createdAt } },
                { createdAt: cursor.createdAt, id: { lt: cursor.id } },
              ],
            }
          : {}),
      };

      const rows = await client.post.findMany({
        where,
        select: postSelect(userId),
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        take: query.limit + 1,
      });

      const hasMore = rows.length > query.limit;
      const pageRows = hasMore ? rows.slice(0, query.limit) : rows;
      const commentCounts = await this.approvedCommentCounts(
        client,
        pageRows.map((row) => row.id),
        blockedIds,
      );

      const last = pageRows[pageRows.length - 1];
      return {
        data: pageRows.map((row) =>
          toPostDto(row, userId, commentCounts.get(row.id) ?? 0),
        ),
        ...(hasMore && last
          ? { meta: { nextCursor: encodeCommunityCursor(last) } }
          : {}),
      };
    });
  }

  async listMine(
    userId: string,
    query: CommunityPageQueryDto,
  ): Promise<PostListEnvelopeDto> {
    const cursor = query.cursor ? decodeCommunityCursor(query.cursor) : null;
    return this.withDatabase(async () => {
      const client = this.database.getClient();
      const blockedIds = await this.blockedUserIds(client, userId);

      const rows = await client.post.findMany({
        where: {
          authorId: userId,
          ...(cursor
            ? {
                OR: [
                  { createdAt: { lt: cursor.createdAt } },
                  { createdAt: cursor.createdAt, id: { lt: cursor.id } },
                ],
              }
            : {}),
        },
        select: postSelect(userId),
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        take: query.limit + 1,
      });

      const hasMore = rows.length > query.limit;
      const pageRows = hasMore ? rows.slice(0, query.limit) : rows;
      const commentCounts = await this.approvedCommentCounts(
        client,
        pageRows.map((row) => row.id),
        blockedIds,
      );
      const reasonMap = await this.latestPostModerationReasons(
        client,
        pageRows
          .filter((row) => row.status === 'REJECTED' || row.status === 'REMOVED')
          .map((row) => row.id),
      );

      const last = pageRows[pageRows.length - 1];
      return {
        data: pageRows.map((row) =>
          toPostDto(
            row,
            userId,
            commentCounts.get(row.id) ?? 0,
            reasonMap.get(row.id) ?? null,
          ),
        ),
        ...(hasMore && last
          ? { meta: { nextCursor: encodeCommunityCursor(last) } }
          : {}),
      };
    });
  }

  async getPost(userId: string, postId: string): Promise<PostItemDto> {
    return this.withDatabase(async () => {
      const client = this.database.getClient();
      const blockedIds = await this.blockedUserIds(client, userId);
      const row = await client.post.findUnique({
        where: { id: postId },
        select: postSelect(userId),
      });
      if (!row) throw new NotFoundException();
      const isOwner = row.authorId === userId;
      if (!isOwner) {
        if (row.status !== 'APPROVED' || blockedIds.includes(row.authorId)) {
          throw new NotFoundException();
        }
      }
      const counts = await this.approvedCommentCounts(client, [row.id], blockedIds);
      const reasonMap =
        isOwner && (row.status === 'REJECTED' || row.status === 'REMOVED')
          ? await this.latestPostModerationReasons(client, [row.id])
          : new Map<string, string>();
      return toPostDto(
        row,
        userId,
        counts.get(row.id) ?? 0,
        reasonMap.get(row.id) ?? null,
      );
    });
  }

  private async latestPostModerationReasons(
    client: ReturnType<PrismaService['getClient']>,
    postIds: string[],
  ): Promise<Map<string, string>> {
    const map = new Map<string, string>();
    if (postIds.length === 0) return map;
    const rows = await client.moderationAction.findMany({
      where: {
        targetType: 'POST',
        targetId: { in: postIds },
        decision: { in: ['REJECT', 'REMOVE'] },
      },
      select: { targetId: true, reasonCode: true },
      orderBy: [{ createdAt: 'desc' }],
    });
    for (const row of rows) {
      if (!map.has(row.targetId)) {
        map.set(row.targetId, row.reasonCode);
      }
    }
    return map;
  }

  async createPost(
    input: CreatePostDto,
    actor: CommunityActor,
    key: string,
  ): Promise<PostItemDto> {
    const body = sanitizeCommunityText(input.body, 1000);
    const circleId = input.circleId ?? null;
    const operation = 'community.post.create';
    const hash = communityRequestHash(operation, {
      userId: actor.profileId,
      category: input.category,
      circleId,
      body,
    });
    const ledgerWhere = { userId: actor.profileId, operation, key };

    return this.withDatabase(async () =>
      this.database.getClient().$transaction(async (tx) => {
        await this.lockActiveUser(tx, actor);
        await this.assertWriteAllowed(tx, actor.profileId);

        const now = new Date();
        await tx.idempotencyKey.deleteMany({
          where: { userId: actor.profileId, operation, expiresAt: { lte: now } },
        });
        const prior = await tx.idempotencyKey.findUnique({
          where: { userId_operation_key: ledgerWhere },
        });
        if (prior) {
          if (prior.requestHash !== hash) throw new ConflictException();
          const existing = await tx.post.findUnique({
            where: { id: prior.resourceId },
            select: postSelect(actor.profileId),
          });
          if (!existing) throw new ConflictException();
          return toPostDto(existing, actor.profileId, 0);
        }

        if (circleId) {
          const circle = await tx.circle.findUnique({
            where: { id: circleId },
            select: { id: true, active: true },
          });
          if (!circle || !circle.active) {
            throw new NotFoundException();
          }
          const membership = await tx.circleMember.findUnique({
            where: {
              circleId_userId: { circleId: circle.id, userId: actor.profileId },
            },
            select: { userId: true },
          });
          if (!membership) {
            throw new ForbiddenException();
          }
        }

        const recentCount = await tx.post.count({
          where: {
            authorId: actor.profileId,
            createdAt: { gte: new Date(now.getTime() - postRateWindowMs) },
          },
        });
        if (recentCount >= postRateLimit) {
          throw new TooManyRequestsException();
        }

        const created = await tx.post.create({
          data: {
            id: randomUUID(),
            authorId: actor.profileId,
            circleId,
            category: input.category,
            body,
            status: 'PENDING',
            revision: 1,
          },
          select: postSelect(actor.profileId),
        });

        await tx.idempotencyKey.create({
          data: {
            ...ledgerWhere,
            requestHash: hash,
            resourceId: created.id,
            resultStatus: 200,
            expiresAt: new Date(now.getTime() + idempotencyLifetime),
          },
        });
        await tx.auditLog.create({
          data: {
            actorId: actor.profileId,
            requestId: actor.requestId,
            occurredAt: now,
            action: 'community_post_created',
            entityType: 'post',
            entityId: created.id,
            metadata: {
              category: created.category,
              circleId: created.circleId,
              status: created.status,
            },
          },
        });
        return toPostDto(created, actor.profileId, 0);
      }),
    );
  }

  async updatePost(
    postId: string,
    input: UpdatePostDto,
    actor: CommunityActor,
  ): Promise<PostItemDto> {
    const body = sanitizeCommunityText(input.body, 1000);
    return this.withDatabase(async () =>
      this.database.getClient().$transaction(async (tx) => {
        await this.lockActiveUser(tx, actor);
        await this.assertWriteAllowed(tx, actor.profileId);

        const existing = await tx.post.findUnique({
          where: { id: postId },
          select: { id: true, authorId: true, status: true, revision: true },
        });
        if (!existing || existing.authorId !== actor.profileId) {
          throw new NotFoundException();
        }
        if (existing.status === 'REMOVED' || existing.revision !== input.revision) {
          throw new ConflictException();
        }

        const now = new Date();
        const updated = await tx.post.update({
          where: { id: existing.id, revision: input.revision },
          data: {
            body,
            ...(input.category ? { category: input.category } : {}),
            status: 'PENDING',
            revision: { increment: 1 },
            editedAt: now,
          },
          select: postSelect(actor.profileId),
        });

        await tx.auditLog.create({
          data: {
            actorId: actor.profileId,
            requestId: actor.requestId,
            occurredAt: now,
            action: 'community_post_edited',
            entityType: 'post',
            entityId: updated.id,
            metadata: { revision: updated.revision, status: updated.status },
          },
        });
        return toPostDto(updated, actor.profileId, 0);
      }),
    );
  }

  async deletePost(postId: string, actor: CommunityActor): Promise<PostItemDto> {
    return this.withDatabase(async () =>
      this.database.getClient().$transaction(async (tx) => {
        const existing = await tx.post.findUnique({
          where: { id: postId },
          select: postSelect(actor.profileId),
        });
        if (!existing || existing.authorId !== actor.profileId) {
          throw new NotFoundException();
        }
        if (existing.status === 'REMOVED') {
          return toPostDto(existing, actor.profileId, 0);
        }

        const now = new Date();
        const removed = await tx.post.update({
          where: { id: existing.id },
          data: { status: 'REMOVED', revision: { increment: 1 } },
          select: postSelect(actor.profileId),
        });
        await tx.auditLog.create({
          data: {
            actorId: actor.profileId,
            requestId: actor.requestId,
            occurredAt: now,
            action: 'community_post_removed',
            entityType: 'post',
            entityId: removed.id,
            metadata: { revision: removed.revision },
          },
        });
        return toPostDto(removed, actor.profileId, 0);
      }),
    );
  }

  async listComments(
    userId: string,
    postId: string,
    query: CommunityPageQueryDto,
  ): Promise<CommentListEnvelopeDto> {
    const cursor = query.cursor ? decodeCommunityCursor(query.cursor) : null;
    return this.withDatabase(async () => {
      const client = this.database.getClient();
      const blockedIds = await this.blockedUserIds(client, userId);
      await this.assertVisibleApprovedPost(client, userId, postId, blockedIds);

      const rows = await client.comment.findMany({
        where: {
          postId,
          status: 'APPROVED',
          ...(blockedIds.length > 0 ? { authorId: { notIn: blockedIds } } : {}),
          ...(cursor
            ? {
                OR: [
                  { createdAt: { gt: cursor.createdAt } },
                  { createdAt: cursor.createdAt, id: { gt: cursor.id } },
                ],
              }
            : {}),
        },
        select: commentSelect,
        orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
        take: query.limit + 1,
      });

      const hasMore = rows.length > query.limit;
      const pageRows = hasMore ? rows.slice(0, query.limit) : rows;
      const last = pageRows[pageRows.length - 1];
      return {
        data: pageRows.map((row) => toCommentDto(row, userId)),
        ...(hasMore && last
          ? { meta: { nextCursor: encodeCommunityCursor(last) } }
          : {}),
      };
    });
  }

  async createComment(
    postId: string,
    input: CreateCommentDto,
    actor: CommunityActor,
    key: string,
  ): Promise<CommentItemDto> {
    const body = sanitizeCommunityText(input.body, 500);
    const parentId = input.parentId ?? null;
    const operation = 'community.comment.create';
    const hash = communityRequestHash(operation, {
      userId: actor.profileId,
      postId,
      parentId,
      body,
    });
    const ledgerWhere = { userId: actor.profileId, operation, key };

    return this.withDatabase(async () =>
      this.database.getClient().$transaction(async (tx) => {
        await this.lockActiveUser(tx, actor);
        await this.assertWriteAllowed(tx, actor.profileId);

        const now = new Date();
        await tx.idempotencyKey.deleteMany({
          where: { userId: actor.profileId, operation, expiresAt: { lte: now } },
        });
        const prior = await tx.idempotencyKey.findUnique({
          where: { userId_operation_key: ledgerWhere },
        });
        if (prior) {
          if (prior.requestHash !== hash) throw new ConflictException();
          const existing = await tx.comment.findUnique({
            where: { id: prior.resourceId },
            select: commentSelect,
          });
          if (!existing) throw new ConflictException();
          return toCommentDto(existing, actor.profileId);
        }

        const recentCount = await tx.comment.count({
          where: {
            authorId: actor.profileId,
            createdAt: { gte: new Date(now.getTime() - commentRateWindowMs) },
          },
        });
        if (recentCount >= commentRateLimit) {
          throw new TooManyRequestsException();
        }

        const blockedIds = await this.blockedUserIds(tx, actor.profileId);
        await this.assertVisibleApprovedPost(
          tx,
          actor.profileId,
          postId,
          blockedIds,
        );

        if (parentId) {
          const parent = await tx.comment.findUnique({
            where: { id: parentId },
            select: {
              id: true,
              postId: true,
              authorId: true,
              parentId: true,
              status: true,
            },
          });
          if (
            !parent ||
            parent.postId !== postId ||
            parent.status !== 'APPROVED' ||
            blockedIds.includes(parent.authorId)
          ) {
            throw new NotFoundException();
          }
          // TDD 4.4: strictly one reply level in MVP
          if (parent.parentId !== null) {
            throw new UnprocessableEntityException();
          }
        }

        const created = await tx.comment.create({
          data: {
            id: randomUUID(),
            postId,
            authorId: actor.profileId,
            parentId,
            body,
            status: 'PENDING',
          },
          select: commentSelect,
        });

        await tx.idempotencyKey.create({
          data: {
            ...ledgerWhere,
            requestHash: hash,
            resourceId: created.id,
            resultStatus: 200,
            expiresAt: new Date(now.getTime() + idempotencyLifetime),
          },
        });
        await tx.auditLog.create({
          data: {
            actorId: actor.profileId,
            requestId: actor.requestId,
            occurredAt: now,
            action: 'community_comment_created',
            entityType: 'comment',
            entityId: created.id,
            metadata: { postId, hasParent: parentId !== null },
          },
        });
        return toCommentDto(created, actor.profileId);
      }),
    );
  }

  async setSupport(
    userId: string,
    postId: string,
    supported: boolean,
  ): Promise<SupportStateDto> {
    return this.withDatabase(async () =>
      this.database.getClient().$transaction(async (tx) => {
        const blockedIds = await this.blockedUserIds(tx, userId);
        await this.assertVisibleApprovedPost(tx, userId, postId, blockedIds);

        if (supported) {
          await tx.reaction.upsert({
            where: { userId_postId: { userId, postId } },
            create: { userId, postId, kind: 'SUPPORT' },
            update: {},
          });
        } else {
          await tx.reaction.deleteMany({ where: { userId, postId } });
        }
        const supportCount = await tx.reaction.count({ where: { postId } });
        return { postId, supported, supportCount };
      }),
    );
  }

  async setBookmark(
    userId: string,
    postId: string,
    bookmarked: boolean,
  ): Promise<BookmarkStateDto> {
    return this.withDatabase(async () =>
      this.database.getClient().$transaction(async (tx) => {
        const blockedIds = await this.blockedUserIds(tx, userId);
        await this.assertVisibleApprovedPost(tx, userId, postId, blockedIds);

        if (bookmarked) {
          await tx.bookmark.upsert({
            where: { userId_postId: { userId, postId } },
            create: { userId, postId },
            update: {},
          });
        } else {
          await tx.bookmark.deleteMany({ where: { userId, postId } });
        }
        return { postId, bookmarked };
      }),
    );
  }

  async listBlocks(userId: string): Promise<BlockItemDto[]> {
    return this.withDatabase(async () => {
      const rows = await this.database.getClient().userBlock.findMany({
        where: { blockerId: userId },
        orderBy: { createdAt: 'desc' },
        select: {
          blockedId: true,
          createdAt: true,
          blocked: { select: { username: true } },
        },
      });
      return rows.map((row) => ({
        blockedUserId: row.blockedId,
        blockedUsername: row.blocked.username,
        createdAt: row.createdAt.toISOString(),
      }));
    });
  }

  async setBlock(
    targetUserId: string,
    blocked: boolean,
    actor: CommunityActor,
  ): Promise<BlockStateDto> {
    if (targetUserId === actor.profileId) {
      throw new UnprocessableEntityException();
    }
    return this.withDatabase(async () =>
      this.database.getClient().$transaction(async (tx) => {
        const target = await tx.profile.findUnique({
          where: { id: targetUserId },
          select: { id: true },
        });
        if (!target) throw new NotFoundException();

        const now = new Date();
        if (blocked) {
          await tx.userBlock.upsert({
            where: {
              blockerId_blockedId: {
                blockerId: actor.profileId,
                blockedId: targetUserId,
              },
            },
            create: { blockerId: actor.profileId, blockedId: targetUserId },
            update: {},
          });
        } else {
          await tx.userBlock.deleteMany({
            where: { blockerId: actor.profileId, blockedId: targetUserId },
          });
        }
        await tx.auditLog.create({
          data: {
            actorId: actor.profileId,
            requestId: actor.requestId,
            occurredAt: now,
            action: blocked ? 'community_user_blocked' : 'community_user_unblocked',
            entityType: 'user_block',
            entityId: targetUserId,
            metadata: { blocked },
          },
        });
        return { blockedUserId: targetUserId, blocked };
      }),
    );
  }

  async createReport(
    input: CreateReportDto,
    actor: CommunityActor,
    key: string,
  ): Promise<ReportResponseDto> {
    const trimmedNote = input.note ? input.note.trim() : '';
    const note = trimmedNote.length > 0 ? trimmedNote : null;
    const operation = 'community.report.create';
    const hash = communityRequestHash(operation, {
      userId: actor.profileId,
      targetType: input.targetType,
      targetId: input.targetId,
      reasonCode: input.reasonCode,
      note,
    });
    const ledgerWhere = { userId: actor.profileId, operation, key };

    return this.withDatabase(async () =>
      this.database.getClient().$transaction(async (tx) => {
        await this.lockActiveUser(tx, actor);

        const now = new Date();
        await tx.idempotencyKey.deleteMany({
          where: { userId: actor.profileId, operation, expiresAt: { lte: now } },
        });
        const prior = await tx.idempotencyKey.findUnique({
          where: { userId_operation_key: ledgerWhere },
        });
        if (prior) {
          if (prior.requestHash !== hash) throw new ConflictException();
          const existing = await tx.contentReport.findFirst({
            where: { id: prior.resourceId, reporterId: actor.profileId },
            select: { id: true, status: true, reasonCode: true, createdAt: true },
          });
          if (!existing) throw new ConflictException();
          return {
            id: existing.id,
            status: existing.status,
            reasonCode: existing.reasonCode,
            createdAt: existing.createdAt.toISOString(),
          };
        }

        if (input.targetType === 'POST') {
          const post = await tx.post.findUnique({
            where: { id: input.targetId },
            select: { id: true, status: true },
          });
          if (!post || post.status !== 'APPROVED') throw new NotFoundException();
        } else {
          const comment = await tx.comment.findUnique({
            where: { id: input.targetId },
            select: { id: true, status: true },
          });
          if (!comment || comment.status !== 'APPROVED') {
            throw new NotFoundException();
          }
        }

        const duplicateOpen = await tx.contentReport.findFirst({
          where: {
            reporterId: actor.profileId,
            status: 'OPEN',
            ...(input.targetType === 'POST'
              ? { postId: input.targetId }
              : { commentId: input.targetId }),
          },
          select: { id: true },
        });
        if (duplicateOpen) throw new ConflictException();

        const reportId = randomUUID();
        const noteCiphertext =
          note === null
            ? null
            : encryptReportNote(note, actor.profileId, reportId);

        const created = await tx.contentReport.create({
          data: {
            id: reportId,
            reporterId: actor.profileId,
            postId: input.targetType === 'POST' ? input.targetId : null,
            commentId: input.targetType === 'COMMENT' ? input.targetId : null,
            reasonCode: input.reasonCode,
            noteCiphertext,
            status: 'OPEN',
          },
          select: { id: true, status: true, reasonCode: true, createdAt: true },
        });

        await tx.idempotencyKey.create({
          data: {
            ...ledgerWhere,
            requestHash: hash,
            resourceId: created.id,
            resultStatus: 200,
            expiresAt: new Date(now.getTime() + idempotencyLifetime),
          },
        });
        await tx.auditLog.create({
          data: {
            actorId: actor.profileId,
            requestId: actor.requestId,
            occurredAt: now,
            action: 'community_content_reported',
            entityType: 'content_report',
            entityId: created.id,
            metadata: {
              targetType: input.targetType,
              targetId: input.targetId,
              reasonCode: created.reasonCode,
            },
          },
        });
        return {
          id: created.id,
          status: created.status,
          reasonCode: created.reasonCode,
          createdAt: created.createdAt.toISOString(),
        };
      }),
    );
  }

  private async lockActiveUser(
    tx: Prisma.TransactionClient,
    actor: CommunityActor,
  ): Promise<void> {
    const [profile] = await tx.$queryRaw<{ id: string }[]>`
      SELECT id FROM pulih_private.profiles
      WHERE id = ${actor.profileId}::uuid
        AND auth_user_id = ${actor.authUserId}::uuid
        AND status = 'ACTIVE'
        AND adult_confirmed_at IS NOT NULL
      FOR UPDATE`;
    if (!profile) throw new ForbiddenException();

    const [access] = await tx.$queryRaw<{ permitted: boolean }[]>`
      SELECT EXISTS (
        SELECT 1 FROM pulih_private.user_roles ur
        JOIN pulih_private.roles r ON r.id = ur.role_id
        WHERE ur.user_id = ${actor.profileId}::uuid AND r.code = 'USER'
      ) AND (
        SELECT count(*) FROM pulih_private.consents
        WHERE user_id = ${actor.profileId}::uuid
          AND purpose IN ('terms', 'privacy')
          AND revoked_at IS NULL
      ) = 2 AS permitted`;
    if (!access?.permitted) throw new ForbiddenException();
  }

  private async assertWriteAllowed(
    tx: Prisma.TransactionClient,
    userId: string,
  ): Promise<void> {
    const flag = await tx.featureFlag.findUnique({
      where: {
        key_environment: { key: writeFlagKey, environment: writeFlagEnv },
      },
      select: { enabled: true },
    });
    if (!flag?.enabled) {
      throw new CommunityWriteDisabledException();
    }

    const now = new Date();
    const suspended = await tx.sanction.findFirst({
      where: {
        userId,
        action: 'SUSPEND',
        revokedAt: null,
        startsAt: { lte: now },
        OR: [{ endsAt: null }, { endsAt: { gt: now } }],
      },
      select: { id: true },
    });
    if (suspended) {
      throw new ForbiddenException();
    }
  }

  private async blockedUserIds(
    client: Pick<Prisma.TransactionClient, 'userBlock'>,
    userId: string,
  ): Promise<string[]> {
    const rows = await client.userBlock.findMany({
      where: { OR: [{ blockerId: userId }, { blockedId: userId }] },
      select: { blockerId: true, blockedId: true },
    });
    const ids = new Set<string>();
    for (const row of rows) {
      ids.add(row.blockerId === userId ? row.blockedId : row.blockerId);
    }
    return [...ids];
  }

  private async approvedCommentCounts(
    client: Pick<Prisma.TransactionClient, 'comment'>,
    postIds: string[],
    blockedIds: string[],
  ): Promise<Map<string, number>> {
    if (postIds.length === 0) return new Map();
    const grouped = await client.comment.groupBy({
      by: ['postId'],
      where: {
        postId: { in: postIds },
        status: 'APPROVED',
        ...(blockedIds.length > 0 ? { authorId: { notIn: blockedIds } } : {}),
      },
      _count: { _all: true },
    });
    return new Map(grouped.map((row) => [row.postId, row._count._all]));
  }

  private async assertVisibleApprovedPost(
    client: Pick<Prisma.TransactionClient, 'post'>,
    viewerId: string,
    postId: string,
    blockedIds: string[],
  ): Promise<void> {
    const post = await client.post.findUnique({
      where: { id: postId },
      select: { id: true, authorId: true, status: true },
    });
    if (
      !post ||
      post.status !== 'APPROVED' ||
      (post.authorId !== viewerId && blockedIds.includes(post.authorId))
    ) {
      throw new NotFoundException();
    }
  }

  private async withDatabase<T>(operation: () => Promise<T>): Promise<T> {
    try {
      return await operation();
    } catch (error) {
      if (error instanceof HttpException) throw error;
      if (
        typeof error === 'object' &&
        error !== null &&
        'code' in error &&
        (error.code === 'P2002' || error.code === 'P2025')
      ) {
        throw new ConflictException();
      }
      throw new ServiceUnavailableException();
    }
  }
}
