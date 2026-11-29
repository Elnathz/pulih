import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { ApiErrorNotice } from "./api-error-notice";
import { ResetPasswordForm } from "./reset-password-form";
import { SessionControls } from "./session-controls";

afterEach(() => {
  cleanup();
});

describe("ResetPasswordForm", () => {
  it("rejects a short password", async () => {
    render(<ResetPasswordForm />);
    fireEvent.change(screen.getByLabelText("Kata sandi baru"), {
      target: { value: "pendek" },
    });
    fireEvent.change(screen.getByLabelText("Ulangi kata sandi baru"), {
      target: { value: "pendek" },
    });
    fireEvent.click(
      screen.getByRole("button", { name: "Simpan kata sandi baru" }),
    );

    expect(await screen.findByText("Minimal 8 karakter")).toBeTruthy();
  });

  it("rejects mismatched confirmation", async () => {
    render(<ResetPasswordForm />);
    fireEvent.change(screen.getByLabelText("Kata sandi baru"), {
      target: { value: "rahasia123" },
    });
    fireEvent.change(screen.getByLabelText("Ulangi kata sandi baru"), {
      target: { value: "rahasia456" },
    });
    fireEvent.click(
      screen.getByRole("button", { name: "Simpan kata sandi baru" }),
    );

    expect(await screen.findByText("Kata sandi belum sama")).toBeTruthy();
  });

  it("accepts a valid new password and shows the backend notice", async () => {
    render(<ResetPasswordForm />);
    fireEvent.change(screen.getByLabelText("Kata sandi baru"), {
      target: { value: "rahasia123" },
    });
    fireEvent.change(screen.getByLabelText("Ulangi kata sandi baru"), {
      target: { value: "rahasia123" },
    });
    fireEvent.click(
      screen.getByRole("button", { name: "Simpan kata sandi baru" }),
    );

    expect(await screen.findByRole("status")).toBeTruthy();
  });
});

describe("SessionControls", () => {
  it("offers sign-in links when signed out", () => {
    render(<SessionControls pseudonym={null} />);
    expect(screen.getByRole("link", { name: "Masuk" }).getAttribute("href")).toBe(
      "/login",
    );
    expect(
      screen.getByRole("link", { name: "Daftar" }).getAttribute("href"),
    ).toBe("/register");
  });

  it("shows the pseudonym and disables sign-out until the backend exists", () => {
    render(<SessionControls pseudonym="langit_biru" />);
    expect(screen.getByText("langit_biru")).toBeTruthy();
    const signOut = screen.getByRole("button", { name: /Keluar/ });
    expect((signOut as HTMLButtonElement).disabled).toBe(true);
  });
});

describe("ApiErrorNotice", () => {
  it("explains rate limiting without blaming the user", () => {
    render(<ApiErrorNotice status={429} />);
    const alert = screen.getByRole("alert");
    expect(alert.textContent).toContain("Terlalu banyak percobaan");
    expect(alert.textContent).toContain("Jeda tetap bisa dibuka");
  });

  it("explains a temporary outage and repeats the reference code", () => {
    render(<ApiErrorNotice status={503} requestId="req-9" />);
    const alert = screen.getByRole("alert");
    expect(alert.textContent).toContain("Layanan sedang tidak tersedia");
    expect(alert.textContent).toContain("req-9");
  });

  it("separates the three meanings of a 409", () => {
    const { rerender } = render(<ApiErrorNotice status={409} context="bootstrap" />);
    expect(screen.getByRole("alert").textContent).toContain(
      "sudah dibuat dengan data berbeda",
    );

    rerender(<ApiErrorNotice status={409} context="consent" />);
    expect(screen.getByRole("alert").textContent).toContain(
      "sudah berubah di tempat lain",
    );

    rerender(<ApiErrorNotice status={409} />);
    expect(screen.getByRole("alert").textContent).toContain(
      "Ada data yang bentrok",
    );
  });

  it("explains that consent recording is not configured yet", () => {
    render(<ApiErrorNotice status={503} context="consent" />);
    const text = screen.getByRole("alert").textContent ?? "";
    expect(text).toContain("belum siap");
    expect(text).toContain("Persetujuan yang sudah ada tidak berubah");
  });

  it("warns that a stale consent version must be reloaded", () => {
    render(<ApiErrorNotice status={422} context="consent" />);
    expect(screen.getByRole("alert").textContent).toContain(
      "Versi dokumen belum cocok",
    );
  });
});