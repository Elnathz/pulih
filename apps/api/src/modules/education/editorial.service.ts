import {
  ConflictException, ForbiddenException, Injectable, NotFoundException, UnprocessableEntityException,
} from '@nestjs/common';
import { Prisma } from '../../generated/prisma/client.js';
import type { ArticleStatus } from '../../generated/prisma/enums.js';
import { PrismaService } from '../database/prisma.service.js';
import type {
  ArticleSourceDto, CreateArticleDto, EditorialArticleQuery, PublishArticleDto, ReviewArticleDto, UpdateArticleDto,
} from './article.dto.js';
import { articlePage, articlePageBoundary } from './article-page.js';

export interface EditorialActor {
  id: string;
  requestId: string;
}

const category = { select: { slug: true, name: true } } as const;
const editorSummary = {
  id: true, slug: true, title: true, summary: true, kind: true, status: true,
  revision: true, createdAt: true, updatedAt: true, category,
} satisfies Prisma.ArticleSelect;
const editorDetail = { category } satisfies Prisma.ArticleInclude;
type EditorialRow = Prisma.ArticleGetPayload<{ include: typeof editorDetail }>;

const contentTextFields = ['title', 'summary', 'body'] as const;
const unsupportedMarkup = /[<>]|(?:https?:\/\/|www\.|\]\s*\(|\]\s*:\s*)/i;

function hasUnsupportedText(value: string): boolean {
  return value.includes('\u0000') || unsupportedMarkup.test(value);
}

function verifyEditorialText(input: Partial<CreateArticleDto>): void {
  if (contentTextFields.some((field) => input[field] !== undefined && hasUnsupportedText(input[field]))) {
    throw new UnprocessableEntityException();
  }
}

function normalizedSources(sources: ArticleSourceDto[]) {
  return sources.map(({ title, publisher, url }) => {
    const parsed = URL.parse(url);
    if (!parsed || parsed.protocol !== 'https:' || parsed.username || parsed.password
      || hasUnsupportedText(title) || hasUnsupportedText(publisher)) throw new UnprocessableEntityException();
    return { title, publisher, url: parsed.href };
  });
}

function requireSources(row: EditorialRow): void {
  if (!Array.isArray(row.sources) || row.sources.length === 0) throw new UnprocessableEntityException();
}

function editable(status: ArticleStatus): boolean {
  return status === 'DRAFT' || status === 'REVISION_REQUIRED';
}

async function getArticle(tx: Prisma.TransactionClient, id: string, revision: number): Promise<EditorialRow> {
  const row = await tx.article.findUnique({ where: { id }, include: editorDetail });
  if (!row) throw new NotFoundException();
  if (row.revision !== revision) throw new ConflictException();
  return row;
}

async function categoryId(tx: Prisma.TransactionClient, slug: string): Promise<string> {
  const result = await tx.articleCategory.findUnique({ where: { slug }, select: { id: true } });
  if (!result) throw new UnprocessableEntityException();
  return result.id;
}

async function applyRevision(tx: Prisma.TransactionClient, row: EditorialRow, data: Prisma.ArticleUncheckedUpdateManyInput) {
  const updated = await tx.article.updateMany({
    where: { id: row.id, status: row.status, revision: row.revision },
    data: { ...data, revision: { increment: 1 } },
  });
  if (updated.count !== 1) throw new ConflictException();
  return tx.article.findUniqueOrThrow({ where: { id: row.id }, include: editorDetail });
}

async function auditTransition(tx: Prisma.TransactionClient, actor: EditorialActor, before: EditorialRow, after: EditorialRow) {
  await tx.auditLog.create({
    data: {
      actorId: actor.id, entityType: 'article', entityId: before.id, action: 'article.status_changed',
      requestId: actor.requestId, occurredAt: after.updatedAt,
      metadata: { fromStatus: before.status, toStatus: after.status, reviewedRevision: before.revision,
        hasReason: after.reviewReason !== null },
    },
  });
}

@Injectable()
export class EditorialService {
  constructor(private readonly database: PrismaService) {}

  async list(query: EditorialArticleQuery) {
    const rows = await this.database.getClient().article.findMany({
      select: editorSummary,
      where: { status: query.status, ...articlePageBoundary(query.cursor, 'createdAt') },
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      take: query.limit + 1,
    });
    return articlePage(rows, query.limit, (row) => row.createdAt);
  }

  async detail(id: string) {
    const row = await this.database.getClient().article.findUnique({
      where: { id },
      include: {
        ...editorDetail,
        decisionReasons: { orderBy: { revision: 'desc' }, take: 20, select: { revision: true, reason: true } },
      },
    });
    if (!row) throw new NotFoundException();
    return { data: row };
  }

  create(input: CreateArticleDto, actor: EditorialActor) {
    verifyEditorialText(input);
    const { category: slug, sources, ...content } = input;
    return this.write(async (tx) => ({
      data: await tx.article.create({
        data: { ...content, sources: normalizedSources(sources), authorId: actor.id, categoryId: await categoryId(tx, slug) },
        include: editorDetail,
      }),
    }));
  }

  update(id: string, input: UpdateArticleDto, actor: EditorialActor) {
    verifyEditorialText(input);
    return this.write(async (tx) => {
      const row = await getArticle(tx, id, input.revision);
      if (!editable(row.status)) throw new ConflictException();
      const { category: slug, sources, revision: _revision, ...fields } = input;
      const data: Prisma.ArticleUncheckedUpdateManyInput = {};
      for (const field of ['title', 'summary', 'body', 'kind', 'requiresClinicalReview'] as const) {
        const value = fields[field];
        if (value !== undefined && value !== row[field]) Object.assign(data, { [field]: value });
      }
      if (sources) {
        const normalized = normalizedSources(sources);
        const previous = normalizedSources(row.sources as unknown as ArticleSourceDto[]);
        if (JSON.stringify(previous) !== JSON.stringify(normalized)) data.sources = normalized;
      }
      const substantive = Object.keys(data).length > 0;
      if (fields.slug && fields.slug !== row.slug) data.slug = fields.slug;
      if (slug && slug !== row.category.slug) data.categoryId = await categoryId(tx, slug);
      if (Object.keys(data).length === 0) return { data: row };
      const updated = await applyRevision(tx, row, data);
      if (substantive && actor.id !== row.authorId) {
        await tx.articleEditor.createMany({ data: [{ articleId: id, editorId: actor.id }], skipDuplicates: true });
      }
      return { data: updated };
    });
  }

  submit(id: string, revision: number, actor: EditorialActor) {
    return this.transition(id, revision, actor, (row) => {
      if (!editable(row.status)) throw new ConflictException();
      requireSources(row);
      return { status: 'PENDING_REVIEW', editorialReviewerId: null, reviewedAt: null, reviewReason: null };
    });
  }

  review(id: string, input: ReviewArticleDto, actor: EditorialActor) {
    return this.decide(id, input.revision, actor, { status: input.decision, reviewReason: input.reason });
  }

  publish(id: string, input: PublishArticleDto, actor: EditorialActor) {
    if (input.confirmNoClinicalGuidance !== true) throw new UnprocessableEntityException();
    return this.decide(id, input.revision, actor, { status: 'PUBLISHED', reviewReason: null });
  }

  archive(id: string, revision: number, reason: string, actor: EditorialActor) {
    return this.transition(id, revision, actor, (row) => {
      if (row.status !== 'PUBLISHED') throw new ConflictException();
      return { status: 'ARCHIVED', reviewReason: reason };
    });
  }

  private decide(id: string, revision: number, actor: EditorialActor,
    decision: { status: 'PUBLISHED' | 'REVISION_REQUIRED' | 'REJECTED'; reviewReason: string | null }) {
    return this.transition(id, revision, actor, async (row, tx) => {
      if (row.status !== 'PENDING_REVIEW') throw new ConflictException();
      if (row.authorId === actor.id || await tx.articleEditor.findUnique({
        where: { articleId_editorId: { articleId: id, editorId: actor.id } }, select: { editorId: true },
      })) throw new ForbiddenException();
      const reviewedAt = new Date();
      if (decision.status === 'PUBLISHED') {
        requireSources(row);
        // WBS 2.1 lacks an operational credential-verification workflow for clinical sign-off.
        if (row.requiresClinicalReview) throw new UnprocessableEntityException();
      }
      return {
        ...decision, editorialReviewerId: actor.id, reviewedAt,
        ...(decision.status === 'PUBLISHED' ? { publishedAt: reviewedAt } : {}),
      };
    });
  }

  private transition(id: string, revision: number, actor: EditorialActor,
    change: (row: EditorialRow, tx: Prisma.TransactionClient) =>
    Prisma.ArticleUncheckedUpdateManyInput | Promise<Prisma.ArticleUncheckedUpdateManyInput>) {
    return this.write(async (tx) => {
      const row = await getArticle(tx, id, revision);
      const updated = await applyRevision(tx, row, await change(row, tx));
      if (updated.reviewReason) {
        await tx.articleDecisionReason.create({ data: { articleId: id, revision, reason: updated.reviewReason } });
      }
      await auditTransition(tx, actor, row, updated);
      return { data: updated };
    });
  }

  private async write<T>(operation: (tx: Prisma.TransactionClient) => Promise<T>): Promise<T> {
    try {
      return await this.database.getClient().$transaction(operation);
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') throw new ConflictException();
      throw error;
    }
  }
}
