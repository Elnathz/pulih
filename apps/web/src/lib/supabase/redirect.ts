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
