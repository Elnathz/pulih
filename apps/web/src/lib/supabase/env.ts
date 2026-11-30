/**
 * Supabase browser settings from `NEXT_PUBLIC_*` env (TDD 3.2).
 *
 * Returns `null` when either value is missing instead of throwing during module
 * load: a missing env must not break `next build`, prerendering, or a route the
 * user can still read. Callers decide what to show (usually "auth unavailable").
 *
 * The publishable key is safe in the browser. The secret/service-role key must
 * never appear here (AGENTS 0.6, `.env.example` in this app).
 */
export interface SupabaseEnv {
  url: string;
  publishableKey: string;
}

export function readSupabaseEnv(
  env?: Record<string, string | undefined>,
): SupabaseEnv | null {
  // Literal `process.env.NEXT_PUBLIC_*` reads are required in the browser: Next
  // only inlines values that appear as static property accesses, whereas
  // reading through an `env = process.env` parameter evaluates to `{}` in
  // client bundles while still working in middleware.
  const url = (
    env ? env.NEXT_PUBLIC_SUPABASE_URL : process.env.NEXT_PUBLIC_SUPABASE_URL
  )?.trim();
  const publishableKey = (
    env
      ? env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
      : process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
  )?.trim();
  if (!url || !publishableKey) return null;

  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return null;
  }
  // A non-https origin would send the key and the session over plaintext.
  if (parsed.protocol !== "https:") return null;

  return { url: parsed.origin, publishableKey };
}