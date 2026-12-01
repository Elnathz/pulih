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