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
  env: Record<string, string | undefined> = process.env,
): SupabaseEnv | null {
  const url = env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const publishableKey = env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim();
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