import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { PublicHeader } from "@/components/shell/public-header";
import { isProtectedPath } from "@/middleware";
import BantuanPage from "./bantuan/page";
import FiturPage from "./fitur/page";
import PublicLayout from "./layout";
import HomePage from "./page";

vi.mock("next/navigation", () => ({
  usePathname: () => "/",
}));

vi.mock("next/server", () => ({
  connection: vi.fn().mockResolvedValue(undefined),
}));

vi.mock("@/lib/api/education", () => ({
  getArticles: vi.fn().mockRejectedValue(new Error("offline")),
}));

afterEach(() => {
  cleanup();
});

describe("Public routes WBS 2.2.1 (/, /bantuan, FAQ, skip link)", () => {
  it("keeps /, /fitur, /bantuan, and /lapor publicly accessible without login", () => {
    expect(isProtectedPath("/")).toBe(false);
    expect(isProtectedPath("/fitur")).toBe(false);
    expect(isProtectedPath("/bantuan")).toBe(false);
    expect(isProtectedPath("/lapor")).toBe(false);
  });

  it("renders skip link targeting #konten in PublicHeader and main#konten in PublicLayout", () => {
    render(
      <PublicLayout>
        <p>Isi halaman</p>
      </PublicLayout>,
    );

    const skipLink = screen.getByRole("link", {
      name: /langsung ke konten utama/i,
    });
    expect(skipLink.getAttribute("href")).toBe("#konten");

    const main = screen.getByRole("main");
    expect(main.getAttribute("id")).toBe("konten");
    expect(screen.getByText("Isi halaman")).toBeTruthy();

    cleanup();
    const { container } = render(<PublicHeader />);
    expect(container.querySelector('a[href="#konten"]')).not.toBeNull();
  });

  it("renders HomePage hero, Jeda <= 2 clicks CTA, FAQ disclosures, and no false claims", () => {
    const { container } = render(
      <PublicLayout>
        <HomePage />
      </PublicLayout>,
    );

    expect(
      screen.getByRole("heading", {
        level: 1,
        name: /masa depan bukan taruhan.*satu langkah setiap hari/i,
      }),
    ).toBeTruthy();

    const jedaCta = screen.getByRole("link", { name: /butuh jeda sekarang/i });
    expect(jedaCta.getAttribute("href")).toBe("/jeda");
    expect(
      screen.getByRole("link", { name: /kenali diri \(anonim\)/i }).getAttribute("href"),
    ).toBe("/skrining");
    expect(
      screen.getByRole("link", { name: /^kenali judol$/i }).getAttribute("href"),
    ).toBe("/edukasi");

    // FAQ items rendered via native accessible <details>/<summary>.
    expect(container.querySelectorAll("details").length).toBeGreaterThanOrEqual(
      5,
    );
    expect(
      screen.getByText(/apakah pulih menggantikan dokter, psikolog/i),
    ).toBeTruthy();

    // Lima pilar explorer: one tab per pillar and a combined panel title.
    expect(screen.getAllByRole("tab")).toHaveLength(5);
    expect(screen.getByText("Pemulihan Perilaku: Jeda & Nyala")).toBeTruthy();

    // External official links must use noopener noreferrer and omit false promises.
    const text = container.textContent ?? "";
    expect(text).not.toMatch(/24\/7|pertama di dunia/i);
    expect(text).toMatch(/tidak memberikan diagnosis medis/i);
    const externalLinks = container.querySelectorAll('a[target="_blank"]');
    expect(externalLinks.length).toBeGreaterThanOrEqual(2);
    for (const anchor of externalLinks) {
      expect(anchor.getAttribute("rel")).toContain("noopener");
      expect(anchor.getAttribute("rel")).toContain("noreferrer");
    }
  });

  it("renders BantuanPage with verified official channels, safe rel attrs, and honest P1 status", () => {
    const { container } = render(<BantuanPage />);

    expect(
      screen.getByRole("heading", {
        level: 1,
        name: /bantuan resmi dan rujukan tepercaya saat kamu membutuhkannya/i,
      }),
    ).toBeTruthy();

    for (const label of [
      "Healing119",
      "AduanKonten",
      "CekRekening",
      "Sikapi Uangmu",
    ]) {
      expect(screen.getByText(label)).toBeTruthy();
    }

    // Healing119 card surfaces the honest operating-hours summary (PRD FR-06.1).
    expect(
      screen.getByText(/jam operasional mengikuti ketentuan resmi penyelenggara/i),
    ).toBeTruthy();

    expect(
      screen.getByText(/direktori konselor terverifikasi di dalam pulih belum dibuka/i),
    ).toBeTruthy();

    const text = container.textContent ?? "";
    expect(text).not.toMatch(/24\/7|24 jam|pertama di dunia/i);

    const externalLinks = container.querySelectorAll('a[target="_blank"]');
    expect(externalLinks).toHaveLength(4);
    for (const anchor of externalLinks) {
      expect(anchor.getAttribute("rel")).toContain("noopener");
      expect(anchor.getAttribute("rel")).toContain("noreferrer");
    }
  });

  it("renders FiturPage with non-clinical/non-wallet boundaries and no false duration claims", () => {
    const { container } = render(<FiturPage />);

    expect(
      screen.getByRole("heading", {
        level: 1,
        name: /ruang kerja tenang untuk menata ulang kendali diri/i,
      }),
    ).toBeTruthy();
    expect(screen.getByText("Bukan Layanan Medis")).toBeTruthy();
    expect(screen.getByText("Bukan Dompet Digital atau Escrow")).toBeTruthy();
    expect(screen.getByText("Bukan Alat Pengawasan")).toBeTruthy();

    const text = container.textContent ?? "";
    expect(text).not.toMatch(/24\/7|24 jam|jeda 3 menit/i);
  });
});
