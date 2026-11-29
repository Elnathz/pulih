import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { LoginForm } from "./login-form";
import { RegisterForm } from "./register-form";

afterEach(() => {
  cleanup();
});

describe("LoginForm", () => {
  it("blocks submit and announces field errors when empty", async () => {
    render(<LoginForm />);
    fireEvent.click(screen.getByRole("button", { name: "Masuk" }));

    await waitFor(() => {
      expect(screen.getByText("Email wajib diisi")).toBeTruthy();
    });
    expect(screen.getByText("Kata sandi wajib diisi")).toBeTruthy();
    expect(
      screen.getByLabelText("Email").getAttribute("aria-invalid"),
    ).toBe("true");
    expect(
      screen.getByLabelText("Email").getAttribute("aria-describedby"),
    ).toBe("email-error");
  });

  it("shows the backend notice after a valid submit instead of pretending to log in", async () => {
    render(<LoginForm />);
    fireEvent.change(screen.getByLabelText("Email"), {
      target: { value: "user@example.com" },
    });
    fireEvent.change(screen.getByLabelText("Kata sandi"), {
      target: { value: "rahasia123" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Masuk" }));

    await waitFor(() => {
      expect(screen.getByRole("status").textContent).toContain(
        "WBS 1.8",
      );
    });
  });
});

describe("RegisterForm", () => {
  const fill = () => {
    fireEvent.change(screen.getByLabelText("Nama samaran"), {
      target: { value: "langit_biru" },
    });
    fireEvent.change(screen.getByLabelText("Email"), {
      target: { value: "user@example.com" },
    });
    fireEvent.change(screen.getByLabelText("Kata sandi"), {
      target: { value: "rahasia123" },
    });
    fireEvent.change(screen.getByLabelText("Ulangi kata sandi"), {
      target: { value: "rahasia123" },
    });
  };

  it("refuses to submit before the adult confirmation is checked", async () => {
    render(<RegisterForm />);
    fill();
    fireEvent.click(screen.getByRole("button", { name: "Buat akun" }));

    await waitFor(() => {
      expect(
        screen.getByText("Konfirmasi usia 18 tahun ke atas wajib"),
      ).toBeTruthy();
    });
    expect(screen.getByLabelText(/Saya berusia 18 tahun/)).toBeTruthy();
  });

  it("requires both consent checkboxes", async () => {
    render(<RegisterForm />);
    fill();
    fireEvent.click(screen.getByLabelText(/Saya berusia 18 tahun/));
    fireEvent.click(screen.getByRole("button", { name: "Buat akun" }));

    await waitFor(() => {
      expect(
        screen.getByText("Persetujuan Ketentuan Layanan wajib"),
      ).toBeTruthy();
    });
    expect(
      screen.getByText("Persetujuan Kebijakan Privasi wajib"),
    ).toBeTruthy();
  });

  it("accepts a fully filled registration", async () => {
    render(<RegisterForm />);
    fill();
    fireEvent.click(screen.getByLabelText(/Saya berusia 18 tahun/));
    fireEvent.click(screen.getByLabelText(/Ketentuan Layanan/));
    fireEvent.click(screen.getByLabelText(/Kebijakan Privasi/));
    fireEvent.click(screen.getByRole("button", { name: "Buat akun" }));

    await waitFor(() => {
      expect(screen.getByRole("status").textContent).toContain("WBS 1.8");
    });
  });
});