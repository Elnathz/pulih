import { cleanup, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { renderWithQueryClient } from "@/test/render";
import {
  makeAuthDouble,
  setSupabaseDouble,
  supabaseDouble,
} from "@/test/supabase-double";
import type {
  Debt,
  FinanceSummary,
  FinanceTransaction,
  KaryaImportItem,
} from "./constants";
import { KeuanganWorkspace } from "./keuangan-workspace";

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

const DEFICIT_SUMMARY: FinanceSummary = {
  from: "2026-12-01",
  to: "2026-12-06",
  totalIncomeIdr: "1000000",
  totalExpenseIdr: "1500000",
  netCashflowIdr: "-500000",
  isDeficit: true,
  gamblingExpenseIdr: "250000",
  activeCount: 4,
  byCategory: [
    {
      categoryId: "c1",
      categoryCode: "GAMBLING",
      categoryLabel: "Judi online",
      direction: "EXPENSE",
      isGamblingRelated: true,
      totalIdr: "250000",
      count: 1,
    },
  ],
  disclaimer: "Ringkasan ini hanya mencakup transaksi manualmu.",
};

const SANDBOX_IMPORT: KaryaImportItem = {
  paymentId: "p1",
  assignmentId: "a1",
  titleSnapshot: "Tulis artikel pendek",
  amountIdr: "150000",
  confirmedAt: "2026-12-04T02:00:00.000Z",
  demoOnlySnapshot: true,
  canImport: true,
  importedTransactionId: null,
};

function makeTransaction(
  overrides: Partial<FinanceTransaction> & Pick<FinanceTransaction, "id">,
): FinanceTransaction {
  return {
    category: {
      id: "cat-manual",
      code: "FOOD",
      label: "Makan",
      direction: "EXPENSE",
      isGamblingRelated: false,
    },
    direction: "EXPENSE",
    amountIdr: "250000",
    occurredOn: "2026-12-02",
    sourceType: "MANUAL",
    createdAt: "2026-12-02T03:00:00.000Z",
    updatedAt: "2026-12-02T03:00:00.000Z",
    ...overrides,
  };
}

function makeDebt(overrides: Partial<Debt> & Pick<Debt, "id">): Debt {
  return {
    creditorAlias: "Koperasi Tetangga",
    initialAmountIdr: "2000000",
    outstandingIdr: "1500000",
    interestBps: null,
    feesIdr: null,
    dueOn: null,
    status: "ACTIVE",
    payments: [],
    createdAt: "2026-12-01T03:00:00.000Z",
    updatedAt: "2026-12-01T03:00:00.000Z",
    ...overrides,
  };
}

function baseFetch(overrides: Record<string, unknown> = {}) {
  return vi.fn(async (input: RequestInfo | URL) => {
    const url = String(input);
    if (url.includes("/finance/summary")) return jsonResponse({ data: overrides.summary });
    if (url.includes("/finance/transactions"))
      return jsonResponse({
        data: overrides.transactions ?? [],
        meta: { nextCursor: null },
      });
    if (url.includes("/finance/import-karya"))
      return jsonResponse({ data: overrides.imports ?? [] });
    if (url.includes("/finance/debts"))
      return jsonResponse({ data: overrides.debts ?? [] });
    if (url.includes("/finance/goals")) return jsonResponse({ data: [] });
    throw new Error(`Unexpected request: ${url}`);
  });
}

beforeEach(() => {
  setSupabaseDouble(null);
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  cleanup();
});

describe("KeuanganWorkspace", () => {
  it("shows the disclaimer, honest deficit, and the private gambling card", async () => {
    stubAuthenticatedUser();
    vi.stubGlobal("fetch", baseFetch({ summary: DEFICIT_SUMMARY }));

    renderWithQueryClient(<KeuanganWorkspace />);

    expect(
      await screen.findByText(/melebihi pemasukan pada periode ini/i),
    ).toBeTruthy();
    // Deficit guidance links to the official support directory (Figma W27).
    expect(
      screen.getByRole("link", { name: /Lihat kanal bantuan resmi/i }).getAttribute("href"),
    ).toBe("/bantuan");
    expect(
      screen.getByText("Ringkasan ini hanya mencakup transaksi manualmu."),
    ).toBeTruthy();
    expect(
      screen.getByText(/Pengeluaran terkait judi \(privat\)/i),
    ).toBeTruthy();
    expect(screen.getByText(/Hanya terlihat olehmu/i)).toBeTruthy();
  });

  it("renders each category with an accessible text alternative", async () => {
    stubAuthenticatedUser();
    vi.stubGlobal("fetch", baseFetch({ summary: DEFICIT_SUMMARY }));

    renderWithQueryClient(<KeuanganWorkspace />);

    // The bar itself is aria-hidden; the label, count, and nominal are the
    // accessible text alternative for the chart.
    expect(await screen.findByText("Judi online")).toBeTruthy();
    expect(screen.getByText(/1 transaksi/)).toBeTruthy();
  });

  it("lists an empty ledger with a guided empty state", async () => {
    stubAuthenticatedUser();
    vi.stubGlobal("fetch", baseFetch({ summary: DEFICIT_SUMMARY }));

    renderWithQueryClient(<KeuanganWorkspace />);

    expect(
      await screen.findByText("Belum ada transaksi pada periode ini"),
    ).toBeTruthy();
    // The Karya import empty state names the worker as the confirming actor.
    expect(
      screen.getByText(
        /Setelah kamu mengonfirmasi penerimaan pembayaran Karya/i,
      ),
    ).toBeTruthy();
  });

  it("disables a sandbox Karya import and labels it honestly", async () => {
    stubAuthenticatedUser();
    vi.stubGlobal(
      "fetch",
      baseFetch({ summary: DEFICIT_SUMMARY, imports: [SANDBOX_IMPORT] }),
    );

    renderWithQueryClient(<KeuanganWorkspace />);

    const sandboxBadge = await screen.findByText(/Sandbox · tidak diimpor/i);
    expect(sandboxBadge).toBeTruthy();

    const importButton = screen.getByRole("button", {
      name: /Tidak tersedia \(sandbox\)/i,
    });
    await waitFor(() =>
      expect((importButton as HTMLButtonElement).disabled).toBe(true),
    );
  });

  it("only offers correction on manual entries and not on Karya/Debt rows", async () => {
    stubAuthenticatedUser();
    vi.stubGlobal(
      "fetch",
      baseFetch({
        summary: DEFICIT_SUMMARY,
        transactions: [
          makeTransaction({ id: "t-manual" }),
          makeTransaction({
            id: "t-debt",
            sourceType: "DEBT",
            category: {
              id: "cat-debt",
              code: "DEBT_PAYMENT",
              label: "Cicilan utang",
              direction: "EXPENSE",
              isGamblingRelated: false,
            },
          }),
        ],
      }),
    );

    renderWithQueryClient(<KeuanganWorkspace />);

    await screen.findByText("Makan");
    expect(screen.getByText("Cicilan utang")).toBeTruthy();

    // Manual row keeps both actions; the DEBT row offers neither (server rejects
    // voids on DEBT-sourced transactions with 409).
    expect(
      screen.getAllByRole("button", { name: /^Koreksi$/i }),
    ).toHaveLength(1);
    expect(
      screen.getAllByRole("button", { name: /^Batalkan$/i }),
    ).toHaveLength(1);
  });

  it("gives every debt projection input a unique DOM id", async () => {
    stubAuthenticatedUser();
    vi.stubGlobal(
      "fetch",
      baseFetch({
        summary: DEFICIT_SUMMARY,
        debts: [makeDebt({ id: "debt-a" }), makeDebt({ id: "debt-b" })],
      }),
    );

    renderWithQueryClient(<KeuanganWorkspace />);

    const allocations = await screen.findAllByPlaceholderText("750000");
    expect(allocations).toHaveLength(2);
    const ids = allocations.map((input) => input.id);
    expect(ids[0]).not.toBe(ids[1]);
    // Each label resolves to exactly its own input, not a duplicated id.
    expect(screen.getAllByLabelText("Alokasi per bulan (Rp)")).toHaveLength(2);
  });
});
