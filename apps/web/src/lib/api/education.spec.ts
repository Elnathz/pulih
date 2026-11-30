import { afterEach, describe, expect, it, vi } from "vitest";
import {
  getArticle,
  getArticleCategories,
  getArticles,
} from "./education";

const originalFetch = globalThis.fetch;

afterEach(() => {
  globalThis.fetch = originalFetch;
  vi.restoreAllMocks();
});

function stubFetch(response: { status?: number; payload?: unknown }) {
  const status = response.status ?? 200;
  const fn = vi.fn().mockResolvedValue({
    ok: status >= 200 && status < 300,
    status,
    json: async () => response.payload ?? null,
  } as Response);
  globalThis.fetch = fn as unknown as typeof fetch;
  return fn;
}

describe("getArticleCategories", () => {
  it("unwraps the data envelope", async () => {
    stubFetch({
      payload: { data: [{ slug: "kenali-judol", name: "Kenali Judol" }] },
    });

    await expect(getArticleCategories()).resolves.toEqual([
      { slug: "kenali-judol", name: "Kenali Judol" },
    ]);
  });

  it("falls back to an empty list when the envelope has no data", async () => {
    stubFetch({ payload: {} });

    await expect(getArticleCategories()).resolves.toEqual([]);
  });

  it("requests the public categories path with a short revalidate window", async () => {
    const fn = stubFetch({ payload: { data: [] } });

    await getArticleCategories();

    const [url, init] = fn.mock.calls[0] as [string, RequestInit];
    expect(url).toBe("http://localhost:3001/api/v1/education/categories");
    expect(init.next).toEqual({ revalidate: 60 });
    expect(init.headers).toEqual({ Accept: "application/json" });
  });
});

describe("getArticles", () => {
  it("returns the article list with the next cursor", async () => {
    stubFetch({
      payload: { data: [{ slug: "satu" }], meta: { nextCursor: "abc" } },
    });

    const result = await getArticles();

    expect(result.articles).toEqual([{ slug: "satu" }]);
    expect(result.nextCursor).toBe("abc");
  });

  it("returns an empty list and no cursor when meta is missing", async () => {
    stubFetch({ payload: { data: [] } });

    await expect(getArticles()).resolves.toEqual({
      articles: [],
      nextCursor: undefined,
    });
  });

  it("encodes category, search, cursor, and limit into the query string", async () => {
    const fn = stubFetch({ payload: { data: [] } });

    await getArticles({
      category: "kenali-judol",
      search: "dorongan & pemicu",
      cursor: "abc",
      limit: 20,
    });

    const [url] = fn.mock.calls[0] as [string];
    const parsed = new URL(url);
    expect(parsed.pathname).toBe("/api/v1/education/articles");
    expect(parsed.searchParams.get("category")).toBe("kenali-judol");
    expect(parsed.searchParams.get("search")).toBe("dorongan & pemicu");
    expect(parsed.searchParams.get("cursor")).toBe("abc");
    expect(parsed.searchParams.get("limit")).toBe("20");
  });

  it("omits the query string entirely when no filter is given", async () => {
    const fn = stubFetch({ payload: { data: [] } });

    await getArticles();

    const [url] = fn.mock.calls[0] as [string];
    expect(url).toBe("http://localhost:3001/api/v1/education/articles");
  });
});

describe("getArticle", () => {
  it("returns the single article payload", async () => {
    stubFetch({
      payload: {
        data: { slug: "satu", title: "Satu", body: "Baris", sources: [] },
      },
    });

    const article = await getArticle("satu");

    expect(article).toMatchObject({ slug: "satu", title: "Satu" });
  });

  it("returns null for an unpublished slug instead of throwing", async () => {
    stubFetch({ status: 404 });

    await expect(getArticle("tidak-ada")).resolves.toBeNull();
  });

  it("throws on a server failure so the page can show an error state", async () => {
    stubFetch({ status: 503 });

    await expect(getArticle("satu")).rejects.toThrow("503");
  });

  it("escapes the slug in the path", async () => {
    const fn = stubFetch({ payload: { data: {} } });

    await getArticle("a b/c");

    const [url] = fn.mock.calls[0] as [string];
    expect(url).toBe("http://localhost:3001/api/v1/education/articles/a%20b%2Fc");
  });
});