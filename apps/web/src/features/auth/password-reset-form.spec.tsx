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
});