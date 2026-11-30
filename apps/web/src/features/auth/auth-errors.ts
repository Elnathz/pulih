import { ApiClientError } from "@/lib/api/client";

/**
 * Indonesian message for a failed auth step.
 *
 * Supabase distinguishes "email not confirmed", "invalid credentials", and
 * "user already registered". Repeating those to the user turns the form into an
 * account-enumeration oracle, so sign-in and reset collapse to one generic
 * line. Only the cases a real user must act on (unverified email, rate limit,
 * network down) get their own text.
 */
export function authErrorMessage(error: unknown): string {
  if (error instanceof ApiClientError) {
    if (error.status === 401) return "Sesi tidak valid. Masuk lagi.";
    if (error.status === 403) return "Akun belum boleh memakai fitur ini.";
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
  // Deliberately generic: never reveal whether the account exists.
  return "Email atau kata sandi tidak cocok.";
}

/** Shown when the Supabase env is absent, so the form explains instead of failing. */
export const AUTH_UNAVAILABLE_MESSAGE =
  "Login belum dikonfigurasi di lingkungan ini. Hubungi pengelola lingkungan.";