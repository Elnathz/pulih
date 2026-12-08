import { readFileSync } from "node:fs";
import path from "node:path";
import { cleanup, render, screen } from "@testing-library/react";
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
  it("renders Ketentuan Layanan v2026-11-30-v1 with key non-clinical and contact clauses", () => {
    render(<KetentuanPage />);

    expect(
      screen.getByRole("heading", { level: 1, name: "Ketentuan Layanan Pulih" }),
    ).toBeTruthy();
    expect(screen.getByText("Versi 2026-11-30-v1")).toBeTruthy();
    expect(
      screen.getByText(/bukan layanan medis, bukan alat diagnosis/i),
    ).toBeTruthy();
    expect(screen.getByText(/senyumbersamapulih@gmail\.com/)).toBeTruthy();
    expect(
      screen.getByRole("link", { name: "Baca Kebijakan Privasi" }).getAttribute("href"),
    ).toBe("/privasi");
  });

  it("renders Kebijakan Privasi v2026-12-07-v2 with sensitive data and no-E2EE disclosures", () => {
    render(<PrivasiPage />);

    expect(
      screen.getByRole("heading", { level: 1, name: "Kebijakan Privasi Pulih" }),
    ).toBeTruthy();
    expect(screen.getByText("Versi 2026-12-07-v2")).toBeTruthy();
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
