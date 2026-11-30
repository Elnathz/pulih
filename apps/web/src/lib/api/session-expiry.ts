export const SESSION_EXPIRED_QUERY = "kedaluwarsa";
export const LOGIN_PATH = "/login";

/**
 * Where to send a user whose API call came back 401 (TDD 3.2, plan WBS 1.9
 * Paket 4).
 *
 * Returns null when the path must not be echoed back into `lanjut`: an absolute
 * URL or a protocol-relative `//host` would make the login page an
 * open-redirect primitive, and redirecting while already on `/login` would
 * loop. Only a same-origin path survives.
 */
export function sessionExpiredUrl(pathnameWithSearch: string): string | null {
  const target =
    pathnameWithSearch.startsWith("/") && !pathnameWithSearch.startsWith("//")
      ? pathnameWithSearch
      : "/dashboard";
  if (target === LOGIN_PATH || target.startsWith(`${LOGIN_PATH}?`)) return null;
  return `${LOGIN_PATH}?sesi=${SESSION_EXPIRED_QUERY}&lanjut=${encodeURIComponent(target)}`;
}

/**
 * Client-side counterpart of the middleware gate: a session cookie can expire
 * while the tab is open, so the first 401 hard-navigates to the login page with
 * an explanation. The middleware still covers a cold page load; this only
 * covers a page that is already rendered.
 */
export function redirectIfUnauthorized(status: number): void {
  if (status !== 401) return;
  if (typeof window === "undefined") return;
  const url = sessionExpiredUrl(`${window.location.pathname}${window.location.search}`);
  if (url) window.location.assign(url);
}
