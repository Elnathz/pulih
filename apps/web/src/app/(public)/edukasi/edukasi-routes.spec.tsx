import { act, cleanup, render, screen, within } from "@testing-library/react";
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

async function renderArticle(slug: string) {
  const ui = await ArticlePage({ params: Promise.resolve({ slug }) });
  const result = render(null);
  await act(async () => {
    result.rerender(ui);
  });
  return result;
}

describe("/edukasi list route", () => {
  it("renders published article cards without the calculator or screening banner", async () => {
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
    expect(screen.queryByRole("link", { name: "Mulai skrining anonim" })).toBeNull();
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

  it("shows an article error without rendering the calculator when the API fails", async () => {
    vi.mocked(getArticles).mockRejectedValue(new Error("boom"));

    await renderEdukasi();

    expect(screen.getByText("Artikel belum bisa dimuat")).toBeTruthy();
    expect(
      screen.queryByRole("heading", { name: "Hitung estimasi pengeluaran" }),
    ).toBeNull();
  });
});

describe("/edukasi/[slug] detail route", () => {
  it("renders the article body and its sources", async () => {
    await renderArticle("mengenali-dorongan");

    expect(
      screen.getByRole("heading", {
        name: "Mengenali dorongan bermain",
        level: 1,
      }),
    ).toBeTruthy();
    expect(screen.getByText(/Paragraf pertama/)).toBeTruthy();
    expect(screen.getByRole("link", { name: "Laporan Contoh" })).toBeTruthy();
    expect(getArticle).toHaveBeenCalledWith("mengenali-dorongan");
  });

  it("renders the matching editorial cover on the published detail route", async () => {
    const slug = "mengenali-kanal-bantuan-dan-kapan-menghubungi-profesional";
    vi.mocked(getArticle).mockResolvedValue({ ...detail, slug });

    const { container } = await renderArticle(slug);

    expect(container.querySelector("img")?.getAttribute("src"))
      .toContain("edukasi-kanal-bantuan-profesional.webp");
    expect(container.querySelector("img")?.getAttribute("alt")).toBe("");
    const cover = container.querySelector("figure img");
    expect(cover?.closest("figure")?.previousElementSibling?.tagName).toBe("HEADER");
    expect(cover?.closest(".hidden")).toBeNull();
  });

  it("recommends at most three other original Pulih articles after the sources", async () => {
    const related = { ...summary, slug: "mengenali-pemicu-rawan-dan-pengalihan", title: "Satu kategori" };
    const external = { ...summary, slug: "ringkasan", kind: "EXTERNAL" as const };
    const other = { ...summary, category: categories[1] };
    vi.mocked(getArticles)
      .mockResolvedValueOnce({ articles: [summary, external], nextCursor: "lanjutan-kategori" })
      .mockResolvedValueOnce({ articles: [related] })
      .mockResolvedValueOnce({
        articles: [
          related,
          { ...other, slug: "bacaan-1", title: "Bacaan satu" },
          { ...other, slug: "bacaan-2", title: "Bacaan dua" },
          { ...other, slug: "bacaan-3", title: "Bacaan tiga" },
        ],
      });

    await renderArticle(summary.slug);

    const section = await screen.findByRole("region", { name: "Bacaan berikutnya" });
    const cards = within(section).getByRole("list", { name: "Artikel rekomendasi" });
    expect(cards.querySelector("img")?.getAttribute("src")).toContain("edukasi-mengenali-pemicu-pengalihan.webp");
    const articleLinks = within(section).getAllByRole("link")
      .map((link) => link.getAttribute("href"))
      .filter((href) => href !== "/edukasi");
    expect(articleLinks).toEqual([
      "/edukasi/mengenali-pemicu-rawan-dan-pengalihan",
      "/edukasi/bacaan-1",
      "/edukasi/bacaan-2",
    ]);
    expect(getArticles).toHaveBeenNthCalledWith(2, {
      category: summary.category.slug, cursor: "lanjutan-kategori", limit: 50,
    });
    const sources = screen.getByRole("link", { name: "Laporan Contoh" });
    expect(sources.compareDocumentPosition(section) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it("keeps the article and sources readable when recommendations fail", async () => {
    vi.mocked(getArticles).mockRejectedValue(new Error("Catalog unavailable"));
    await renderArticle(summary.slug);

    expect(screen.getByText(/Paragraf pertama/)).toBeTruthy();
    expect(screen.getByRole("link", { name: "Laporan Contoh" })).toBeTruthy();
    expect(screen.queryByRole("region", { name: "Bacaan berikutnya" })).toBeNull();
  });

  it("makes the story available while recommendations are still loading", async () => {
    vi.mocked(getArticles).mockReturnValue(new Promise(() => {}));
    const page = await Promise.race([
      ArticlePage({ params: Promise.resolve({ slug: summary.slug }) }),
      new Promise<null>((resolve) => setTimeout(() => resolve(null), 250)),
    ]);

    expect(page).not.toBeNull();
    await act(async () => {
      render(page);
    });
    expect(screen.getByText(/Paragraf pertama/)).toBeTruthy();
    expect(screen.queryByRole("region", { name: "Bacaan berikutnya" })).toBeNull();
  });

  it("uses the fallback for a published article without a matching cover", async () => {
    const slug = "constructor";
    vi.mocked(getArticle).mockResolvedValue({ ...detail, slug });

    const { container } = await renderArticle(slug);

    expect(screen.getByRole("heading", { level: 1, name: detail.title })).toBeTruthy();
    expect(container.querySelector("img")).toBeNull();
  });

  it("distinguishes help from reporting and preserves other reviewed sources", async () => {
    const slug = "mengenali-kanal-bantuan-dan-kapan-menghubungi-profesional";
    vi.mocked(getArticle).mockResolvedValue({
      ...detail,
      slug,
      sources: [
        { title: "Healing119", publisher: "Kemenkes", url: "https://healing119.id/" },
        { title: "AduanKonten", publisher: "Komdigi", url: "https://aduankonten.id" },
        ...detail.sources,
      ],
    });
    await renderArticle(slug);

    expect(screen.getByRole("heading", { name: "Kapan mencari bantuan" })).toBeTruthy();
    const help = screen.getByRole("region", { name: "Kanal bantuan" });
    const reporting = screen.getByRole("region", { name: "Kanal pelaporan" });
    expect(within(help).getByRole("link", { name: "Healing119 Kemenkes" })).toBeTruthy();
    expect(within(reporting).getByRole("link", { name: "AduanKonten Komdigi" })).toBeTruthy();
    expect(screen.getByRole("link", { name: "Laporan Contoh" })).toBeTruthy();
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
