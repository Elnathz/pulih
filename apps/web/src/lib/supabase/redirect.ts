/**
 * Sanitizes a post-auth redirect target so only same-origin relative paths are
 * followed. Rejects protocol-relative URLs, backslashes, and control chars to
 * prevent open redirects.
 */
export function resolveContinueTarget(
  value: string | null,
  fallback = "/dashboard",
): string {
  if (!value) return fallback;
  if (
    !value.startsWith("/") ||
    value.startsWith("//") ||
    value.startsWith("/\\") ||
    /[\u0000-\u001f\u007f]/.test(value)
  ) {
    return fallback;
  }
  return value;
}

/**
 * Picks the primary landing workspace from trusted backend roles returned by
 * `GET /me`. Never reads client-controlled metadata (`AGENTS 7.3`).
 */
export function resolveDefaultHomeForRoles(
  roles: readonly string[] | null | undefined,
): string {
  const normalized = new Set((roles ?? []).map((role) => role.toUpperCase()));
  if (normalized.has("ADMIN")) return "/admin";
  if (normalized.has("MODERATOR")) return "/moderation";
  if (normalized.has("PROFESSIONAL")) return "/professional";
  if (normalized.has("PARTNER")) return "/partner";
  return "/dashboard";
}
