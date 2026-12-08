import type { components } from "@pulih/contracts";
import { getApiBaseUrl } from "./client";

export type ArticleCategory = components["schemas"]["ArticleCategoryDto"];
export type PublicArticleSummary = components["schemas"]["PublicArticleSummaryDto"];
export type PublicArticle = components["schemas"]["PublicArticleDto"];
export type ArticleSource = components["schemas"]["ArticleSourceDto"];

export interface ArticleListResult {
  articles: PublicArticleSummary[];
  nextCursor?: string;
}

export interface ArticleListParams {
  category?: string;
  search?: string;
  cursor?: string;
  limit?: number;
}

// Public education content is anonymous and may be cached briefly (TDD 5.6).
// 60s keeps a freshly published article from staying stale too long.
const REVALIDATE_SECONDS = 60;

interface Envelope<T> {
  data: T;
  meta?: { nextCursor?: string };
}

/**
 * Server-side read of a public F01 endpoint. Throws on network/HTTP failure so
 * the route can render an honest error state; a 404 is returned as `null`
 * because "not published" is a normal outcome, not an error.
 */
async function readJson<T>(path: string): Promise<Envelope<T> | null> {
  const response = await fetch(`${getApiBaseUrl()}${path}`, {
    headers: { Accept: "application/json" },
    next: { revalidate: REVALIDATE_SECONDS },
  });

  if (response.status === 404) return null;
  if (!response.ok) {
    throw new Error(`Education API responded ${response.status}`);
  }
  return (await response.json()) as Envelope<T>;
}

export async function getArticleCategories(): Promise<ArticleCategory[]> {
  const body = await readJson<ArticleCategory[]>("/education/categories");
  return body?.data ?? [];
}

export async function getArticles(
  params: ArticleListParams = {},
): Promise<ArticleListResult> {
  const query = new URLSearchParams();
  if (params.category) query.set("category", params.category);
  if (params.search) query.set("search", params.search);
  if (params.cursor) query.set("cursor", params.cursor);
  if (params.limit) query.set("limit", String(params.limit));

  const suffix = query.size > 0 ? `?${query}` : "";
  const body = await readJson<PublicArticleSummary[]>(
    `/education/articles${suffix}`,
  );

  return { articles: body?.data ?? [], nextCursor: body?.meta?.nextCursor };
}

export async function getArticle(slug: string): Promise<PublicArticle | null> {
  const body = await readJson<PublicArticle>(
    `/education/articles/${encodeURIComponent(slug)}`,
  );
  return body?.data ?? null;
}