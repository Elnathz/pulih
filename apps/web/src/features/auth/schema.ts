import { z } from "zod";
import type { ConsentPurpose } from "@pulih/contracts";

/**
 * Client-side form validation for F00 (PRD FR-00.1, FR-00.2).
 * Convenience only: the backend remains the source of truth for uniqueness,
 * role, consent version, and session validity (AGENTS 0.5, TDD 3.3).
 */

// Re-exported so consumers keep importing consent types from this module.
export type { ConsentPurpose };

/**
 * Approved document versions per purpose. `null` means the version has not
 * been decided yet: the backend compares the submitted version exactly against
 * CONSENT_CURRENT_VERSIONS and answers 503 when that config is empty, so a
 * guessed value would fail for every user. Fill these from the deployed config
 * (D-017) — never invent a version string.
 *
 * This map cannot be replaced by `GET /me/consents` yet: that endpoint filters
 * `revokedAt: null`, so a purpose that was never granted has no row and no
 * version. There is no endpoint that exposes the active version. See D-017.
 *
 * `Record<ConsentPurpose, ...>` is the compile-time guard: a new purpose in
 * `@pulih/contracts` breaks `pnpm typecheck` until it is listed here.
 */
// ponytail: hardcoded nulls until an endpoint exposes the active version;
// then drop this map and read the version from the API payload.
export const CONSENT_VERSIONS: Record<ConsentPurpose, string | null> = {
  terms: null,
  privacy: null,
  screening: null,
  intervention: null,
  partner_summary: null,
  notifications: null,
};

export const TIMEZONES = [
  "Asia/Jakarta",
  "Asia/Makassar",
  "Asia/Jayapura",
  "Asia/Pontianak",
  "Asia/Singapore",
  "Asia/Kuala_Lumpur",
  "Asia/Tokyo",
  "Australia/Sydney",
  "Europe/Amsterdam",
  "America/New_York",
] as const;

export const PSEUDONYM_MIN = 3;
/** Backend `BootstrapProfileDto` caps username at 32 characters. */
export const PSEUDONYM_MAX = 32;
export const PASSWORD_MIN = 8;

const pseudonym = z
  .string()
  .trim()
  .min(PSEUDONYM_MIN, `Minimal ${PSEUDONYM_MIN} karakter`)
  .max(PSEUDONYM_MAX, `Maksimal ${PSEUDONYM_MAX} karakter`)
  .regex(/^[a-zA-Z0-9_]+$/, "Hanya huruf, angka, dan garis bawah");

// Convenience sanity check only; the backend `@IsTimeZone()` (Intl-backed) is
// the source of truth (AGENTS 0.5). Accepts multi-segment zones such as
// `America/Argentina/Buenos_Aires` and the bare `UTC` that Intl can resolve, so
// an auto-detected browser zone is never rejected into an unfixable client error.
const timezone = z
  .string()
  .min(1, "Zona waktu wajib dipilih")
  .regex(
    /^(?:UTC|[A-Za-z_]+(?:\/[A-Za-z0-9_+-]+)+)$/,
    "Format zona waktu IANA, mis. Asia/Jakarta",
  );

const adultConsent = z
  .boolean()
  .refine((value) => value, "Konfirmasi usia 18 tahun ke atas wajib");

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
    isAdult: adultConsent,
  })
  .refine((data) => data.password === data.passwordConfirm, {
    path: ["passwordConfirm"],
    message: "Kata sandi belum sama",
  });
export type RegisterInput = z.infer<typeof registerSchema>;

export const bootstrapProfileSchema = z.object({
  pseudonym,
  timezone,
  adultConsent,
});
export type BootstrapProfileInput = z.infer<typeof bootstrapProfileSchema>;

export const requestPasswordResetSchema = z.object({ email });
export type RequestPasswordResetInput = z.infer<
  typeof requestPasswordResetSchema
>;

export const resendVerificationSchema = z.object({ email });
export type ResendVerificationInput = z.infer<typeof resendVerificationSchema>;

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
  timezone,
  hideStreak: z.boolean().optional(),
});
export type ProfileInput = z.infer<typeof profileSchema>;

/**
 * Consent purposes with their UI copy (D-017). The `satisfies` clause types each
 * entry against the contract union, so a typo or a renamed purpose fails
 * `pnpm typecheck` instead of 422-ing at runtime.
 */
export const CONSENT_PURPOSES = [
  { purpose: "terms", label: "Ketentuan Layanan", required: true },
  { purpose: "privacy", label: "Kebijakan Privasi", required: true },
  { purpose: "screening", label: "Menyimpan hasil skrining", required: false },
  {
    purpose: "intervention",
    label: "Menyimpan riwayat Jeda",
    required: false,
  },
  {
    purpose: "partner_summary",
    label: "Berbagi ringkasan ke mitra Karya",
    required: false,
  },
  {
    purpose: "notifications",
    label: "Notifikasi pengingat",
    required: false,
  },
] as const satisfies readonly {
  purpose: ConsentPurpose;
  label: string;
  required: boolean;
}[];

/** Fails typecheck when `@pulih/contracts` adds a purpose this list lacks. */
const _everyPurposeListed: Exclude<
  ConsentPurpose,
  (typeof CONSENT_PURPOSES)[number]["purpose"]
> extends never
  ? true
  : never = true;
void _everyPurposeListed;

/** Purposes the guard requires before non-account features unlock (D-019). */
export const REQUIRED_CONSENT_PURPOSES = CONSENT_PURPOSES.filter(
  (item) => item.required,
).map((item) => item.purpose);

export const recordConsentSchema = z.object({
  purpose: z.enum(
    CONSENT_PURPOSES.map((item) => item.purpose) as [
      ConsentPurpose,
      ...ConsentPurpose[],
    ],
  ),
  version: z.string().min(1).max(64),
  granted: z.boolean(),
  /** Client-generated UUID: reused on retry, identifies the record on revoke (D-018, D-020). */
  consentId: z.string().uuid(),
});
export type RecordConsentInput = z.infer<typeof recordConsentSchema>;