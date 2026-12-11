import { cleanup, fireEvent, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { renderWithQueryClient } from "@/test/render";
import {
  makeAuthDouble,
  setSupabaseDouble,
  supabaseDouble,
} from "@/test/supabase-double";
import type { DashboardData } from "./constants";
import { DashboardWorkspace } from "./dashboard-workspace";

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

const BASE_DASHBOARD: DashboardData = {
  localToday: "2026-12-03",
  asOfDate: "2026-12-02",
  timezone: "Asia/Jakarta",
  windowDays: 30,
  generatedAt: "2026-12-03T06:00:00.000Z",
  recovery: {
    localToday: "2026-12-03",
    asOfDate: "2026-12-02",
    todayProvisional: true,
    checkinStreak: 5,
    confirmedNoStreak: 4,
    totalCheckins: 9,
    confirmedNoDays: 7,
    skippedDays: 1,
    emptyDays: 2,
    milestones: [
      {
        code: "FIRST_CHECKIN",
        threshold: 1,
        label: "1 hari check-in",
        unlockedAt: "2026-11-20T04:00:00.000Z",
      },
    ],
    todayStatus: null,
    recentRelapseDate: "2026-12-01",
    hideStreak: false,
  },
  triggerPattern: {
    sufficientData: false,
    minRequired: 7,
    sampleSize: 4,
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
    title: "Rujukan bantuan resmi selalu terbuka",
    guidance: "Hubungi layanan resmi saat dorongan terasa berat.",
    helpRoute: "/bantuan",
    officialChannelLabel: "Layanan Sejiwa / Healing119 Kemenkes RI",
    officialChannelUrl: "https://healing119.id/",
    emphasized: false,
  },
  actions: [
    {
      code: "IMMEDIATE_HELP",
      priority: 1,
      title: "Bantuan segera selalu tersedia",
      description: "Akses panduan Jeda atau rujukan resmi kapan saja.",
      route: "/bantuan",
      dismissible: true,
      reasonCode: "ALWAYS_AVAILABLE_SUPPORT",
      reasonLabel: "Dukungan segera selalu terbuka",
      source: "SYSTEM_SUPPORT",
      updatedAt: "2026-12-03T06:00:00.000Z",
    },
    {
      code: "DAILY_CHECKIN",
      priority: 2,
      title: "Isi check-in Nyala hari ini",
      description: "Catat kondisi hari ini pada kalender Nyala.",
      route: "/check-in",
      dismissible: true,
      reasonCode: "TODAY_CHECKIN_EMPTY",
      reasonLabel: "Check-in hari ini belum diisi",
      source: "RECOVERY_CHECKINS",
      updatedAt: "2026-12-03T06:00:00.000Z",
    },
  ],
  disclaimer:
    "Ringkasan ini dihitung dari laporan mandiri di akunmu, bukan diagnosis atau prediksi risiko klinis.",
};

beforeEach(() => {
  setSupabaseDouble(null);
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  cleanup();
});

describe("DashboardWorkspace", () => {
  it("renders authoritative Nyala/Jeda summaries, honest unavailable modules without Rp 0, insufficient trigger state, and dismissible actions", async () => {
    stubAuthenticatedUser();
    const requestedUrls: string[] = [];

    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL) => {
        const url = String(input);
        requestedUrls.push(url);
        if (url.includes("windowDays=7")) {
          return jsonResponse({
            data: {
              ...BASE_DASHBOARD,
              windowDays: 7,
              triggerPattern: {
                sufficientData: true,
                minRequired: 7,
                sampleSize: 9,
                windowDays: 7,
                topTriggers: [
                  { trigger: "STRESS", count: 6 },
                  { trigger: "BOREDOM", count: 3 },
                ],
                source: "SELF_REPORT_CHECKINS",
                updatedAt: "2026-12-03T05:00:00.000Z",
              },
              jeda: {
                consentActive: true,
                totalSessions: 4,
                sessionsInWindow: 2,
                lastSessionAt: "2026-12-02T14:00:00.000Z",
                lastTrigger: "STRESS",
              },
              karya: {
                available: true,
                activeAssignmentsCount: 1,
                confirmedIncomeIdr: "350000",
                updatedAt: "2026-12-03T05:00:00.000Z",
              },
              finance: {
                available: true,
                goalsCount: 2,
                actualGoalsTotalIdr: "1500000",
                updatedAt: "2026-12-03T05:00:00.000Z",
              },
            },
          });
        }
        return jsonResponse({ data: BASE_DASHBOARD });
      }),
    );

    renderWithQueryClient(<DashboardWorkspace />);

    expect(
      await screen.findByRole("heading", {
        level: 1,
        name: /Selamat (pagi|siang|sore|malam|datang)/i,
      }),
    ).toBeTruthy();

    // Insufficient trigger state & zero fake Rp 0 on unavailable Sprint 3/4 modules.
    expect(screen.getByText("Data pemicu belum cukup")).toBeTruthy();
    expect(screen.getByText(/4 dari minimal 7/i)).toBeTruthy();
    expect(screen.getAllByText("Belum tersedia")).toHaveLength(3);
    expect(screen.queryByText(/Rp\s*0/)).toBeNull();
    expect(screen.getByText(BASE_DASHBOARD.disclaimer)).toBeTruthy();

    // Dismiss actions one by one -> restore button restores them while CrisisReferralCard remains visible.
    fireEvent.click(
      screen.getByRole("button", {
        name: /Sembunyikan saran: Bantuan segera selalu tersedia/i,
      }),
    );
    fireEvent.click(
      screen.getByRole("button", {
        name: /Sembunyikan saran: Isi check-in Nyala hari ini/i,
      }),
    );
    expect(
      screen.getByText(/Semua saran langkah hari ini sedang kamu sembunyikan/i),
    ).toBeTruthy();
    expect(
      screen.getByRole("link", { name: "Buka Rujukan Resmi" }),
    ).toBeTruthy();

    fireEvent.click(
      screen.getByRole("button", { name: /Tampilkan 2 saran tersembunyi/i }),
    );
    expect(screen.getByText("Isi check-in Nyala hari ini")).toBeTruthy();

    // Switch windowDays -> 7 hari loads populated trigger bars, Jeda summary, and formatted IDR values.
    fireEvent.click(screen.getByRole("button", { name: "7 hari" }));

    expect(await screen.findByText("6 kali tercatat")).toBeTruthy();
    expect(screen.getByText("3 kali tercatat")).toBeTruthy();
    expect(screen.getByText(/2 sesi \(7 hari\)/i)).toBeTruthy();
    expect(screen.getByText("Rp 350.000")).toBeTruthy();
    expect(screen.getByText("Rp 1.500.000")).toBeTruthy();

    await waitFor(() => {
      expect(requestedUrls.some((url) => url.includes("windowDays=7"))).toBe(
        true,
      );
    });
  });

  it("renders neutral 403 state with onboarding link, no retry button, and no requestId", async () => {
    stubAuthenticatedUser();
    vi.stubGlobal(
      "fetch",
      vi.fn(async () =>
        jsonResponse(
          {
            error: {
              code: "FORBIDDEN",
              message: "Consent required",
              requestId: "req-403",
            },
          },
          403,
        ),
      ),
    );

    renderWithQueryClient(<DashboardWorkspace />);

    expect(
      await screen.findByText("Dashboard belum aktif untuk akun ini"),
    ).toBeTruthy();
    expect(screen.getByRole("status")).toBeTruthy();
    expect(screen.queryByRole("alert")).toBeNull();
    expect(screen.queryByText(/`USER`/)).toBeNull();
    expect(screen.queryByText(/Kode rujukan/)).toBeNull();
    expect(screen.queryByText(/req-403/)).toBeNull();
    expect(
      screen.getByRole("link", { name: "Buka Persetujuan Akun" }),
    ).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Coba lagi" })).toBeNull();
  });

  it("renders neutral 404 without retry/requestId and destructive 5xx with retry and server requestId", async () => {
    stubAuthenticatedUser();
    vi.stubGlobal(
      "fetch",
      vi.fn(async () =>
        jsonResponse(
          {
            error: {
              code: "NOT_FOUND",
              message: "Dashboard record not found",
              requestId: "req-404",
            },
          },
          404,
        ),
      ),
    );

    const { unmount } = renderWithQueryClient(<DashboardWorkspace />);

    expect(
      await screen.findByText("Catatan ini tidak tersedia"),
    ).toBeTruthy();
    expect(screen.getByRole("status")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Coba lagi" })).toBeNull();
    expect(screen.queryByText(/Kode rujukan/)).toBeNull();
    expect(screen.queryByText(/Dashboard record not found/)).toBeNull();
    unmount();

    vi.stubGlobal(
      "fetch",
      vi.fn(async () =>
        jsonResponse(
          {
            error: {
              code: "INTERNAL_ERROR",
              message: "raw db pool timeout",
              requestId: "req-503-dash",
            },
          },
          503,
        ),
      ),
    );

    renderWithQueryClient(<DashboardWorkspace />);

    expect(
      await screen.findByText("Bagian ini belum bisa dimuat"),
    ).toBeTruthy();
    expect(screen.getByRole("alert")).toBeTruthy();
    expect(screen.getByText(/Kode rujukan: req-503-dash/)).toBeTruthy();
    expect(screen.queryByText(/raw db pool timeout/)).toBeNull();
    expect(screen.getByRole("button", { name: "Coba lagi" })).toBeTruthy();
  });

  it("hides raw streak numbers calmly when hideStreak is true while keeping milestones", async () => {
    stubAuthenticatedUser();
    vi.stubGlobal(
      "fetch",
      vi.fn(async () =>
        jsonResponse({
          data: {
            ...BASE_DASHBOARD,
            recovery: {
              ...BASE_DASHBOARD.recovery,
              hideStreak: true,
            },
          },
        }),
      ),
    );

    renderWithQueryClient(<DashboardWorkspace />);

    expect(
      await screen.findByText(/Angka streak disembunyikan/i),
    ).toBeTruthy();
    expect(screen.queryByText("5 hari")).toBeNull();
    expect(screen.queryByText("4 hari")).toBeNull();
    expect(screen.getByText(/Total check-in: 9/i)).toBeTruthy();
    expect(screen.getByText(/Milestone: 1/i)).toBeTruthy();
    expect(
      screen.getByRole("link", { name: /Atur di Pengaturan/i }).getAttribute("href"),
    ).toBe("/pengaturan");
  });

  it("hydrates live Finance, Karya, and Consultation data even when /dashboard reports placeholder flags", async () => {
    stubAuthenticatedUser();
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL) => {
        const url = String(input);
        if (url.includes("/finance/summary")) {
          return jsonResponse({
            data: {
              from: "2026-12-01",
              to: "2026-12-03",
              totalIncomeIdr: "750000",
              totalExpenseIdr: "200000",
              netCashflowIdr: "550000",
              gamblingExpenseIdr: "0",
              isDeficit: false,
              byCategory: [],
            },
          });
        }
        if (url.includes("/finance/debts")) {
          return jsonResponse({
            data: [
              {
                id: "debt-1",
                remainingPrincipalIdr: "1250000",
              },
            ],
          });
        }
        if (url.includes("/finance/goals")) {
          return jsonResponse({
            data: [
              {
                id: "goal-1",
                allocatedIdr: "500000",
              },
            ],
          });
        }
        if (url.includes("/karya/jobs")) {
          return jsonResponse({
            data: [
              {
                id: "job-1",
                title: "Audit Dokumen Harian",
                rewardIdr: "180000",
                remainingSlots: 2,
                quota: 4,
                deadlineAt: "2026-12-20T00:00:00.000Z",
                partner: {
                  id: "partner-1",
                  displayName: "Mitra Nusantara",
                  demoOnly: false,
                  status: "VERIFIED",
                  verifiedAt: null,
                },
              },
            ],
          });
        }
        if (url.includes("/appointments")) {
          return jsonResponse({ data: [] });
        }
        return jsonResponse({ data: BASE_DASHBOARD });
      }),
    );

    renderWithQueryClient(<DashboardWorkspace />);

    expect(await screen.findByText("Rp 750.000")).toBeTruthy();
    expect(screen.getByText("Rp 1.250.000")).toBeTruthy();
    expect(screen.getByText("Rp 500.000")).toBeTruthy();
    expect(screen.getByText("Audit Dokumen Harian")).toBeTruthy();
    expect(screen.getByText("Rp 180.000")).toBeTruthy();
    expect(screen.getByText("Lihat jadwal")).toBeTruthy();
    expect(screen.queryByText("Belum tersedia")).toBeNull();
  });
});
