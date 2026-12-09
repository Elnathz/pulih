import { cleanup, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { renderWithQueryClient } from "@/test/render";
import {
  makeAuthDouble,
  setSupabaseDouble,
  supabaseDouble,
} from "@/test/supabase-double";
import { PaydayPanel } from "./payday-panel";

vi.mock("@/lib/supabase/client", () => ({
  getSupabaseBrowserClient: () => supabaseDouble.current,
}));

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

const DISCLAIMER =
  "Daftar gajian ini adalah checklist perencanaan manual pribadi, bukan transfer otomatis, escrow, atau saldo rekening bank.";

const EMPTY_OVERVIEW = {
  hasPlan: false,
  cycleMonth: "2026-12",
  localToday: "2026-12-09",
  paydayDay: null,
  effectivePaydayDate: null,
  isPaydayWindow: false,
  reminderOptIn: false,
  note: null,
  items: [],
  completedCount: 0,
  totalActiveCount: 0,
  completedTargetIdr: "0",
  totalTargetIdr: "0",
  disclaimer: DISCLAIMER,
  updatedAt: null,
};

const ACTIVE_OVERVIEW = {
  hasPlan: true,
  cycleMonth: "2026-12",
  localToday: "2026-12-09",
  paydayDay: 25,
  effectivePaydayDate: "2026-12-25",
  isPaydayWindow: true,
  reminderOptIn: true,
  note: "Pisahkan dana cadangan dulu.",
  items: [
    {
      id: "11111111-1111-4111-8111-111111111111",
      label: "Kebutuhan pokok",
      targetIdr: "1500000",
      sortOrder: 0,
      active: true,
      checked: true,
      completedAt: "2026-12-09T04:00:00.000Z",
    },
    {
      id: "22222222-2222-4222-8222-222222222222",
      label: "Dana cadangan",
      targetIdr: "500000",
      sortOrder: 1,
      active: true,
      checked: false,
      completedAt: null,
    },
    {
      id: "33333333-3333-4333-8333-333333333333",
      label: "Pos lama terhapus",
      targetIdr: "250000",
      sortOrder: 2,
      active: false,
      checked: true,
      completedAt: "2026-12-01T04:00:00.000Z",
    },
  ],
  completedCount: 1,
  totalActiveCount: 2,
  completedTargetIdr: "1500000",
  totalTargetIdr: "2000000",
  disclaimer: DISCLAIMER,
  updatedAt: "2026-12-09T04:00:00.000Z",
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

describe("PaydayPanel", () => {
  it("renders manual disclaimer on empty state, validates integer IDR, and saves with Idempotency-Key", async () => {
    const putCalls: Array<{ key: string; body: Record<string, unknown> }> = [];
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = String(input);
        if (url.endsWith("/finance/payday") && init?.method === "PUT") {
          putCalls.push({
            key: new Headers(init.headers).get("Idempotency-Key") ?? "",
            body: JSON.parse(String(init.body)) as Record<string, unknown>,
          });
          return jsonResponse({ data: ACTIVE_OVERVIEW });
        }
        if (url.includes("/finance/payday")) {
          return jsonResponse({ data: EMPTY_OVERVIEW });
        }
        throw new Error(`Unexpected request: ${url}`);
      }),
    );

    renderWithQueryClient(<PaydayPanel userId="u1" onNotice={vi.fn()} />);

    expect(await screen.findByText(DISCLAIMER)).toBeTruthy();

    fireEvent.click(
      screen.getByRole("button", { name: /Atur checklist gajian/i }),
    );
    const dialog = await screen.findByRole("dialog");

    fireEvent.change(
      within(dialog).getByLabelText(/Tanggal gajian tiap bulan/i),
      {
        target: { value: "25" },
      },
    );
    fireEvent.change(within(dialog).getByLabelText(/Nama pos #1/i), {
      target: { value: "Kebutuhan pokok" },
    });
    fireEvent.change(within(dialog).getByLabelText(/Target pos #1/i), {
      target: { value: "1500.5" },
    });
    fireEvent.click(
      within(dialog).getByRole("button", { name: /Simpan rencana gajian/i }),
    );

    expect(
      await within(dialog).findByText(/Rupiah bulat lebih dari nol/i),
    ).toBeTruthy();
    expect(putCalls).toHaveLength(0);

    fireEvent.change(within(dialog).getByLabelText(/Target pos #1/i), {
      target: { value: "1500000" },
    });
    fireEvent.click(
      within(dialog).getByRole("button", { name: /Simpan rencana gajian/i }),
    );

    await waitFor(() => expect(putCalls).toHaveLength(1));
    expect(putCalls[0]!.key).toMatch(/^[0-9a-f-]{36}$/i);
    expect(putCalls[0]!.body).toMatchObject({
      paydayDay: 25,
      items: [{ label: "Kebutuhan pokok", targetIdr: "1500000" }],
    });
  });

  it("toggles active items with Idempotency-Key, excludes archived items on edit, and handles 409", async () => {
    const toggleCalls: Array<{ url: string; key: string; body: Record<string, unknown> }> = [];
    const upsertBodies: Array<Record<string, unknown>> = [];
    let failNextToggle = false;

    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = String(input);
        if (url.includes("/finance/payday/cycles/") && init?.method === "PUT") {
          if (failNextToggle) {
            return jsonResponse(
              { error: { code: "CONFLICT", message: "Pos nonaktif", requestId: "r-409" } },
              409,
            );
          }
          toggleCalls.push({
            url,
            key: new Headers(init.headers).get("Idempotency-Key") ?? "",
            body: JSON.parse(String(init.body)) as Record<string, unknown>,
          });
          return jsonResponse({ data: ACTIVE_OVERVIEW });
        }
        if (url.endsWith("/finance/payday") && init?.method === "PUT") {
          upsertBodies.push(
            JSON.parse(String(init.body)) as Record<string, unknown>,
          );
          return jsonResponse({ data: ACTIVE_OVERVIEW });
        }
        if (url.includes("/finance/payday")) {
          return jsonResponse({ data: ACTIVE_OVERVIEW });
        }
        throw new Error(`Unexpected request: ${url}`);
      }),
    );

    renderWithQueryClient(<PaydayPanel userId="u1" onNotice={vi.fn()} />);

    expect(await screen.findByText(/1 dari 2 pos selesai/i)).toBeTruthy();
    expect(screen.getByText(/Masa gajian/i)).toBeTruthy();
    expect(screen.getByText("Pos lama terhapus")).toBeTruthy();

    const danaCheckbox = screen.getByRole("checkbox", {
      name: /Dana cadangan/i,
    });
    fireEvent.click(danaCheckbox);

    await waitFor(() => expect(toggleCalls).toHaveLength(1));
    expect(toggleCalls[0]!.url).toContain(
      "/finance/payday/cycles/2026-12/items/22222222-2222-4222-8222-222222222222",
    );
    expect(toggleCalls[0]!.key).toMatch(/^[0-9a-f-]{36}$/i);
    expect(toggleCalls[0]!.body).toEqual({ checked: true });

    // Edit plan must keep only active items, never re-activating archived items.
    fireEvent.click(screen.getByRole("button", { name: /Ubah rencana gajian/i }));
    const dialog = await screen.findByRole("dialog");
    fireEvent.click(
      within(dialog).getByRole("button", { name: /Simpan rencana gajian/i }),
    );
    await waitFor(() => expect(upsertBodies).toHaveLength(1));
    const sentItems = upsertBodies[0]!.items as Array<{ id?: string; label: string }>;
    expect(sentItems.map((i) => i.label)).toEqual([
      "Kebutuhan pokok",
      "Dana cadangan",
    ]);

    // 409 error on stale/deactivated toggle shows friendly message cleanly.
    failNextToggle = true;
    fireEvent.click(
      screen.getByRole("checkbox", { name: /Kebutuhan pokok/i }),
    );
    expect(
      await screen.findByText(/Data berubah di tempat lain/i),
    ).toBeTruthy();

    fireEvent.click(
      screen.getByRole("button", { name: "Bulan gajian sebelumnya" }),
    );
    await waitFor(() =>
      expect(screen.getByText(/Data berubah di tempat lain/i)).toBeTruthy(),
    );
  });

  it("queries the selected cycleMonth when switching months", async () => {
    const requestedUrls: string[] = [];
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL) => {
        const url = String(input);
        requestedUrls.push(url);
        const match = url.match(/cycleMonth=(\d{4}-\d{2})/);
        return jsonResponse({
          data: {
            ...ACTIVE_OVERVIEW,
            cycleMonth: match ? match[1] : "2026-12",
          },
        });
      }),
    );

    renderWithQueryClient(<PaydayPanel userId="u1" onNotice={vi.fn()} />);

    expect(await screen.findByText("Siklus 2026-12")).toBeTruthy();

    fireEvent.click(
      screen.getByRole("button", { name: "Bulan gajian sebelumnya" }),
    );

    expect(await screen.findByText("Siklus 2026-11")).toBeTruthy();
    expect(
      requestedUrls.some((u) => u.includes("/finance/payday?cycleMonth=2026-11")),
    ).toBe(true);
  });
});
