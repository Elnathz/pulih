import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { PublicFooter } from "@/components/shell/public-footer";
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

  it("renders Kebijakan Privasi v2026-11-30-v1 with sensitive data and no-E2EE disclosures", () => {
    render(<PrivasiPage />);

    expect(
      screen.getByRole("heading", { level: 1, name: "Kebijakan Privasi Pulih" }),
    ).toBeTruthy();
    expect(screen.getByText("Versi 2026-11-30-v1")).toBeTruthy();
    expect(screen.getByText(/Undang-Undang Pelindungan Data Pribadi/)).toBeTruthy();
    expect(
      screen.getByText(/tidak mengklaim enkripsi ujung-ke-ujung/i),
    ).toBeTruthy();
    expect(screen.getByText(/VPS DEPA/)).toBeTruthy();
    expect(screen.getByText(/Cloudflare/)).toBeTruthy();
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
});
