import { describe, expect, it } from "vitest";
import { authErrorMessage } from "./auth-errors";

describe("authErrorMessage", () => {
  it("collapses unknown login failures to one message without enumerating accounts", () => {
    expect(authErrorMessage(new Error("Invalid login credentials"), "login")).toBe(
      "Email atau kata sandi tidak cocok.",
    );
    expect(authErrorMessage(new Error("User not found"), "login")).toBe(
      "Email atau kata sandi tidak cocok.",
    );
  });

  it("explains rejected email addresses on register instead of saying password mismatch", () => {
    expect(
      authErrorMessage(new Error('Email address "uji@example.com" is invalid'), "register"),
    ).toBe("Alamat email tidak diterima server. Pakai alamat email aktif yang valid.");
    expect(authErrorMessage(new Error("User already registered"), "register")).toBe(
      "Email ini sudah terdaftar. Coba masuk atau atur ulang kata sandi.",
    );
    expect(authErrorMessage(new Error("Something unexpected"), "register")).toBe(
      "Pendaftaran belum berhasil. Periksa kembali isianmu lalu coba lagi.",
    );
  });
});
