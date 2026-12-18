import { cleanup, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { isProtectedPath } from "@/middleware";
import { renderWithQueryClient } from "@/test/render";
import {
  makeAuthDouble,
  setSupabaseDouble,
  supabaseDouble,
} from "@/test/supabase-double";
import CheckInPage from "./page";

vi.mock("@/lib/supabase/client", () => ({
  getSupabaseBrowserClient: () => supabaseDouble.current,
}));

beforeEach(() => {
  setSupabaseDouble(null);
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  cleanup();
});

describe("/check-in protected route", () => {
  it("stays listed under protected middleware prefixes", () => {
    expect(isProtectedPath("/check-in")).toBe(true);
  });

  it("mounts NyalaWorkspace heading cleanly when signed in", async () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://example.supabase.co");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "sb_publishable_test");
    setSupabaseDouble(makeAuthDouble());
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL) => {
        const url = String(input);
        if (url.includes("/recovery/summary")) {
          return new Response(
            JSON.stringify({
              data: {
                localToday: "2026-12-03",
                asOfDate: "2026-12-03",
                checkinStreak: 0,
                confirmedNoStreak: 0,
                todayProvisional: false,
                confirmedNoDays: 0,
                skippedDays: 0,
                emptyDays: 0,
                totalCheckins: 0,
                milestones: [],
              },
            }),
            { status: 200, headers: { "Content-Type": "application/json" } },
          );
        }
        return new Response(JSON.stringify({ data: [] }), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        });
      }),
    );

    renderWithQueryClient(<CheckInPage />);
    expect(
      await screen.findByRole("heading", {
        level: 1,
        name: /Nyala · Check-in Harian/i,
      }),
    ).toBeTruthy();
  });
});
