import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { PasswordResetForm } from "./password-reset-form";

afterEach(() => {
  cleanup();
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
});