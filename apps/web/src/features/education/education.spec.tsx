import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import type { ArticleSource } from "@/lib/api/education";
import { ArticleBody } from "./article-body";
import { CalculatorPanel } from "./calculator-panel";
import { SourcesList } from "./sources-list";

afterEach(() => {
  cleanup();
});

describe("ArticleBody", () => {
  it("separates paragraphs while preserving single line breaks and literal markup", () => {
    const { container } = render(
      <ArticleBody body={"Baris satu\r\nBaris dua\r\n \r\n<b>Paragraf dua</b>"} />,
    );

    expect(screen.getAllByRole("paragraph").map((paragraph) => paragraph.textContent))
      .toEqual(["Baris satu\nBaris dua", "<b>Paragraf dua</b>"]);
    expect(container.querySelector("b")).toBeNull();
    expect(container.querySelector("details")).toBeNull();
  });

  it("opens the continuation of a long article at a paragraph break", () => {
    const opening = "Mari mulai dengan memahami kebiasaan kita. ".repeat(26).trim();
    const continuation = "Bagian kedua membahas pilihan yang tersedia. ".repeat(90).trim();
    render(<ArticleBody body={`${opening}\n\n${continuation}`} />);

    const summary = screen.getByText("Baca artikel lengkap");
    const disclosure = summary.closest("details");
    expect(disclosure?.open).toBe(false);
    expect(screen.getByText(opening).closest("details")).toBeNull();
    expect(screen.getByText(continuation).closest("details")).toBe(disclosure);

    fireEvent.click(summary);
    expect(disclosure?.open).toBe(true);
  });

  it("preserves all sentences when folding a single long paragraph", () => {
    const body = "Bagian ini menjelaskan cara membaca panduan dengan mudah. ".repeat(80).trim();
    const { container } = render(<ArticleBody body={body} />);

    expect(container.querySelector("details")).toBeTruthy();
    const parts = [...container.querySelectorAll("p")].map((p) => p.textContent);
    expect(parts).toHaveLength(2);
    expect(parts[0]?.endsWith(".")).toBe(true);
    expect(parts.join(" ")).toBe(body);
  });
});

describe("SourcesList", () => {
  const sources: ArticleSource[] = [
    { title: "Laporan tahunan", publisher: "Contoh Publisher", url: "https://example.org/a" },
  ];

  it("opens source links safely in a new tab", () => {
    render(<SourcesList sources={sources} />);

    const link = screen.getByRole("link", { name: "Laporan tahunan Contoh Publisher" });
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

describe("CalculatorPanel", () => {
  it("shows monthly and yearly estimates for 50.000 x 15", () => {
    render(<CalculatorPanel />);

    const nominalInput = screen.getByLabelText(/Nominal sekali/);
    expect(nominalInput.getAttribute("aria-describedby")).toBe(
      "kalkulator-nominal-hint",
    );
    expect(screen.getByText(/contoh: 50000/i)).toBeTruthy();

    fireEvent.change(nominalInput, {
      target: { value: "50000" },
    });
    fireEvent.change(screen.getByLabelText(/Frekuensi per bulan/), {
      target: { value: "15" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Hitung estimasi" }));

    expect(screen.getByText("Rp 750.000")).toBeTruthy();
    expect(screen.getByText("Rp 9.000.000")).toBeTruthy();
    expect(screen.getByText(/Estimasi, bukan catatan resmi/)).toBeTruthy();
  });

  it("rejects an out-of-range frequency with an accessible error", () => {
    render(<CalculatorPanel />);

    fireEvent.change(screen.getByLabelText(/Nominal sekali/), {
      target: { value: "1000" },
    });
    fireEvent.change(screen.getByLabelText(/Frekuensi per bulan/), {
      target: { value: "40" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Hitung estimasi" }));

    const error = screen.getByRole("alert");
    expect(error.textContent).toContain("31");
    expect(
      screen.getByLabelText(/Frekuensi per bulan/).getAttribute("aria-invalid"),
    ).toBe("true");
  });
});
