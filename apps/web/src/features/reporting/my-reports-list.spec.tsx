import { cleanup, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { renderWithQueryClient } from "@/test/render";
import {
  makeAuthDouble,
  setSupabaseDouble,
  supabaseDouble,
} from "@/test/supabase-double";
import { MyReportsList } from "./my-reports-list";

vi.mock("@/lib/supabase/client", () => ({
  getSupabaseBrowserClient: () => supabaseDouble.current,
}));

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

const SUMMARY = {
  id: "11111111-1111-4111-8111-111111111111",
  category: "SITE_URL",
  platform: "Website",
  targetDisplay: "situs[.]judol[.]test",
  status: "UNDER_REVIEW",
  revision: 2,
  observedAt: "2026-12-09T00:00:00.000Z",
  forwardingChannel: null,
  officialChannel: {
    code: "ADUAN_KONTEN",
    name: "Aduan Konten",
    url: "https://aduankonten.id/",
    guidance: "Laporkan konten.",
  },
  evidenceCount: 1,
  createdAt: "2026-12-09T02:00:00.000Z",
  updatedAt: "2026-12-09T03:00:00.000Z",
};

beforeEach(() => {
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://example.supabase.co");
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "sb_publishable_test");
  setSupabaseDouble(makeAuthDouble());
});

afterEach(() => {
  cleanup();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  setSupabaseDouble(null);
});

describe("MyReportsList", () => {
  it("lists the caller's own reports with a status label", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => jsonResponse({ data: [SUMMARY] })),
    );

    renderWithQueryClient(<MyReportsList />);

    expect(await screen.findByText("Website")).toBeTruthy();
    expect(screen.getByText("Sedang ditinjau")).toBeTruthy();
    expect(screen.getByText("situs[.]judol[.]test")).toBeTruthy();
  });

  it("shows an empty state that points back at the report form", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => jsonResponse({ data: [] })),
    );

    renderWithQueryClient(<MyReportsList />);

    expect(await screen.findByText("Belum ada laporan")).toBeTruthy();
    const links = screen.getAllByRole("link", { name: "Buat laporan baru" });
    expect(links.length).toBeGreaterThan(0);
    for (const link of links) expect(link.getAttribute("href")).toBe("/lapor");
  });

  it("does not call the API before a session exists", async () => {
    setSupabaseDouble(
      makeAuthDouble({
        getUser: vi.fn().mockResolvedValue({ data: { user: null } }),
        getSession: vi.fn().mockResolvedValue({ data: { session: null } }),
      }),
    );
    const fetchMock = vi.fn(async () => jsonResponse({ data: [] }));
    vi.stubGlobal("fetch", fetchMock);

    renderWithQueryClient(<MyReportsList />);

    await waitFor(() => {
      expect(
        screen.getByText("Sesi akun belum aktif"),
      ).toBeTruthy();
    });
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
