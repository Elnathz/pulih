import { cleanup, fireEvent, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { renderWithQueryClient } from "@/test/render";
import {
  makeAuthDouble,
  setSupabaseDouble,
  supabaseDouble,
} from "@/test/supabase-double";
import { ReportStatusLookup } from "./report-status-lookup";

vi.mock("@/lib/supabase/client", () => ({
  getSupabaseBrowserClient: () => supabaseDouble.current,
}));

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

const DETAIL = {
  id: "11111111-1111-4111-8111-111111111111",
  reporterType: "GUEST",
  trackingEnabled: true,
  category: "SITE_URL",
  platform: "Website",
  targetDisplay: "situs[.]judol[.]test",
  description: null,
  observedAt: "2026-12-09T00:00:00.000Z",
  status: "UNDER_REVIEW",
  revision: 2,
  forwardingChannel: null,
  officialReference: null,
  safeSummary: "Kategori: SITE_URL",
  officialChannel: {
    code: "ADUAN_KONTEN",
    name: "Aduan Konten",
    url: "https://aduankonten.id/",
    guidance: "Laporkan konten.",
  },
  nonRewardNotice: "Tidak ada imbalan per laporan.",
  evidences: [],
  statusHistories: [
    {
      id: "h1",
      fromStatus: "SUBMITTED",
      toStatus: "UNDER_REVIEW",
      reasonCode: "OTHER",
      createdAt: "2026-12-09T03:00:00.000Z",
    },
  ],
  createdAt: "2026-12-09T02:00:00.000Z",
  updatedAt: "2026-12-09T03:00:00.000Z",
};

function guestDouble() {
  return makeAuthDouble({
    getUser: vi.fn().mockResolvedValue({ data: { user: null } }),
    getSession: vi.fn().mockResolvedValue({ data: { session: null } }),
  });
}

beforeEach(() => {
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://example.supabase.co");
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "sb_publishable_test");
  setSupabaseDouble(guestDouble());
  window.sessionStorage.clear();
});

afterEach(() => {
  cleanup();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  setSupabaseDouble(null);
  window.sessionStorage.clear();
});

describe("ReportStatusLookup", () => {
  it("sends the pasted token as X-Report-Token and shows the current status", async () => {
    let tokenHeader: string | null = null;
    vi.stubGlobal(
      "fetch",
      vi.fn(async (_input: RequestInfo | URL, init?: RequestInit) => {
        tokenHeader = new Headers(init?.headers).get("X-Report-Token");
        return jsonResponse({ data: DETAIL });
      }),
    );

    renderWithQueryClient(<ReportStatusLookup />);

    fireEvent.change(screen.getByLabelText("Nomor laporan"), {
      target: { value: DETAIL.id },
    });
    fireEvent.change(screen.getByLabelText("Kode lacak"), {
      target: { value: "kode-lacak-panjang-sekali" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Lihat status" }));

    expect((await screen.findAllByText("Sedang ditinjau")).length).toBeGreaterThan(0);
    expect(tokenHeader).toBe("kode-lacak-panjang-sekali");
  });

  it("never puts the token in the request URL", async () => {
    const urls: string[] = [];
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL) => {
        urls.push(String(input));
        return jsonResponse({ data: DETAIL });
      }),
    );

    renderWithQueryClient(<ReportStatusLookup />);

    fireEvent.change(screen.getByLabelText("Nomor laporan"), {
      target: { value: DETAIL.id },
    });
    fireEvent.change(screen.getByLabelText("Kode lacak"), {
      target: { value: "kode-lacak-panjang-sekali" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Lihat status" }));

    await screen.findAllByText("Sedang ditinjau");
    for (const url of urls) {
      expect(url).not.toContain("kode-lacak");
    }
  });

  it("shows the same message for a wrong token and an unknown report id", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () =>
        jsonResponse(
          {
            error: {
              code: "NOT_FOUND",
              message: "Tidak ditemukan.",
              requestId: "req-404",
            },
          },
          404,
        ),
      ),
    );

    renderWithQueryClient(<ReportStatusLookup />);

    fireEvent.change(screen.getByLabelText("Nomor laporan"), {
      target: { value: DETAIL.id },
    });
    fireEvent.change(screen.getByLabelText("Kode lacak"), {
      target: { value: "kode-salah-yang-panjang" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Lihat status" }));

    expect(
      await screen.findByText(/Laporan tidak ditemukan, atau tautan pelacakannya/),
    ).toBeTruthy();
  });

  it("renders the history and the defanged summary as plain text", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => jsonResponse({ data: DETAIL })),
    );

    renderWithQueryClient(<ReportStatusLookup />);

    fireEvent.change(screen.getByLabelText("Nomor laporan"), {
      target: { value: DETAIL.id },
    });
    fireEvent.change(screen.getByLabelText("Kode lacak"), {
      target: { value: "kode-lacak-panjang-sekali" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Lihat status" }));

    const summary = await screen.findByTestId("safe-summary");
    expect(summary.querySelectorAll("a")).toHaveLength(0);
    expect(screen.getAllByText("Sedang ditinjau").length).toBeGreaterThan(0);
    expect(screen.getByText("Riwayat status")).toBeTruthy();
  });

  it("requires both fields before calling the API", async () => {
    const fetchMock = vi.fn(async () => jsonResponse({ data: DETAIL }));
    vi.stubGlobal("fetch", fetchMock);

    renderWithQueryClient(<ReportStatusLookup />);

    fireEvent.click(screen.getByRole("button", { name: "Lihat status" }));

    expect(await screen.findByText("Isi nomor laporan dulu.")).toBeTruthy();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("prefills the last report only when the user asks for it", async () => {
    window.sessionStorage.setItem(
      "pulih.report.last-id",
      DETAIL.id,
    );
    window.sessionStorage.setItem(
      "pulih.report.guest-token",
      JSON.stringify({ [DETAIL.id]: "kode-lacak-panjang-sekali" }),
    );
    const fetchMock = vi.fn(async () => jsonResponse({ data: DETAIL }));
    vi.stubGlobal("fetch", fetchMock);

    renderWithQueryClient(<ReportStatusLookup />);

    // Nothing is read until the user acts, so no request fires on mount.
    expect(fetchMock).not.toHaveBeenCalled();

    fireEvent.click(
      screen.getByRole("button", { name: "Pakai laporan terakhir" }),
    );

    expect(
      (screen.getByLabelText("Kode lacak") as HTMLInputElement).value,
    ).toBe("kode-lacak-panjang-sekali");
  });

  it("refetches when the guest corrects a wrong token and submits again", async () => {
    const sentTokens: Array<string | null> = [];
    vi.stubGlobal(
      "fetch",
      vi.fn(async (_input: RequestInfo | URL, init?: RequestInit) => {
        const token = new Headers(init?.headers).get("X-Report-Token");
        sentTokens.push(token);
        if (token === "token-benar-sekali") {
          return jsonResponse({ data: DETAIL });
        }
        return jsonResponse(
          {
            error: {
              code: "NOT_FOUND",
              message: "Tidak ditemukan.",
              requestId: "req-404",
            },
          },
          404,
        );
      }),
    );

    renderWithQueryClient(<ReportStatusLookup />);

    fireEvent.change(screen.getByLabelText("Nomor laporan"), {
      target: { value: DETAIL.id },
    });
    fireEvent.change(screen.getByLabelText("Kode lacak"), {
      target: { value: "token-keliru-pertama" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Lihat status" }));

    expect(
      await screen.findByText(/Laporan tidak ditemukan, atau tautan pelacakannya/),
    ).toBeTruthy();

    fireEvent.change(screen.getByLabelText("Kode lacak"), {
      target: { value: "token-benar-sekali" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Lihat status" }));

    expect((await screen.findAllByText("Sedang ditinjau")).length).toBeGreaterThan(0);
    expect(sentTokens).toEqual(["token-keliru-pertama", "token-benar-sekali"]);
  });
});
