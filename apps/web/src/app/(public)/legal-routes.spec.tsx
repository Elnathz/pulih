import { readFileSync } from "node:fs";
import path from "node:path";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { PublicFooter } from "@/components/shell/public-footer";
import {
  PRIVACY_DOCUMENT,
  TERMS_DOCUMENT,
  type LegalDocumentContent,
} from "@/features/legal/legal-documents";
import { isProtectedPath } from "@/middleware";
import KetentuanPage from "./ketentuan/page";
import PrivasiPage from "./privasi/page";

afterEach(() => {
  cleanup();
});

describe("Public legal pages (/ketentuan and /privasi)", () => {
  it.each([
    ["ketentuan", KetentuanPage, TERMS_DOCUMENT],
    ["privasi", PrivasiPage, PRIVACY_DOCUMENT],
  ] as const)("keeps the %s summary separate from the complete document", (_route, Page, legalDocument) => {
    render(<Page />);

    expect(screen.getByText("Berlaku sejak 6 Desember 2026")).toBeTruthy();
    expect(screen.queryByText(legalDocument.version, { exact: false })).toBeNull();
    const fullDocument = screen.getByRole("link", { name: /^Baca (kebijakan|ketentuan) lengkap$/ });
    const target = document.getElementById(fullDocument.getAttribute("href")!.slice(1));
    expect(target?.tagName).toBe("H2");
    expect(target?.closest("details")).toBeNull();

    const summary = screen.getByText("Daftar isi", { selector: "summary" });
    const details = summary.closest("details")!;
    expect(details.open).toBe(false);
    fireEvent.click(summary);
    expect(details.open).toBe(true);

    const contents = within(details).getByRole("navigation", { name: "Daftar isi" });
    const links = within(contents).getAllByRole("link");

    expect(links.map((link) => link.getAttribute("href"))).toEqual(
      legalDocument.sections.map((section) => `#${section.id}`),
    );
    for (const section of legalDocument.sections) {
      const heading = screen.getByRole("heading", { level: 3, name: section.heading });
      expect(heading.id).toBe(section.id);
      expect(heading.tabIndex).toBe(-1);
    }
  });

  it("keeps the original non-clinical and contact clauses in the full terms", () => {
    render(<KetentuanPage />);

    expect(
      screen.getByRole("heading", { level: 1, name: "Ketentuan penggunaan" }),
    ).toBeTruthy();
    expect(screen.getByRole("heading", { name: "Siapa yang bisa pakai Pulih?" })).toBeTruthy();
    expect(
      screen.getByText(/bukan layanan medis, bukan alat diagnosis/i),
    ).toBeTruthy();
    expect(screen.getByText(/senyumbersamapulih@gmail\.com/)).toBeTruthy();
    expect(
      screen.getByRole("link", { name: "Baca Kebijakan Privasi" }).getAttribute("href"),
    ).toBe("/privasi");
  });

  it("keeps the original sensitive data and encryption disclosures in the full policy", () => {
    render(<PrivasiPage />);

    expect(
      screen.getByRole("heading", { level: 1, name: "Privasi dan keamanan" }),
    ).toBeTruthy();
    expect(screen.getByRole("heading", { name: "Bagaimana cara menghapus data?" })).toBeTruthy();
    expect(screen.getByText(/Undang-Undang Pelindungan Data Pribadi/)).toBeTruthy();
    expect(
      screen.getByText(/tidak mengklaim enkripsi ujung-ke-ujung/i),
    ).toBeTruthy();
    expect(screen.getByText(/VPS DEPA/)).toBeTruthy();
    expect(screen.getByText(/Cloudflare/)).toBeTruthy();
    expect(
      screen.getByText(/memilih masuk atau mendaftar melalui Google/i),
    ).toBeTruthy();
    expect(
      screen.getByRole("link", { name: "Baca Ketentuan Layanan" }).getAttribute("href"),
    ).toBe("/ketentuan");
  });

  it("exposes /ketentuan and /privasi publicly in PublicFooter without auth gating", () => {
    expect(isProtectedPath("/ketentuan")).toBe(false);
    expect(isProtectedPath("/privasi")).toBe(false);

    render(<PublicFooter />);
    const termsLink = screen.getByRole("link", { name: "Ketentuan Layanan" });
    const privacyLink = screen.getByRole("link", { name: "Kebijakan Privasi" });
    expect(termsLink.getAttribute("href")).toBe("/ketentuan");
    expect(privacyLink.getAttribute("href")).toBe("/privasi");
    expect(termsLink.className).toContain("focus-visible:outline-ring");
    expect(privacyLink.className).toContain("focus-visible:outline-ring");
  });

  it("keeps docs/legal markdown sources strictly in sync with web legal documents", () => {
    const pairs: Array<{ file: string; doc: LegalDocumentContent }> = [
      { file: "terms-v1.md", doc: TERMS_DOCUMENT },
      { file: "privacy-v1.md", doc: PRIVACY_DOCUMENT },
    ];

    for (const { file, doc } of pairs) {
      const markdown = readFileSync(
        path.resolve(process.cwd(), "../../docs/legal", file),
        "utf8",
      );
      expect(markdown).toContain(`# ${doc.title}`);
      expect(markdown).toContain(`Versi: \`${doc.version}\``);
      expect(markdown).toContain(`Status: ${doc.statusNote}`);
      expect(doc.statusNote).toContain(doc.effectiveDate);
      expect(markdown).not.toContain("Draf untuk review tim");
      expect(markdown).not.toContain("Sebelum aktivasi, pengelola perlu");
      expect(doc.statusNote).not.toContain("Draf");

      const markdownHeadings = markdown
        .split(/\r?\n/)
        .filter((line) => line.startsWith("## "))
        .map((line) => line.slice(3).trim());
      expect(markdownHeadings).toEqual(doc.sections.map((section) => section.heading));
    }
  });
});
