import { cleanup, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { renderWithQueryClient } from "@/test/render";
import { ArticlePanel } from "./article-panel";
import type {
  ArticleCategory,
  EditorialArticle,
  EditorialArticleDetail,
} from "./constants";

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

const CATEGORY: ArticleCategory = { slug: "dasar", name: "Dasar" };

const SUMMARY = {
  id: "99999999-9999-4999-8999-999999999999",
  slug: "mengenal-jeda",
  title: "Mengenal Jeda",
  summary: "Apa itu Jeda dan kapan dipakai.",
  kind: "INTERNAL",
  category: CATEGORY,
  status: "DRAFT",
  revision: 1,
  createdAt: "2026-12-01T04:00:00.000Z",
  updatedAt: "2026-12-01T04:00:00.000Z",
} as unknown as EditorialArticle;

const DETAIL: EditorialArticleDetail = {
  ...SUMMARY,
  status: "PENDING_REVIEW",
  categoryId: "cat-1",
  authorId: "admin-1",
  editorialReviewerId: null,
  body: "Isi artikel yang tenang.",
  sources: [
    { title: "Sumber", publisher: "Penerbit", url: "https://contoh.org/a" },
  ],
  requiresClinicalReview: false,
  reviewReason: null,
  reviewedAt: null,
  publishedAt: null,
  decisionReasons: [],
} as unknown as EditorialArticleDetail;

afterEach(() => {
  vi.unstubAllGlobals();
  cleanup();
});

describe("ArticlePanel", () => {
  it("creates a draft article from the form", async () => {
    const calls: Array<{ url: string; method: string; body?: unknown }> = [];

    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = String(input);
        const method = init?.method ?? "GET";
        if (url.includes("/education/categories")) {
          return jsonResponse({ data: [CATEGORY] });
        }
        if (url.includes("/admin/articles") && method === "POST") {
          calls.push({ url, method, body: JSON.parse(String(init?.body)) });
          return jsonResponse({ data: SUMMARY }, 201);
        }
        if (url.includes("/admin/articles")) {
          return jsonResponse({ data: [] });
        }
        throw new Error(`Unexpected request: ${method} ${url}`);
      }),
    );

    renderWithQueryClient(<ArticlePanel userId="admin-1" />);

    fireEvent.click(await screen.findByRole("button", { name: /Tulis artikel/i }));
    const dialog = await screen.findByRole("dialog");

    fireEvent.change(within(dialog).getByLabelText(/^Slug$/i), {
      target: { value: "mengenal-jeda" },
    });
    fireEvent.change(within(dialog).getByLabelText(/^Judul$/i), {
      target: { value: "Mengenal Jeda" },
    });
    fireEvent.change(within(dialog).getByLabelText(/^Ringkasan$/i), {
      target: { value: "Apa itu Jeda dan kapan dipakai." },
    });
    fireEvent.change(within(dialog).getByLabelText(/^Isi artikel$/i), {
      target: { value: "Isi artikel yang tenang." },
    });
    fireEvent.change(within(dialog).getByLabelText(/Judul sumber 1/i), {
      target: { value: "Sumber" },
    });
    fireEvent.change(within(dialog).getByLabelText(/Penerbit sumber 1/i), {
      target: { value: "Penerbit" },
    });
    fireEvent.change(within(dialog).getByLabelText(/URL sumber 1/i), {
      target: { value: "https://contoh.org/a" },
    });
    fireEvent.click(within(dialog).getByRole("button", { name: /Simpan draf/i }));

    await waitFor(() => expect(calls).toHaveLength(1));
    expect(calls[0].url).toContain("/admin/articles");
    expect(calls[0].body).toMatchObject({
      slug: "mengenal-jeda",
      kind: "INTERNAL",
      category: "dasar",
      title: "Mengenal Jeda",
      requiresClinicalReview: false,
      sources: [
        { title: "Sumber", publisher: "Penerbit", url: "https://contoh.org/a" },
      ],
    });
    expect(await screen.findByText(/Artikel dibuat sebagai draf/i)).toBeTruthy();
  });

  it("publishes a reviewed article after the confirmation checkbox", async () => {
    const calls: Array<{ url: string; body?: unknown }> = [];

    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = String(input);
        const method = init?.method ?? "GET";
        if (url.includes("/education/categories")) {
          return jsonResponse({ data: [CATEGORY] });
        }
        if (url.includes("/publish") && method === "POST") {
          calls.push({ url, body: JSON.parse(String(init?.body)) });
          return jsonResponse({ data: { ...DETAIL, status: "PUBLISHED" } });
        }
        if (url.includes(`/admin/articles/${SUMMARY.id}`)) {
          return jsonResponse({ data: DETAIL });
        }
        if (url.includes("/admin/articles")) {
          return jsonResponse({ data: [SUMMARY] });
        }
        throw new Error(`Unexpected request: ${method} ${url}`);
      }),
    );

    renderWithQueryClient(<ArticlePanel userId="admin-1" />);

    fireEvent.click(await screen.findByRole("button", { name: /Buka artikel/i }));
    const dialog = await screen.findByRole("dialog");
    const confirm = await within(dialog).findByRole("checkbox");
    fireEvent.click(confirm);
    fireEvent.click(within(dialog).getByRole("button", { name: /^Terbitkan$/i }));

    await waitFor(() => expect(calls).toHaveLength(1));
    expect(calls[0].url).toContain(`/admin/articles/${SUMMARY.id}/publish`);
    expect(calls[0].body).toMatchObject({
      revision: 1,
      confirmNoClinicalGuidance: true,
    });
    expect(await screen.findByText(/Status artikel diperbarui/i)).toBeTruthy();
  });

  it("locks a published article and seeds a copy draft instead of editing it", async () => {
    const published = {
      ...DETAIL,
      status: "PUBLISHED",
      publishedAt: "2026-12-02T04:00:00.000Z",
    } as unknown as EditorialArticleDetail;

    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = String(input);
        const method = init?.method ?? "GET";
        if (url.includes("/education/categories")) {
          return jsonResponse({ data: [CATEGORY] });
        }
        if (url.includes(`/admin/articles/${SUMMARY.id}`)) {
          return jsonResponse({ data: published });
        }
        if (url.includes("/admin/articles")) {
          return jsonResponse({ data: [SUMMARY] });
        }
        throw new Error(`Unexpected request: ${method} ${url}`);
      }),
    );

    renderWithQueryClient(<ArticlePanel userId="admin-1" />);

    fireEvent.click(await screen.findByRole("button", { name: /Buka artikel/i }));
    const detail = await screen.findByRole("dialog");

    expect(
      await within(detail).findByText(/Artikel tayang dikunci agar isi publik/i),
    ).toBeTruthy();
    expect(within(detail).queryByRole("button", { name: /^Sunting$/i })).toBeNull();

    fireEvent.click(
      within(detail).getByRole("button", { name: /Buat draf salinan/i }),
    );

    const create = await screen.findByRole("dialog");
    expect((within(create).getByLabelText(/^Slug$/i) as HTMLInputElement).value).toBe(
      "mengenal-jeda-salinan",
    );
    expect((within(create).getByLabelText(/^Judul$/i) as HTMLInputElement).value).toBe(
      "Mengenal Jeda (salinan)",
    );
    expect(
      (within(create).getByLabelText(/^Isi artikel$/i) as HTMLTextAreaElement).value,
    ).toBe("Isi artikel yang tenang.");
  });
});
