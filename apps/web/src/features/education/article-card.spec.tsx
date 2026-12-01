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
  it("renders title, category, and reviewed date in Indonesian format", () => {
    render(<ArticleCard article={article} />);

    expect(screen.getByText("Mengenali dorongan bermain")).toBeTruthy();
    expect(screen.getByText("Kenali Judol")).toBeTruthy();
    expect(screen.getByText(/25 Nov 2026/)).toBeTruthy();
    expect(screen.getByText(/Tim Editorial Pulih/)).toBeTruthy();
  });

  it("links to the detail route using the slug", () => {
    render(<ArticleCard article={article} />);

    const link = screen.getByRole("link", { name: "Mengenali dorongan bermain" });
    expect(link.getAttribute("href")).toBe("/edukasi/mengenali-dorongan");
  });

  it("labels an external summary differently from an internal article", () => {
    render(<ArticleCard article={{ ...article, kind: "EXTERNAL" }} />);

    expect(screen.getByText("Ringkasan sumber")).toBeTruthy();
  });
});