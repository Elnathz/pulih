import { z } from "zod";

/**
 * Client-side form validation for F00 (PRD FR-00.1, FR-00.2).
 * Convenience only: the backend remains the source of truth for uniqueness,
 * role, consent version, and session validity (AGENTS 0.5, TDD 3.3).
 */

// ponytail: consent versions hardcoded until POST /me/consents (WBS 1.8)
// returns authoritative versions; then read them from the API payload.
export const CONSENT_VERSIONS = {
  terms: "2026-11-draft",
  privacy: "2026-11-draft",
} as const;

export const PSEUDONYM_MIN = 3;
export const PSEUDONYM_MAX = 24;
export const PASSWORD_MIN = 8;

const pseudonym = z
  .string()
  .trim()
  .min(PSEUDONYM_MIN, `Minimal ${PSEUDONYM_MIN} karakter`)
  .max(PSEUDONYM_MAX, `Maksimal ${PSEUDONYM_MAX} karakter`)
  .regex(/^[a-zA-Z0-9_]+$/, "Hanya huruf, angka, dan garis bawah");

const email = z
  .string()
  .trim()
  .min(1, "Email wajib diisi")
  .email("Format email belum benar");

const password = z
  .string()
  .min(PASSWORD_MIN, `Minimal ${PASSWORD_MIN} karakter`)
  .max(72, "Maksimal 72 karakter");

export const loginSchema = z.object({
  email,
  password: z.string().min(1, "Kata sandi wajib diisi"),
});
export type LoginInput = z.infer<typeof loginSchema>;

export const registerSchema = z
  .object({
    pseudonym,
    email,
    password,
    passwordConfirm: z.string().min(1, "Ulangi kata sandi"),
    isAdult: z
      .boolean()
      .refine((value) => value, "Konfirmasi usia 18 tahun ke atas wajib"),
    acceptTerms: z
      .boolean()
      .refine((value) => value, "Persetujuan Ketentuan Layanan wajib"),
    acceptPrivacy: z
      .boolean()
      .refine((value) => value, "Persetujuan Kebijakan Privasi wajib"),
  })
  .refine((data) => data.password === data.passwordConfirm, {
    path: ["passwordConfirm"],
    message: "Kata sandi belum sama",
  });
export type RegisterInput = z.infer<typeof registerSchema>;

export const requestPasswordResetSchema = z.object({ email });
export type RequestPasswordResetInput = z.infer<
  typeof requestPasswordResetSchema
>;

/** Used on the reset-link landing page to set a new password. */
export const newPasswordSchema = z
  .object({
    password,
    passwordConfirm: z.string().min(1, "Ulangi kata sandi baru"),
  })
  .refine((data) => data.password === data.passwordConfirm, {
    path: ["passwordConfirm"],
    message: "Kata sandi belum sama",
  });
export type NewPasswordInput = z.infer<typeof newPasswordSchema>;

export const profileSchema = z.object({
  pseudonym,
  timezone: z
    .string()
    .min(1, "Zona waktu wajib dipilih")
    .regex(/^[A-Za-z]+\/[A-Za-z_+-]+$/, "Format zona waktu IANA, mis. Asia/Jakarta"),
});
export type ProfileInput = z.infer<typeof profileSchema>;

/** Consent purposes tracked per TDD 3.3. Revoking stops future sharing only. */
export const CONSENT_PURPOSES = [
  { purpose: "terms", label: "Ketentuan Layanan" },
  { purpose: "privacy", label: "Kebijakan Privasi" },
  { purpose: "screening_storage", label: "Menyimpan hasil skrining" },
  { purpose: "intervention_history", label: "Menyimpan riwayat Jeda" },
  { purpose: "partner_summary", label: "Berbagi ringkasan ke mitra Karya" },
  { purpose: "notifications", label: "Notifikasi pengingat" },
] as const;

export type ConsentPurpose = (typeof CONSENT_PURPOSES)[number]["purpose"];

export const consentToggleSchema = z.object({
  purpose: z.string().min(1),
  granted: z.boolean(),
});
export type ConsentToggleInput = z.infer<typeof consentToggleSchema>;