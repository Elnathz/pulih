import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { makeAuthDouble, setSupabaseDouble, supabaseDouble } from "@/test/supabase-double";
import { PasswordResetForm } from "./password-reset-form";

vi.mock("@/lib/supabase/client", () => ({
  getSupabaseBrowserClient: () => supabaseDouble.current,
}));

afterEach(() => {
  cleanup();
});

beforeEach(() => {
  setSupabaseDouble(null);
});

function ids(element: Element): string[] {
  return (element.getAttribute("aria-describedby") ?? "").split(" ").filter(Boolean);
}

describe("PasswordResetForm", () => {
  it("keeps the hint description when the email is invalid", async () => {
    render(<PasswordResetForm />);
    fireEvent.change(screen.getByLabelText("Email akun"), {
      target: { value: "bukan-email" },
    });
    fireEvent.click(
      screen.getByRole("button", { name: "Kirim tautan atur ulang" }),
    );

    expect(await screen.findByText("Format email belum benar")).toBeTruthy();
    // Regression guard: the hint must not be dropped when an error appears.
    expect(ids(screen.getByLabelText("Email akun"))).toEqual(
      expect.arrayContaining(["email-hint", "email-error"]),
    );
  });

  it("routes recovery emails through /auth/callback?next=/atur-ulang-password", async () => {
    const client = makeAuthDouble();
    setSupabaseDouble(client);

    render(<PasswordResetForm />);
    fireEvent.change(screen.getByLabelText("Email akun"), {
      target: { value: "budi@pulih.id" },
    });
    fireEvent.click(
      screen.getByRole("button", { name: "Kirim tautan atur ulang" }),
    );

    await waitFor(() => {
      expect(client.auth.resetPasswordForEmail).toHaveBeenCalledWith(
        "budi@pulih.id",
        {
          redirectTo: `${window.location.origin}/auth/callback?next=/atur-ulang-password`,
        },
      );
    });
    expect(screen.getByRole("status").textContent).toContain("tautan atur ulang sudah dikirim");
  });

  it("shows rate-limit error instead of false success when Supabase returns 429", async () => {
    const client = makeAuthDouble({
      resetPasswordForEmail: vi.fn().mockResolvedValue({
        data: {},
        error: { status: 429, code: "over_email_send_rate_limit", message: "Email rate limit exceeded" },
      }),
    });
    setSupabaseDouble(client);

    render(<PasswordResetForm />);
    fireEvent.change(screen.getByLabelText("Email akun"), {
      target: { value: "budi@pulih.id" },
    });
    fireEvent.click(
      screen.getByRole("button", { name: "Kirim tautan atur ulang" }),
    );

    const alert = await screen.findByRole("alert");
    expect(alert.textContent).toContain("Terlalu banyak percobaan");
    expect(screen.queryByRole("status")).toBeNull();
  });

  it("shows service error instead of false success when SMTP fails (500)", async () => {
    const client = makeAuthDouble({
      resetPasswordForEmail: vi.fn().mockResolvedValue({
        data: {},
        error: { status: 500, code: "unexpected_failure", message: "Error sending recovery email" },
      }),
    });
    setSupabaseDouble(client);

    render(<PasswordResetForm />);
    fireEvent.change(screen.getByLabelText("Email akun"), {
      target: { value: "budi@pulih.id" },
    });
    fireEvent.click(
      screen.getByRole("button", { name: "Kirim tautan atur ulang" }),
    );

    const alert = await screen.findByRole("alert");
    expect(alert.textContent).toContain("Layanan pengiriman email sedang bermasalah");
    expect(screen.queryByRole("status")).toBeNull();
  });

  it("shows network error when resetPasswordForEmail rejects", async () => {
    const client = makeAuthDouble({
      resetPasswordForEmail: vi.fn().mockRejectedValue(new TypeError("Failed to fetch")),
    });
    setSupabaseDouble(client);

    render(<PasswordResetForm />);
    fireEvent.change(screen.getByLabelText("Email akun"), {
      target: { value: "budi@pulih.id" },
    });
    fireEvent.click(
      screen.getByRole("button", { name: "Kirim tautan atur ulang" }),
    );

    const alert = await screen.findByRole("alert");
    expect(alert.textContent).toContain("Tidak dapat terhubung ke server");
    expect(screen.queryByRole("status")).toBeNull();
  });

  it("keeps generic status for account-enumeration errors like user_not_found", async () => {
    const client = makeAuthDouble({
      resetPasswordForEmail: vi.fn().mockResolvedValue({
        data: {},
        error: { status: 400, code: "user_not_found", message: "User not found" },
      }),
    });
    setSupabaseDouble(client);

    render(<PasswordResetForm />);
    fireEvent.change(screen.getByLabelText("Email akun"), {
      target: { value: "tidak-ada@pulih.id" },
    });
    fireEvent.click(
      screen.getByRole("button", { name: "Kirim tautan atur ulang" }),
    );

    const status = await screen.findByRole("status");
    expect(status.textContent).toContain("tautan atur ulang sudah dikirim");
    expect(screen.queryByRole("alert")).toBeNull();
  });
});