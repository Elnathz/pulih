"use client";

import { createBrowserClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";
import { readSupabaseEnv } from "./env";

let cached: SupabaseClient | null = null;

/**
 * Browser Supabase client, or `null` when the public env is not configured.
 *
 * `null` rather than a throw: the shell must still render, and the forms show
 * "auth belum dikonfigurasi" instead of crashing the page (AGENTS 9).
 *
 * Sessions live in cookies managed by `@supabase/ssr`, never in localStorage
 * (TDD 3.2).
 */
export function getSupabaseBrowserClient(): SupabaseClient | null {
  if (cached) return cached;
  const env = readSupabaseEnv();
  if (!env) return null;
  cached = createBrowserClient(env.url, env.publishableKey);
  return cached;
}

/** Test seam: forget the cached client so env changes take effect. */
export function resetSupabaseBrowserClient(): void {
  cached = null;
}