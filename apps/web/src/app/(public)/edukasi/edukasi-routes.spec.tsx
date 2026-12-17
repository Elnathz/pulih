import { cleanup, render, screen } from "@testing-library/react";
import { notFound } from "next/navigation";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { PublicArticle, PublicArticleSummary } from "@/lib/api/education";
import ArticleNotFound from "./[slug]/not-found";
import ArticlePage, { generateMetadata } from "./[slug]/page";
import EdukasiPage from "./page";

vi.mock("@/lib/api/education", () => ({
  getArticleCategories: vi.fn(),
  getArticles: vi.fn(),
  getArticle: vi.fn(),
}));

const {
  getArticle,
  getArticleCategories,
  getArticles,
} = await import("@/lib/api/education");

const categories = [
  { slug: "kenali-judol", name: "Kenali Judol" },
  { slug: "pemulihan", name: "Pemulihan" },
];

const summary: PublicArticleSummary = {
  slug: "mengenali-dorongan",
  title: "Mengenali dorongan bermain",
  summary: "Dorongan datang dan pergi.",
  kind: "INTERNAL",
  category: { slug: "kenali-judol", name: "Kenali Judol" },
  publishedAt: "2026-11-20T03:00:00.000Z",
  reviewedAt: "2026-11-25T03:00:00.000Z",
  editorialCredit: "Tim Editorial Pulih",
};

const detail: PublicArticle = {
  ...summary,
  body: "Paragraf pertama.\nParagraf kedua.",
  sources: [
    { title: "Laporan", publisher: "Contoh", url: "https://example.org/a" },
  ],
};

beforeEach(() => {
  vi.mocked(getArticleCategories).mockResolvedValue(categories);
  vi.mocked(getArticles).mockResolvedValue({ articles: [summary] });
  vi.mocked(getArticle).mockResolvedValue(detail);
});

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

async function renderEdukasi(params: Record<string, string> = {}) {
  const ui = await EdukasiPage({ searchParams: Promise.resolve(params) });
  return render(ui);
}

describe("/edukasi list route", () => {
  it("renders a published article card without the calculator", async () => {
    await renderEdukasi();

    expect(
      screen.getByRole("heading", {
        name: "Bacaan tenang untuk memahami kebiasaan dan pemulihan",
        level: 1,
      }),
    ).toBeTruthy();
    expect(screen.getByText("Mengenali dorongan bermain")).toBeTruthy();
    expect(
      screen.queryByRole("heading", { name: "Hitung estimasi pengeluaran" }),
    ).toBeNull();
    expect(screen.queryByText("Simulasi dana lokal")).toBeNull();
  });

  it("shows the not-yet-published placeholder when the list is empty", async () => {
    vi.mocked(getArticles).mockResolvedValue({ articles: [] });

    await renderEdukasi();

    expect(screen.getByText("Belum ada artikel terbit")).toBeTruthy();
    expect(screen.queryByText("Tidak ada artikel yang cocok")).toBeNull();
  });

  it("shows the no-match empty state when a filter is active", async () => {
    vi.mocked(getArticles).mockResolvedValue({ articles: [] });

    await renderEdukasi({ search: "tidak-ada-yang-cocok" });

    expect(screen.getByText("Tidak ada artikel yang cocok")).toBeTruthy();
    expect(screen.getByRole("link", { name: "Reset pencarian" })).toBeTruthy();
    expect(screen.queryByText("Belum ada artikel terbit")).toBeNull();
  });

  it("passes the trimmed search and category through to the API", async () => {
    await renderEdukasi({ search: "  dorongan  ", category: "pemulihan" });

    expect(getArticles).toHaveBeenCalledWith({
      category: "pemulihan",
      search: "dorongan",
      cursor: undefined,
    });
  });

  it("renders a cursor link when the API returns a next page", async () => {
    vi.mocked(getArticles).mockResolvedValue({
      articles: [summary],
      nextCursor: "next-1",
    });

    await renderEdukasi({ category: "kenali-judol" });

    const link = screen.getByRole("link", {
      name: "Muat artikel berikutnya",
    });
    expect(link.getAttribute("href")).toBe(
      "/edukasi?category=kenali-judol&cursor=next-1",
    );
  });

  it("keeps the anonymous screening banner available when the API fails", async () => {
    vi.mocked(getArticles).mockRejectedValue(new Error("boom"));

    await renderEdukasi();

    expect(screen.getByText("Artikel belum bisa dimuat")).toBeTruthy();
    expect(
      screen.getByRole("link", { name: "Mulai skrining anonim" }),
    ).toBeTruthy();
    expect(
      screen.queryByRole("heading", { name: "Hitung estimasi pengeluaran" }),
    ).toBeNull();
  });
});

describe("/edukasi/[slug] detail route", () => {
  it("renders the article body and its sources", async () => {
    const ui = await ArticlePage({
      params: Promise.resolve({ slug: "mengenali-dorongan" }),
    });
    render(ui);

    expect(
      screen.getByRole("heading", {
        name: "Mengenali dorongan bermain",
        level: 1,
      }),
    ).toBeTruthy();
    expect(screen.getByText(/Paragraf pertama/)).toBeTruthy();
    expect(screen.getByRole("link", { name: "Laporan" })).toBeTruthy();
    expect(getArticle).toHaveBeenCalledWith("mengenali-dorongan");
  });

  it("calls notFound() when the slug is not a published article", async () => {
    vi.mocked(getArticle).mockResolvedValue(null);
    const sentinel = new Error("NEXT_NOT_FOUND");
    vi.mocked(notFound).mockImplementation(() => {
      throw sentinel;
    });

    await expect(
      ArticlePage({ params: Promise.resolve({ slug: "tidak-ada" }) }),
    ).rejects.toBe(sentinel);
    expect(notFound).toHaveBeenCalled();

    const meta = await generateMetadata({
      params: Promise.resolve({ slug: "tidak-ada" }),
    });
    expect(meta.robots).toEqual({ index: false, follow: false });
  });

  it("renders ArticleNotFound with focused h1, Jeda/edukasi navigation, and zero raw HTTP codes", () => {
    render(<ArticleNotFound />);

    const heading = screen.getByRole("heading", {
      level: 1,
      name: "Artikel tidak tersedia",
    });
    expect(document.activeElement).toBe(heading);
    expect(
      screen.getByRole("link", { name: /Lihat semua artikel/i }).getAttribute("href"),
    ).toBe("/edukasi");
    expect(
      screen.getByRole("link", { name: /Butuh Jeda/i }).getAttribute("href"),
    ).toBe("/jeda");
    expect(document.body.textContent).not.toMatch(/\b(404|500|502|503|302)\b/);
  });
});