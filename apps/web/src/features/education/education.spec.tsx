import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import type { ArticleSource } from "@/lib/api/education";
import { ArticleBody } from "./article-body";
import { SourcesList } from "./sources-list";

afterEach(() => {
  cleanup();
});

describe("ArticleBody", () => {
  it("keeps line breaks and comfortable reading width for plain text body", () => {
    const { container } = render(<ArticleBody body={"Baris satu\nBaris dua"} />);
    const wrapper = container.firstElementChild as HTMLElement;

    expect(wrapper.className).toContain("whitespace-pre-line");
    expect(wrapper.className).toContain("max-w-prose");
    expect(wrapper.textContent).toBe("Baris satu\nBaris dua");
  });
});

describe("SourcesList", () => {
  const sources: ArticleSource[] = [
    { title: "Laporan tahunan", publisher: "Contoh Publisher", url: "https://example.org/a" },
  ];

  it("opens source links safely in a new tab", () => {
    render(<SourcesList sources={sources} />);

    const link = screen.getByRole("link", { name: "Laporan tahunan" });
    expect(link.getAttribute("href")).toBe("https://example.org/a");
    expect(link.getAttribute("target")).toBe("_blank");
    expect(link.getAttribute("rel")).toBe("noopener noreferrer");
    expect(screen.getByText(/Contoh Publisher/)).toBeTruthy();
  });

  it("renders nothing when there are no sources", () => {
    const { container } = render(<SourcesList sources={[]} />);
    expect(container.firstChild).toBeNull();
  });
});