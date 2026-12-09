/**
 * Route prefixes that require an authenticated session. Shared between
 * Next middleware and client UI (for marking login-required shortcuts).
 */
export const PROTECTED_PREFIXES = [
  "/dashboard",
  "/cerita",
  "/check-in",
  "/karya",
  "/keuangan",
  "/konsultasi",
  "/laporan-saya",
  "/notifikasi",
  "/onboarding",
  "/pengaturan",
  "/recovery",
  "/admin",
  "/moderation",
  "/partner",
  "/professional",
] as const;

export function isProtectedPath(pathname: string): boolean {
  const pathOnly = pathname.split(/[?#]/, 1)[0] ?? pathname;
  return PROTECTED_PREFIXES.some(
    (prefix) => pathOnly === prefix || pathOnly.startsWith(`${prefix}/`),
  );
}
