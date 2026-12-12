import { cleanup, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { isProtectedPath } from "@/middleware";
import { renderWithQueryClient } from "@/test/render";
import {
  makeAuthDouble,
  setSupabaseDouble,
  supabaseDouble,
} from "@/test/supabase-double";
import DashboardPage from "./page";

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

describe("/dashboard protected route", () => {
  it("stays listed under protected middleware prefixes", () => {
    expect(isProtectedPath("/dashboard")).toBe(true);
  });

  it("mounts personalised greeting heading cleanly when signed in", async () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://example.supabase.co");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "sb_publishable_test");
    setSupabaseDouble(makeAuthDouble());
    vi.stubGlobal(
      "fetch",
      vi.fn(async () =>
        new Response(
          JSON.stringify({
            data: {
              localToday: "2026-12-03",
              asOfDate: "2026-12-03",
              timezone: "Asia/Jakarta",
              windowDays: 30,
              generatedAt: "2026-12-03T06:00:00.000Z",
              recovery: {
                localToday: "2026-12-03",
                asOfDate: "2026-12-03",
                todayProvisional: false,
                checkinStreak: 0,
                confirmedNoStreak: 0,
                totalCheckins: 0,
                confirmedNoDays: 0,
                skippedDays: 0,
                emptyDays: 0,
                milestones: [],
                todayStatus: null,
                recentRelapseDate: null,
              },
              triggerPattern: {
                sufficientData: false,
                minRequired: 7,
                sampleSize: 0,
                windowDays: 30,
                topTriggers: [],
                source: "SELF_REPORT_CHECKINS",
                updatedAt: null,
              },
              jeda: {
                consentActive: false,
                totalSessions: 0,
                sessionsInWindow: 0,
                lastSessionAt: null,
                lastTrigger: null,
              },
              karya: {
                available: false,
                activeAssignmentsCount: null,
                confirmedIncomeIdr: null,
                updatedAt: null,
              },
              finance: {
                available: false,
                goalsCount: null,
                actualGoalsTotalIdr: null,
                updatedAt: null,
              },
              consultation: {
                available: false,
                nextAppointmentAt: null,
                updatedAt: null,
              },
              crisisReferral: {
                title: "Rujukan bantuan resmi",
                guidance: "Bantuan resmi tersedia.",
                helpRoute: "/bantuan",
                officialChannelLabel: "Layanan Sejiwa / Healing119 Kemenkes RI",
                officialChannelUrl: "https://healing119.id/",
                emphasized: false,
              },
              actions: [],
              disclaimer: "Ringkasan laporan mandiri.",
            },
          }),
          { status: 200, headers: { "Content-Type": "application/json" } },
        ),
      ),
    );

    renderWithQueryClient(<DashboardPage />);
    expect(
      await screen.findByRole("heading", {
        level: 1,
        name: /Selamat (pagi|siang|sore|malam|datang)/i,
      }),
    ).toBeTruthy();
  });
});
