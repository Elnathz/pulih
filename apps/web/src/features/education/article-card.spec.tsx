import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import type { PublicArticleSummary } from "@/lib/api/education";
import { ArticleCard } from "./article-card";

afterEach(() => {
  cleanup();
});

const article: PublicArticleSummary = {
  slug: "mengenali-dorongan",
  title: "Mengenali dorongan bermain",
  summary: "Dorongan datang dan pergi. Mengenali pemicunya adalah langkah awal.",
  kind: "INTERNAL",
  category: { slug: "kenali-judol", name: "Kenali Judol" },
  publishedAt: "2026-11-20T03:00:00.000Z",
  reviewedAt: "2026-11-25T03:00:00.000Z",
  editorialCredit: "Tim Editorial Pulih",
};

describe("ArticleCard", () => {
  it("labels the card from the DTO kind instead of a fake read time", () => {
    render(<ArticleCard article={article} />);

    expect(screen.getByText("Mengenali dorongan bermain")).toBeTruthy();
    expect(screen.getByText("Kenali Judol")).toBeTruthy();
    expect(screen.getByText("Artikel Pulih")).toBeTruthy();
    expect(screen.queryByText(/menit baca/)).toBeNull();
  });

  it("labels external articles as a source summary", () => {
    render(<ArticleCard article={{ ...article, kind: "EXTERNAL" }} />);

    expect(screen.getByText("Ringkasan sumber")).toBeTruthy();
  });

  it("links to the detail route using the slug", () => {
    render(<ArticleCard article={article} />);

    const link = screen.getByRole("link", { name: "Mengenali dorongan bermain" });
    expect(link.getAttribute("href")).toBe("/edukasi/mengenali-dorongan");
  });

  it("keeps the reviewed date off the list card", () => {
    render(<ArticleCard article={article} />);

    expect(screen.queryByText(/25 Nov 2026/)).toBeNull();
    expect(screen.queryByText(/Tim Editorial Pulih/)).toBeNull();
  });

  it("uses the generated cover only for a mapped article slug", () => {
    const { container, rerender } = render(
      <ArticleCard
        article={{
          ...article,
          slug: "menghadapi-kekambuhan-tanpa-rasa-bersalah",
        }}
      />,
    );

    const cover = container.querySelector("img");
    expect(cover?.getAttribute("src")).toContain(
      "edukasi-menghadapi-kekambuhan.webp",
    );

    rerender(<ArticleCard article={article} />);
    expect(container.querySelector("img")).toBeNull();
  });
});