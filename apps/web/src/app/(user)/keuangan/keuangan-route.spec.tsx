import { cleanup, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { isProtectedPath } from "@/middleware";
import { renderWithQueryClient } from "@/test/render";
import {
  makeAuthDouble,
  setSupabaseDouble,
  supabaseDouble,
} from "@/test/supabase-double";
import KeuanganPage from "./page";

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

describe("/keuangan protected route", () => {
  it("stays listed under protected middleware prefixes", () => {
    expect(isProtectedPath("/keuangan")).toBe(true);
  });

  it("mounts the finance workspace with the ledger and both other tabs", async () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://example.supabase.co");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "sb_publishable_test");
    setSupabaseDouble(makeAuthDouble());
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL) => {
        const url = String(input);
        const body = url.includes("/finance/summary")
          ? {
              data: {
                from: "2026-12-01",
                to: "2026-12-06",
                totalIncomeIdr: "0",
                totalExpenseIdr: "0",
                netCashflowIdr: "0",
                isDeficit: false,
                gamblingExpenseIdr: "0",
                activeCount: 0,
                byCategory: [],
                disclaimer: "Ringkasan ini hanya mencakup transaksi manualmu.",
              },
            }
          : url.includes("/finance/transactions")
            ? { data: [], meta: { nextCursor: null } }
            : { data: [] };
        return new Response(JSON.stringify(body), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        });
      }),
    );

    renderWithQueryClient(<KeuanganPage />);

    expect(
      await screen.findByRole("heading", {
        level: 2,
        name: /Keuangan · Buku Catatan Privat/i,
      }),
    ).toBeTruthy();
    expect(
      screen.getByRole("tab", { name: "Catatan" }),
    ).toBeTruthy();
    expect(screen.getByRole("tab", { name: "Utang" })).toBeTruthy();
    expect(screen.getByRole("tab", { name: "Tujuan" })).toBeTruthy();
  });
});
