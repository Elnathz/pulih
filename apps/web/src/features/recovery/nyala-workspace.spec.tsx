import {
  cleanup,
  fireEvent,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { renderWithQueryClient } from "@/test/render";
import { queryKeys } from "@/lib/api/query-keys";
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
      code: "FIRST_CHECKIN",
      threshold: 1,
      label: "1 hari check-in",
      unlockedAt: "2026-11-10T04:00:00.000Z",
    },
    {
      code: "CHECKIN_7",
      threshold: 7,
      label: "7 hari check-in",
      unlockedAt: "2026-11-28T05:00:00.000Z",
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
        if (url.includes("/me")) {
          return jsonResponse({ data: { hideStreak: false } });
        }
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
    expect(await screen.findByText(/Check-in hari ini/i)).toBeTruthy();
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
      if (url.includes("/me")) {
        return jsonResponse({ data: { hideStreak: false } });
      }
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
      if (url.includes("/me")) {
        return jsonResponse({ data: { hideStreak: false } });
      }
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
            ...ACTIVE_SUMMARY,
            localDate: "2026-12-03",
            revision: 1,
            totalCheckins: ACTIVE_SUMMARY.totalCheckins + 1,
          },
        });
      }
      if (url.includes("/recovery/checkins")) {
        return jsonResponse({ data: currentEntries });
      }
      throw new Error(`Unexpected request: ${url}`);
    });
    vi.stubGlobal("fetch", fetchMock);

    const { queryClient } = renderWithQueryClient(<NyalaWorkspace />);
    const invalidateSpy = vi.spyOn(queryClient, "invalidateQueries");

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
    expect(invalidateSpy).toHaveBeenCalledWith({
      queryKey: queryKeys.dashboard("u1"),
    });
  });

  it("preserves 409 conflict guidance across revision remount and surfaces 422 errors cleanly", async () => {
    stubAuthenticatedUser();
    let mode: "conflict" | "domain_error" = "conflict";
    let entries: CheckinEntry[] = [];

    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = String(input);
        if (url.includes("/me")) {
          return jsonResponse({ data: { hideStreak: false } });
        }
        if (url.includes("/recovery/summary")) {
          return jsonResponse({ data: ACTIVE_SUMMARY });
        }
        if (url.includes("/recovery/checkins/") && init?.method === "PUT") {
          if (mode === "conflict") {
            entries = [
              {
                localDate: "2026-12-03",
                timezoneAtEntry: "Asia/Jakarta",
                gamblingStatus: "NO",
                urgeLevel: 3,
                triggers: ["STRESS"],
                note: "Isian dari perangkat lain",
                revision: 1,
              },
            ];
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
          return jsonResponse({ data: entries });
        }
        throw new Error(`Unexpected request: ${url}`);
      }),
    );

    renderWithQueryClient(<NyalaWorkspace />);
    await screen.findByText(/Check-in hari ini/i);

    fireEvent.click(screen.getByRole("button", { name: "Simpan check-in" }));
    expect(await screen.findByText(/Koreksi · revisi 1/i)).toBeTruthy();
    expect(screen.getByText(/Data terbaru sudah dimuat/i)).toBeTruthy();
    expect(screen.getByDisplayValue("Isian dari perangkat lain")).toBeTruthy();

    mode = "domain_error";
    fireEvent.click(screen.getByRole("button", { name: "Simpan koreksi" }));
    expect(
      await screen.findByText(/Hanya tanggal hari ini sampai 7 hari terakhir/i),
    ).toBeTruthy();
  });

  it("blocks premature form mount on editWindow error/loading and retries cleanly", async () => {
    stubAuthenticatedUser();
    let failEditWindow = true;

    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL) => {
        const url = String(input);
        if (url.includes("/me")) {
          return jsonResponse({ data: { hideStreak: false } });
        }
        if (url.includes("/recovery/summary")) {
          return jsonResponse({ data: ACTIVE_SUMMARY });
        }
        if (url.includes("/recovery/checkins")) {
          if (failEditWindow) {
            return jsonResponse(
              {
                error: {
                  code: "SERVICE_UNAVAILABLE",
                  message: "Gagal membaca riwayat",
                  requestId: "req-503",
                },
              },
              503,
            );
          }
          return jsonResponse({ data: [] });
        }
        throw new Error(`Unexpected request: ${url}`);
      }),
    );

    renderWithQueryClient(<NyalaWorkspace />);

    expect(
      await screen.findByText("Bagian ini belum bisa dimuat"),
    ).toBeTruthy();
    expect(
      screen
        .getAllByRole("alert")
        .some((el) => el.textContent?.includes("Kode rujukan: req-503")),
    ).toBe(true);
    expect(screen.queryByText(/Gagal membaca riwayat/)).toBeNull();
    expect(screen.getByText("Riwayat bulan ini gagal dimuat dari server.")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Simpan check-in" })).toBeNull();

    failEditWindow = false;
    fireEvent.click(screen.getAllByRole("button", { name: "Coba lagi" })[0]!);
    expect(await screen.findByText(/Check-in hari ini/i)).toBeTruthy();
  });

  it("renders neutral 403 state on Nyala summary without retry button or requestId", async () => {
    stubAuthenticatedUser();
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL) => {
        const url = String(input);
        if (url.includes("/me")) {
          return jsonResponse({ data: { hideStreak: false } });
        }
        return jsonResponse(
          {
            error: {
              code: "FORBIDDEN",
              message: "Consent required",
              requestId: "req-nyala-403",
            },
          },
          403,
        );
      }),
    );

    renderWithQueryClient(<NyalaWorkspace />);

    expect(
      await screen.findByText("Check-in Nyala belum aktif untuk akun ini"),
    ).toBeTruthy();
    expect(screen.getByRole("status")).toBeTruthy();
    expect(screen.queryByRole("alert")).toBeNull();
    expect(screen.queryByRole("button", { name: "Coba lagi" })).toBeNull();
    expect(screen.queryByText(/Kode rujukan/)).toBeNull();
    expect(
      screen.getByRole("link", { name: "Buka Persetujuan Akun" }),
    ).toBeTruthy();
  });

  it("hides streak day numbers calmly when profile hideStreak is enabled", async () => {
    stubAuthenticatedUser();
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL) => {
        const url = String(input);
        if (url.includes("/me")) {
          return jsonResponse({ data: { hideStreak: true } });
        }
        if (url.includes("/recovery/summary")) {
          return jsonResponse({ data: ACTIVE_SUMMARY });
        }
        if (url.includes("/recovery/checkins")) {
          return jsonResponse({ data: [] });
        }
        throw new Error(`Unexpected request: ${url}`);
      }),
    );

    renderWithQueryClient(<NyalaWorkspace />);

    expect(
      await screen.findByText(/Angka streak disembunyikan/i),
    ).toBeTruthy();
    expect(screen.queryByText("4 hari")).toBeNull();
    expect(screen.queryByText("3 hari")).toBeNull();
    expect(screen.getByText(/Total tercatat: 11 hari/i)).toBeTruthy();
    expect(
      screen.getByRole("link", { name: /Atur di Pengaturan/i }).getAttribute("href"),
    ).toBe("/pengaturan");
  });
});
