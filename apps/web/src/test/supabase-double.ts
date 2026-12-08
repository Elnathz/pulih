import type { SupabaseClient } from "@supabase/supabase-js";
import { vi } from "vitest";

/**
 * Mutable holder for the mocked browser client.
 *
 * Specs declare `vi.mock("@/lib/supabase/client", () => ({ getSupabaseBrowserClient: () => supabaseDouble.current }))`
 * and set `supabaseDouble.current` per test. `null` means "env not configured",
 * which is the real behaviour when the NEXT_PUBLIC_* values are missing.
 */
export const supabaseDouble: { current: unknown } = { current: null };

export function setSupabaseDouble(client: unknown): void {
  supabaseDouble.current = client as SupabaseClient;
}

export function makeAuthDouble(overrides: Record<string, unknown> = {}) {
  return {
    auth: {
      signInWithPassword: vi.fn().mockResolvedValue({ data: {}, error: null }),
      signInWithOAuth: vi.fn().mockResolvedValue({ data: {}, error: null }),
      signUp: vi.fn().mockResolvedValue({
        data: { session: { access_token: "token" }, user: { id: "u1" } },
        error: null,
      }),
      signOut: vi.fn().mockResolvedValue({ error: null }),
      resend: vi.fn().mockResolvedValue({ data: {}, error: null }),
      resetPasswordForEmail: vi.fn().mockResolvedValue({ data: {}, error: null }),
      updateUser: vi.fn().mockResolvedValue({ data: {}, error: null }),
      getSession: vi.fn().mockResolvedValue({
        data: { session: { access_token: "token" } },
      }),
      getUser: vi.fn().mockResolvedValue({ data: { user: { id: "u1" } } }),
      onAuthStateChange: vi.fn().mockReturnValue({
        data: { subscription: { unsubscribe: vi.fn() } },
      }),
      ...overrides,
    },
  };
}