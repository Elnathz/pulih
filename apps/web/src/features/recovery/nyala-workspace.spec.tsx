import {
  cleanup,
  fireEvent,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { renderWithQueryClient } from "@/test/render";
import {
  makeAuthDouble,
  setSupabaseDouble,
  supabaseDouble,
} from "@/test/supabase-double";
import type { CheckinEntry, RecoverySummary } from "./constants";
import { NyalaWorkspace } from "./nyala-workspace";

vi.mock("@/lib/supabase/client", () => ({
  getSupabaseBrowserClient: () => supabaseDouble.current,
}));

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

function stubAuthenticatedUser() {
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://example.supabase.co");
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "sb_publishable_test");
  setSupabaseDouble(makeAuthDouble());
}

const EMPTY_SUMMARY: RecoverySummary = {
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
};

const ACTIVE_SUMMARY: RecoverySummary = {
  localToday: "2026-12-03",
  asOfDate: "2026-12-02",
  checkinStreak: 4,
  confirmedNoStreak: 3,
  todayProvisional: true,
  confirmedNoDays: 8,
  skippedDays: 2,
  emptyDays: 5,
  totalCheckins: 11,
  milestones: [
    {
      code: "CHECKIN_DAYS_1",
      threshold: 1,
      label: "1 hari check-in",
      unlockedAt: "2026-11-10",
    },
    {
      code: "CHECKIN_DAYS_7",
      threshold: 7,
      label: "7 hari check-in",
      unlockedAt: "2026-11-28",
    },
  ],
};

beforeEach(() => {
  setSupabaseDouble(null);
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  cleanup();
});

describe("NyalaWorkspace", () => {
  it("renders EmptyState when totalCheckins === 0 without fake zero-day celebration", async () => {
    stubAuthenticatedUser();
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL) => {
        const url = String(input);
        if (url.includes("/recovery/summary")) {
          return jsonResponse({ data: EMPTY_SUMMARY });
        }
        if (url.includes("/recovery/checkins")) {
          return jsonResponse({ data: [] });
        }
        throw new Error(`Unexpected request: ${url}`);
      }),
    );

    renderWithQueryClient(<NyalaWorkspace />);

    expect(
      await screen.findByText("Belum ada catatan check-in"),
    ).toBeTruthy();
    expect(screen.getByText(/Check-in hari ini/i)).toBeTruthy();
    expect(
      screen.getByText(/Belum ada milestone yang terbuka/i),
    ).toBeTruthy();
  });

  it("displays dual streaks, provisional today badge, separate skip/empty counts, and earned milestones", async () => {
    stubAuthenticatedUser();
    const olderEntry: CheckinEntry = {
      localDate: "2026-11-10",
      timezoneAtEntry: "Asia/Jakarta",
      gamblingStatus: "NO",
      urgeLevel: 2,
      triggers: ["BOREDOM"],
      note: "Menjaga rutinitas sore",
      revision: 1,
    };

    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.includes("/recovery/summary")) {
        return jsonResponse({ data: ACTIVE_SUMMARY });
      }
      if (url.includes("from=2026-11-01")) {
        return jsonResponse({ data: [olderEntry] });
      }
      if (url.includes("/recovery/checkins")) {
        return jsonResponse({ data: [] });
      }
      throw new Error(`Unexpected request: ${url}`);
    });
    vi.stubGlobal("fetch", fetchMock);

    renderWithQueryClient(<NyalaWorkspace />);

    expect(await screen.findByText(/hari ini belum diisi/i)).toBeTruthy();
    expect(screen.getByText("4 hari")).toBeTruthy();
    expect(screen.getByText("3 hari")).toBeTruthy();
    expect(screen.getByText("8 hari")).toBeTruthy();
    expect(screen.getByText("2 hari")).toBeTruthy();
    expect(screen.getByText("5 hari")).toBeTruthy();

    // Milestones rendered from backend EarnedMilestoneDto[] labels directly.
    expect(screen.getByText("1 hari check-in")).toBeTruthy();
    expect(screen.getByText("7 hari check-in")).toBeTruthy();
    expect(screen.getAllByText("Tercapai · permanen")).toHaveLength(2);

    // Switch calendar to previous month -> loads November and shows read-only card outside 7-day window.
    fireEvent.click(screen.getByRole("button", { name: "Bulan sebelumnya" }));

    const nov10Button = await screen.findByRole("button", {
      name: /10 Nov 2026/i,
    });
    fireEvent.click(nov10Button);

    expect(
      await screen.findByText(/Baca saja · di luar 7 hari terakhir/i),
    ).toBeTruthy();
    expect(screen.getByText("Menjaga rutinitas sore")).toBeTruthy();

    fireEvent.click(
      screen.getByRole("button", { name: /Isi check-in hari ini/i }),
    );
    expect(await screen.findByText(/Check-in hari ini/i)).toBeTruthy();
  });

  it("submits PUT check-in with revision 0 and Idempotency-Key, and surfaces non-punitive Jeda banner on YES/high urge", async () => {
    stubAuthenticatedUser();
    const putHeaders: Array<Record<string, string>> = [];
    const putBodies: unknown[] = [];
    let currentEntries: CheckinEntry[] = [];

    const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      if (url.includes("/recovery/summary")) {
        return jsonResponse({ data: ACTIVE_SUMMARY });
      }
      if (url.includes("/recovery/checkins/") && init?.method === "PUT") {
        const headers = new Headers(init.headers);
        putHeaders.push({
          idempotencyKey: headers.get("Idempotency-Key") ?? "",
        });
        const body = JSON.parse(String(init.body));
        putBodies.push(body);
        const saved: CheckinEntry = {
          localDate: "2026-12-03",
          timezoneAtEntry: "Asia/Jakarta",
          gamblingStatus: body.gamblingStatus,
          urgeLevel: body.urgeLevel,
          triggers: body.triggers,
          note: body.note,
          revision: 1,
        };
        currentEntries = [saved];
        return jsonResponse({
          data: {
            checkin: saved,
            revision: 1,
            newlyUnlockedMilestones: ["CHECKIN_DAYS_14"],
          },
        });
      }
      if (url.includes("/recovery/checkins")) {
        return jsonResponse({ data: currentEntries });
      }
      throw new Error(`Unexpected request: ${url}`);
    });
    vi.stubGlobal("fetch", fetchMock);

    renderWithQueryClient(<NyalaWorkspace />);

    await screen.findByText(/Check-in hari ini/i);

    // Select YES -> shows immediate calm /jeda + /bantuan support banner while milestones remain permanent.
    fireEvent.click(screen.getByRole("button", { name: /Sempat berjudi/i }));
    const banners = await screen.findAllByRole("status");
    const banner = banners.find((item) =>
      within(item).queryByRole("link", { name: /Buka Jeda sekarang/i }),
    );
    expect(banner).toBeTruthy();
    if (banner) {
      expect(
        within(banner).getByRole("link", { name: /Lihat Rujukan Resmi/i }),
      ).toBeTruthy();
    }

    // Pick trigger & urge level 9, then submit.
    const urgeGroup = screen.getByRole("group", {
      name: /Intensitas dorongan pada tanggal ini/i,
    });
    fireEvent.click(
      within(urgeGroup).getByRole("button", { name: /^Intensitas 9 dari 10/i }),
    );
    fireEvent.click(screen.getByLabelText("Stres atau emosi berat"));

    fireEvent.click(
      screen.getByRole("button", { name: "Simpan check-in" }),
    );

    await waitFor(() => {
      expect(putBodies).toHaveLength(1);
    });
    expect(putHeaders[0]?.idempotencyKey).toMatch(/^[0-9a-f-]{36}$/i);
    expect(putBodies[0]).toEqual({
      gamblingStatus: "YES",
      urgeLevel: 9,
      triggers: ["STRESS"],
      note: null,
      revision: 0,
    });

    expect(
      await screen.findByText(/berhasil disimpan \(revisi 1\)/i),
    ).toBeTruthy();
  });

  it("handles 409 conflict by refreshing cache and surfacing retry guidance, and surfaces 422 errors clearly", async () => {
    stubAuthenticatedUser();
    let mode: "conflict" | "domain_error" = "conflict";

    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = String(input);
        if (url.includes("/recovery/summary")) {
          return jsonResponse({ data: ACTIVE_SUMMARY });
        }
        if (url.includes("/recovery/checkins/") && init?.method === "PUT") {
          if (mode === "conflict") {
            return jsonResponse(
              {
                error: {
                  code: "REVISION_CONFLICT",
                  message: "Stale revision",
                  requestId: "req-409",
                },
              },
              409,
            );
          }
          return jsonResponse(
            {
              error: {
                code: "EDIT_WINDOW_EXPIRED",
                message: "Outside 7-day window",
                requestId: "req-422",
              },
            },
            422,
          );
        }
        if (url.includes("/recovery/checkins")) {
          return jsonResponse({ data: [] });
        }
        throw new Error(`Unexpected request: ${url}`);
      }),
    );

    renderWithQueryClient(<NyalaWorkspace />);
    await screen.findByText(/Check-in hari ini/i);

    fireEvent.click(screen.getByRole("button", { name: "Simpan check-in" }));
    expect(
      await screen.findByText(/Data terbaru sudah dimuat/i),
    ).toBeTruthy();

    mode = "domain_error";
    fireEvent.click(screen.getByRole("button", { name: "Simpan check-in" }));
    expect(
      await screen.findByText(/Hanya tanggal hari ini sampai 7 hari terakhir/i),
    ).toBeTruthy();
  });
});
