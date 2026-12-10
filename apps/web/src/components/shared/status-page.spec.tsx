import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ApiClientError } from "@/lib/api/client";
import { ErrorState } from "./error-state";
import { ErrorPageView, NotFoundView } from "./status-page";

afterEach(() => {
  cleanup();
});

describe("ErrorState (Issue #117)", () => {
  it("supports neutral 404 tone with role=status, hides sentinel requestId, and supports secondaryAction", () => {
    render(
      <ErrorState
        tone="neutral"
        eyebrow="Pemberitahuan tidak tersedia"
        title="Pemberitahuan ini tidak tersedia"
        description="Pemberitahuan yang dipilih sudah tidak ada atau tidak dapat diakses dari akun ini."
        requestId="client-network-error"
        secondaryAction={{ label: "Kembali ke Notifikasi", href: "/notifikasi" }}
      />,
    );

    const status = screen.getByRole("status");
    expect(status.textContent).toContain("Pemberitahuan ini tidak tersedia");
    expect(status.textContent).not.toContain("client-network-error");
    expect(status.textContent).not.toContain("Kode rujukan");
    const link = screen.getByRole("link", { name: /Kembali ke Notifikasi/i });
    expect(link.getAttribute("href")).toBe("/notifikasi");
  });

  it("renders warm 429/offline tone with server requestId and calls onRetry", () => {
    const onRetry = vi.fn();
    render(
      <ErrorState
        tone="warm"
        eyebrow="Terlalu banyak permintaan"
        title="Beri jeda sebentar sebelum mencoba lagi"
        description="Permintaan dikirim terlalu cepat. Tunggu beberapa saat, lalu tekan Coba lagi."
        requestId="req-7f9a2c41"
        onRetry={onRetry}
      />,
    );

    const alert = screen.getByRole("alert");
    expect(alert.textContent).toContain("Kode rujukan: req-7f9a2c41");
    fireEvent.click(screen.getByRole("button", { name: /Coba lagi/i }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });
});

describe("NotFoundView & ErrorPageView", () => {
  it("renders public 404 with approved headline, focuses h1, reaches Jeda/Edukasi/Bantuan, and has zero raw HTTP codes", () => {
    render(<NotFoundView context="public" />);

    const heading = screen.getByRole("heading", {
      level: 1,
      name: "Halaman ini tidak tersedia",
    });
    expect(document.activeElement).toBe(heading);
    expect(
      screen.getByRole("link", { name: /Kembali ke Beranda/i }).getAttribute("href"),
    ).toBe("/");
    expect(
      screen.getByRole("link", { name: /Butuh Jeda/i }).getAttribute("href"),
    ).toBe("/jeda");
    expect(
      screen.getByRole("link", { name: /Kenali Judol/i }).getAttribute("href"),
    ).toBe("/edukasi");
    expect(
      screen.getByRole("link", { name: /Bantuan Resmi/i }).getAttribute("href"),
    ).toBe("/bantuan");
    expect(document.body.textContent).not.toMatch(/\b(404|500|502|503|302)\b/);
  });

  it("renders admin 404 inside admin context with Panel Admin & Dashboard CTAs", () => {
    render(<NotFoundView context="admin" />);

    expect(
      screen.getByRole("heading", {
        level: 1,
        name: "Halaman admin tidak ditemukan",
      }),
    ).toBeTruthy();
    expect(
      screen
        .getByRole("link", { name: /Kembali ke Panel Admin/i })
        .getAttribute("href"),
    ).toBe("/admin");
    expect(
      screen.getByRole("link", { name: /Ke Dashboard/i }).getAttribute("href"),
    ).toBe("/dashboard");
  });

  it("renders full-page error boundary with reset, Jeda, and safe requestId", () => {
    const reset = vi.fn();
    const err = new ApiClientError({
      status: 503,
      code: "INTERNAL_ERROR",
      message: "raw server crash",
      requestId: "req-998877",
    });

    render(<ErrorPageView context="user" error={err} reset={reset} />);

    const heading = screen.getByRole("heading", { level: 1 });
    expect(document.activeElement).toBe(heading);
    expect(document.body.textContent).toContain("Kode rujukan: req-998877");
    expect(document.body.textContent).not.toContain("raw server crash");
    expect(document.body.textContent).not.toMatch(/\b503\b/);

    fireEvent.click(screen.getByRole("button", { name: /Coba lagi/i }));
    expect(reset).toHaveBeenCalledTimes(1);
    expect(
      screen.getByRole("link", { name: /Kembali ke Dashboard/i }).getAttribute("href"),
    ).toBe("/dashboard");
    expect(
      screen.getByRole("link", { name: /Butuh Jeda/i }).getAttribute("href"),
    ).toBe("/jeda");
  });

  it("renders NETWORK_UNAVAILABLE full-page without sentinel requestId and without fake offline label", () => {
    const netErr = new ApiClientError({
      status: 503,
      code: "NETWORK_UNAVAILABLE",
      message: "Failed to fetch",
      requestId: "client-network-error",
    });

    render(<ErrorPageView context="public" error={netErr} reset={vi.fn()} />);

    expect(
      screen.getByRole("heading", {
        level: 1,
        name: "Tidak dapat terhubung saat ini",
      }),
    ).toBeTruthy();
    expect(document.body.textContent).not.toContain("client-network-error");
    expect(document.body.textContent).not.toContain("Luring");
    expect(
      screen.getByRole("link", { name: "Buka Jeda" }).getAttribute("href"),
    ).toBe("/jeda");
  });
});
