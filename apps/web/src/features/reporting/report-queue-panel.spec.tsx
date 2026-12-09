import { cleanup, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { renderWithQueryClient } from "@/test/render";
import { ReportQueuePanel } from "./report-queue-panel";
import type { ModerationGamblingReport } from "./constants";

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

const REPORT: ModerationGamblingReport = {
  id: "33333333-3333-4333-8333-333333333333",
  reporterType: "GUEST",
  trackingEnabled: true,
  category: "SITE_URL",
  platform: "Situs web",
  targetDisplay: "situs-judi[.]contoh",
  description: null,
  observedAt: "2026-12-01T04:00:00.000Z",
  status: "UNDER_REVIEW",
  revision: 3,
  forwardingChannel: null,
  officialReference: null,
  safeSummary: "Ringkasan aman untuk moderator.",
  officialChannel: {
    code: "ADUAN_KONTEN",
    name: "Aduan Konten",
    url: "https://aduankonten.id/",
    guidance: "Laporkan melalui kanal resmi.",
  },
  nonRewardNotice: "Tidak ada imbalan.",
  evidences: [],
  statusHistories: [],
  createdAt: "2026-12-01T04:00:00.000Z",
  updatedAt: "2026-12-01T04:00:00.000Z",
  duplicateCount: 4,
  isOwnReport: false,
};

afterEach(() => {
  vi.unstubAllGlobals();
  cleanup();
});

describe("ReportQueuePanel", () => {
  it("renders queued reports with duplicate counts", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL) => {
        const url = String(input);
        if (url.includes("/moderation/gambling-reports")) {
          return jsonResponse({ data: [REPORT] });
        }
        throw new Error(`Unexpected request: ${url}`);
      }),
    );

    renderWithQueryClient(<ReportQueuePanel userId="moderator-1" />);

    expect(
      await screen.findByText("Ringkasan aman untuk moderator."),
    ).toBeTruthy();
    expect(screen.getByText("situs-judi[.]contoh")).toBeTruthy();
    expect(screen.getByText(/4 laporan serupa/)).toBeTruthy();
  });

  it("blocks a moderator from transitioning their own report", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () =>
        jsonResponse({ data: [{ ...REPORT, isOwnReport: true }] }),
      ),
    );

    renderWithQueryClient(<ReportQueuePanel userId="moderator-1" />);

    const button = await screen.findByRole("button", {
      name: /Tindak lanjuti/i,
    });
    expect((button as HTMLButtonElement).disabled).toBe(true);
  });

  it("requires an official reference before forwarding and preserves the report official channel", async () => {
    const calls: Array<{ body: Record<string, unknown>; key: string }> = [];
    const readyBankReport: ModerationGamblingReport = {
      ...REPORT,
      category: "BANK_OR_EWALLET_ACCOUNT",
      status: "READY_TO_REPORT",
      officialChannel: {
        code: "CEK_REKENING",
        name: "CekRekening",
        url: "https://cekrekening.id/",
        guidance: "Laporkan rekening.",
      },
    };

    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = String(input);
        if (url.includes("/transition")) {
          const headers = new Headers(init?.headers);
          calls.push({
            body: JSON.parse(String(init?.body)),
            key: headers.get("Idempotency-Key") ?? "",
          });
          return jsonResponse({ data: { ...readyBankReport, status: "FORWARDED" } });
        }
        return jsonResponse({ data: [readyBankReport] });
      }),
    );

    renderWithQueryClient(<ReportQueuePanel userId="moderator-1" />);

    fireEvent.click(
      await screen.findByRole("button", { name: /Tindak lanjuti/i }),
    );
    const dialog = await screen.findByRole("dialog");

    fireEvent.change(within(dialog).getByLabelText(/Status berikutnya/i), {
      target: { value: "FORWARDED" },
    });

    const submit = within(dialog).getByRole("button", {
      name: /Simpan perubahan/i,
    });
    await waitFor(() =>
      expect((submit as HTMLButtonElement).disabled).toBe(true),
    );

    fireEvent.change(within(dialog).getByLabelText(/Nomor referensi resmi/i), {
      target: { value: "CR-2026-0001" },
    });
    fireEvent.click(submit);

    await waitFor(() => expect(calls).toHaveLength(1));
    expect(calls[0].key).toMatch(/^[0-9a-f-]{36}$/i);
    expect(calls[0].body).toMatchObject({
      revision: 3,
      toStatus: "FORWARDED",
      forwardingChannel: "CEK_REKENING",
      officialReference: "CR-2026-0001",
    });
  });

  it("limits transition choices to valid state machine targets and disables terminal reports", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () =>
        jsonResponse({
          data: [
            { ...REPORT, id: "44444444-4444-4444-8444-444444444444", status: "SUBMITTED" },
            { ...REPORT, id: "55555555-5555-4555-8555-555555555555", status: "REJECTED" },
          ],
        }),
      ),
    );

    renderWithQueryClient(<ReportQueuePanel userId="moderator-1" />);

    const actionButtons = await screen.findAllByRole("button", {
      name: /Tindak lanjuti/i,
    });
    expect((actionButtons[0] as HTMLButtonElement).disabled).toBe(false);
    expect((actionButtons[1] as HTMLButtonElement).disabled).toBe(true);

    fireEvent.click(actionButtons[0]);
    const dialog = await screen.findByRole("dialog");
    const select = within(dialog).getByLabelText(/Status berikutnya/i) as HTMLSelectElement;
    const optionValues = Array.from(select.options).map((opt) => opt.value);
    expect(optionValues).toEqual(["UNDER_REVIEW", "NEEDS_INFO", "REJECTED"]);
    expect(select.value).toBe("UNDER_REVIEW");
  });

  it("reloads the queue and explains a revision conflict", async () => {
    let listCalls = 0;

    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL) => {
        const url = String(input);
        if (url.includes("/transition")) {
          return jsonResponse(
            { error: { code: "CONFLICT", message: "conflict", requestId: "r1" } },
            409,
          );
        }
        listCalls += 1;
        return jsonResponse({ data: [REPORT] });
      }),
    );

    renderWithQueryClient(<ReportQueuePanel userId="moderator-1" />);

    fireEvent.click(
      await screen.findByRole("button", { name: /Tindak lanjuti/i }),
    );
    const dialog = await screen.findByRole("dialog");
    fireEvent.change(within(dialog).getByLabelText(/Status berikutnya/i), {
      target: { value: "READY_TO_REPORT" },
    });
    fireEvent.click(
      within(dialog).getByRole("button", { name: /Simpan perubahan/i }),
    );

    expect(
      await screen.findByText(/sudah diubah moderator lain/i),
    ).toBeTruthy();
    await waitFor(() => expect(listCalls).toBeGreaterThan(1));
  });
});