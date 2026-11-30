import { Injectable, NotFoundException } from '@nestjs/common';
import type { Prisma } from '../../generated/prisma/client.js';
import { PrismaService } from '../database/prisma.service.js';
import type { PublicArticleQuery } from './article.dto.js';
import { articlePage, articlePageBoundary } from './article-page.js';

const categoryFields = { slug: true, name: true } as const;
const summaryFields = {
  id: true, slug: true, title: true, summary: true, kind: true,
  publishedAt: true, reviewedAt: true, category: { select: categoryFields },
} satisfies Prisma.ArticleSelect;

type ArticleSummaryRow = Prisma.ArticleGetPayload<{ select: typeof summaryFields }>;

function publicSummary(row: ArticleSummaryRow) {
  return {
    slug: row.slug, title: row.title, summary: row.summary, kind: row.kind, category: row.category,
    publishedAt: row.publishedAt, reviewedAt: row.reviewedAt, editorialCredit: 'Tim Editorial Pulih',
  };
}

@Injectable()
export class EducationService {
  constructor(private readonly database: PrismaService) {}

  async list(query: PublicArticleQuery) {
    const rows = await this.database.getClient().article.findMany({
      where: {
        status: 'PUBLISHED',
        ...(query.category ? { category: { slug: query.category } } : {}),
        ...(query.search ? { title: { contains: query.search.replace(/[\\%_]/g, '\\$&'), mode: 'insensitive' } } : {}),
        ...articlePageBoundary(query.cursor, 'publishedAt'),
      },
      select: summaryFields,
      orderBy: [{ publishedAt: 'desc' }, { id: 'desc' }],
      take: query.limit + 1,
    });
    const result = articlePage(rows, query.limit, (row) => row.publishedAt);
    return { data: result.data.map(publicSummary), meta: result.meta };
  }

  async detail(slug: string) {
    const row = await this.database.getClient().article.findFirst({
      where: { slug, status: 'PUBLISHED' },
      select: { ...summaryFields, body: true, sources: true },
    });
    if (!row) throw new NotFoundException();
    return { data: { ...publicSummary(row), body: row.body, sources: row.sources } };
  }

  async categories() {
    return { data: await this.database.getClient().articleCategory.findMany({
      select: categoryFields,
      orderBy: { slug: 'asc' },
    }) };
  }
}
