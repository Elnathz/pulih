import { ApiClientError } from "@/lib/api/client";

export type AuthErrorContext = "login" | "register" | "oauth";

/**
 * Indonesian message for a failed auth step.
 *
 * Supabase distinguishes "email not confirmed", "invalid credentials", and
 * "user already registered". Repeating those on login turns the form into an
 * account-enumeration oracle, so sign-in collapses unknown failures to one
 * generic line. Sign-up uses its own fallback so a rejected address never tells
 * a new user "email or password doesn't match".
 */
export function isProfileSetupRequiredError(error: unknown): boolean {
  return (
    error instanceof ApiClientError &&
    error.status === 409 &&
    error.code === "PROFILE_SETUP_REQUIRED"
  );
}

export function authErrorMessage(
  error: unknown,
  context: AuthErrorContext = "login",
): string {
  if (error instanceof ApiClientError) {
    if (error.status === 401) return "Sesi tidak valid. Masuk lagi.";
    if (error.status === 403) return "Akun belum boleh memakai fitur ini.";
    if (isProfileSetupRequiredError(error)) {
      return "Profil belum dilengkapi. Selesaikan pengaturan profil terlebih dahulu.";
    }
    if (error.status === 409) return "Data sudah tercatat. Muat ulang halaman.";
    if (error.status === 422) return "Data ditolak server. Periksa kembali isianmu.";
    if (error.status === 429) return "Terlalu banyak percobaan. Tunggu sebentar.";
    if (error.status >= 500) {
      return "Server sedang tidak tersedia. Coba lagi beberapa saat.";
    }
    return error.message;
  }

  const message = error instanceof Error ? error.message : String(error);
  const lower = message.toLowerCase();

  if (lower.includes("email not confirmed") || lower.includes("not confirmed")) {
    return "Email belum diverifikasi. Buka tautan di kotak masukmu, lalu masuk lagi.";
  }
  if (lower.includes("rate limit") || lower.includes("too many")) {
    return "Terlalu banyak percobaan. Tunggu sebentar lalu coba lagi.";
  }
  if (lower.includes("password") && lower.includes("least")) {
    return "Kata sandi terlalu lemah. Pakai minimal 8 karakter.";
  }
  if (lower.includes("fetch") || lower.includes("network")) {
    return "Tidak dapat terhubung ke server. Periksa koneksi lalu coba lagi.";
  }

  if (context === "oauth") {
    if (lower.includes("provider") || lower.includes("not enabled")) {
      return "Masuk dengan Google belum aktif di lingkungan ini. Pakai email dan kata sandi.";
    }
    return "Masuk dengan Google belum berhasil. Coba lagi atau pakai email dan kata sandi.";
  }

  if (context === "register") {
    if (lower.includes("already registered")) {
      return "Email ini sudah terdaftar. Coba masuk atau atur ulang kata sandi.";
    }
    if (lower.includes("email") && lower.includes("invalid")) {
      return "Alamat email tidak diterima server. Pakai alamat email aktif yang valid.";
    }
    return "Pendaftaran belum berhasil. Periksa kembali isianmu lalu coba lagi.";
  }

  // Deliberately generic on login: never reveal whether the account exists.
  return "Email atau kata sandi tidak cocok.";
}

/** Shown when the Supabase env is absent, so the form explains instead of failing. */
export const AUTH_UNAVAILABLE_MESSAGE =
  "Login belum dikonfigurasi di lingkungan ini. Hubungi pengelola lingkungan.";
