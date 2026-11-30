import { afterEach, describe, expect, it, vi } from "vitest";
import { readSupabaseEnv } from "./env";

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("readSupabaseEnv", () => {
  it("returns null when either value is missing", () => {
    expect(readSupabaseEnv({})).toBeNull();
    expect(
      readSupabaseEnv({ NEXT_PUBLIC_SUPABASE_URL: "https://x.supabase.co" }),
    ).toBeNull();
    expect(
      readSupabaseEnv({ NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "sb_publishable_x" }),
    ).toBeNull();
  });

  it("returns null for a blank value rather than an empty string", () => {
    expect(
      readSupabaseEnv({
        NEXT_PUBLIC_SUPABASE_URL: "   ",
        NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "sb_publishable_x",
      }),
    ).toBeNull();
  });

  it("accepts an https project url and normalises to its origin", () => {
    expect(
      readSupabaseEnv({
        NEXT_PUBLIC_SUPABASE_URL: "https://lbxwayciquyjskufsyjv.supabase.co/",
        NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "sb_publishable_x",
      }),
    ).toEqual({
      url: "https://lbxwayciquyjskufsyjv.supabase.co",
      publishableKey: "sb_publishable_x",
    });
  });

  it("rejects a plaintext or unparseable url", () => {
    const key = "sb_publishable_x";
    expect(
      readSupabaseEnv({ NEXT_PUBLIC_SUPABASE_URL: "http://localhost:54321", NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: key }),
    ).toBeNull();
    expect(
      readSupabaseEnv({ NEXT_PUBLIC_SUPABASE_URL: "bukan url", NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: key }),
    ).toBeNull();
  });

  it("reads process.env directly when no override map is passed", () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://example.supabase.co");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "sb_publishable_x");

    expect(readSupabaseEnv()).toEqual({
      url: "https://example.supabase.co",
      publishableKey: "sb_publishable_x",
    });
  });
});