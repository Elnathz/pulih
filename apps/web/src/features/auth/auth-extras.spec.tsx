import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { searchParamsDouble } from "@/test/setup";
import { makeAuthDouble, setSupabaseDouble, supabaseDouble } from "@/test/supabase-double";
import { ApiErrorNotice } from "./api-error-notice";
import { ConfirmEmailForm } from "./confirm-email-form";
import { ExpiredLinkSlot } from "./expired-link-slot";
import { ResendVerificationSlot } from "./resend-verification-slot";
import { ResetPasswordForm } from "./reset-password-form";

vi.mock("@/lib/supabase/client", () => ({
  getSupabaseBrowserClient: () => supabaseDouble.current,
}));

afterEach(() => {
  cleanup();
});

beforeEach(() => {
  setSupabaseDouble(null);
  searchParamsDouble.value = new URLSearchParams();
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

  it("accepts a valid new password and explains the missing recovery session", async () => {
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

    // No Supabase env in this spec, so the form must say so, not claim success.
    expect(await screen.findByRole("alert")).toBeTruthy();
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

describe("ResendVerificationSlot", () => {
  it("validates the email before requesting a resend", async () => {
    render(<ResendVerificationSlot />);
    fireEvent.click(screen.getByRole("button", { name: "Kirim ulang tautan verifikasi" }));

    expect(await screen.findByText("Email wajib diisi")).toBeTruthy();
  });

  it("resends the signup link for the re-entered email without reading the URL", async () => {
    const client = makeAuthDouble();
    setSupabaseDouble(client);

    render(<ResendVerificationSlot />);
    fireEvent.change(screen.getByLabelText("Email akun"), {
      target: { value: "budi@pulih.id" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Kirim ulang tautan verifikasi" }));

    await waitFor(() => {
      expect(client.auth.resend).toHaveBeenCalledWith({
        type: "signup",
        email: "budi@pulih.id",
        options: {
          emailRedirectTo: `${window.location.origin}/auth/callback`,
        },
      });
    });
    expect(screen.getByRole("status").textContent).toContain("tautan baru sudah dikirim");
  });
});

describe("ExpiredLinkSlot", () => {
  it("renders a destructive notice only when tautan=kedaluwarsa", () => {
    const { rerender } = render(<ExpiredLinkSlot message="Tautan kedaluwarsa." />);
    expect(screen.queryByRole("alert")).toBeNull();

    searchParamsDouble.value = new URLSearchParams("tautan=kedaluwarsa");
    rerender(<ExpiredLinkSlot message="Tautan kedaluwarsa." />);
    expect(screen.getByRole("alert").textContent).toContain("Tautan kedaluwarsa.");
  });

  it("distinguishes a broken link (tidak-lengkap) from an expired one", () => {
    searchParamsDouble.value = new URLSearchParams("tautan=tidak-lengkap");
    render(
      <ExpiredLinkSlot
        title="Tautan tidak berlaku"
        message="kedaluwarsa"
        incompleteTitle="Tautan belum lengkap"
        incompleteMessage="tidak lengkap"
      />,
    );
    const alert = screen.getByRole("alert").textContent ?? "";
    expect(alert).toContain("Tautan belum lengkap");
    expect(alert).toContain("tidak lengkap");
    expect(alert).not.toContain("kedaluwarsa");
  });
});

describe("ConfirmEmailForm", () => {
  it("renders a POST form carrying the token when the link is complete", () => {
    searchParamsDouble.value = new URLSearchParams({
      token_hash: "hash-9",
      type: "email",
      next: "/dashboard",
    });
    const { container } = render(<ConfirmEmailForm />);

    const form = container.querySelector("form");
    expect(form?.getAttribute("method")).toBe("post");
    expect(form?.getAttribute("action")).toBe("/auth/callback");
    expect(
      (container.querySelector("input[name=token_hash]") as HTMLInputElement)
        ?.value,
    ).toBe("hash-9");
    expect(
      screen.getByRole("button", { name: "Konfirmasi email sekarang" }),
    ).toBeTruthy();
  });

  it("explains a link with no token instead of posting", () => {
    searchParamsDouble.value = new URLSearchParams({ type: "email" });
    const { container } = render(<ConfirmEmailForm />);
    expect(container.querySelector("form")).toBeNull();
    expect(screen.getByRole("alert").textContent).toContain("Tautan belum lengkap");
    expect(
      screen.getByRole("link", { name: "Kirim ulang tautan verifikasi" }).getAttribute(
        "href",
      ),
    ).toBe("/verifikasi-email");
  });

  it("switches to reset copy and a /lupa-password recovery link for type=recovery", () => {
    searchParamsDouble.value = new URLSearchParams({
      token_hash: "hash-r",
      type: "recovery",
      next: "/atur-ulang-password",
    });
    render(<ConfirmEmailForm />);

    expect(
      screen.getByRole("button", { name: "Lanjut atur ulang kata sandi" }),
    ).toBeTruthy();
    expect(
      screen.queryByRole("button", { name: "Konfirmasi email sekarang" }),
    ).toBeNull();
  });

  it("points an incomplete recovery link to /lupa-password, not email verification", () => {
    searchParamsDouble.value = new URLSearchParams({ type: "recovery" });
    render(<ConfirmEmailForm />);
    expect(
      screen.getByRole("link", { name: "Minta tautan atur ulang baru" }).getAttribute(
        "href",
      ),
    ).toBe("/lupa-password");
    expect(screen.queryByRole("link", { name: "Kirim ulang tautan verifikasi" })).toBeNull();
  });

  it("disables the button after submit so a double click cannot burn the token twice", () => {
    searchParamsDouble.value = new URLSearchParams({
      token_hash: "hash-9",
      type: "email",
    });
    const { container } = render(<ConfirmEmailForm />);
    fireEvent.submit(container.querySelector("form") as HTMLFormElement);

    expect(
      (screen.getByRole("button", { name: "Konfirmasi email sekarang" }) as HTMLButtonElement)
        .disabled,
    ).toBe(true);
  });
});