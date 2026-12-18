import { cleanup, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { renderWithQueryClient } from "@/test/render";
import {
  makeAuthDouble,
  setSupabaseDouble,
  supabaseDouble,
} from "@/test/supabase-double";
import type { KaryaJob } from "./constants";
import { JobDetail } from "./job-detail";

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

const JOB_ID = "22222222-2222-4222-8222-222222222222";

const LEVEL = { level: 1, checkinDays: 3, maximumRewardIdr: "50000", nextLevelDays: 50, showInCommunity: false };

async function openClaimDialog() {
  fireEvent.click(await screen.findByRole("button", { name: "Ambil pekerjaan ini" }));
  return within(await screen.findByRole("dialog", { name: "Konfirmasi pengambilan" }));
}

async function confirmClaim() {
  const dialog = await openClaimDialog();
  const confirm = dialog.getByRole<HTMLButtonElement>("button", { name: "Konfirmasi dan ambil" });
  await waitFor(() => expect(confirm.disabled).toBe(false));
  fireEvent.click(confirm);
}

function makeJob(partial: Partial<KaryaJob> = {}): KaryaJob {
  return {
    id: JOB_ID,
    partnerId: "33333333-3333-4333-8333-333333333333",
    partner: {
      id: "33333333-3333-4333-8333-333333333333",
      displayName: "Mitra Uji",
      demoOnly: true,
      status: "VERIFIED",
      verifiedAt: "2026-12-01T00:00:00.000Z",
    },
    title: "Tulis ringkasan artikel",
    description: "Deskripsi pekerjaan contoh.",
    instructions: "Ikuti instruksi ini dengan teliti.",
    deliverableType: "TEXT",
    acceptanceCriteria: "Kriteria diterima contoh.",
    estimatedMinutes: 90,
    rewardIdr: "20000",
    quota: 3,
    claimedCount: 1,
    remainingSlots: 2,
    deadlineAt: "2026-12-31T00:00:00.000Z",
    revisionLimit: 2,
    paymentCommitment: "Dibayar penuh setelah kiriman disetujui.",
    fundingStatus: "SANDBOX_FUNDED",
    fundingLabel: "Dana sandbox",
    status: "OPEN",
    demoOnly: true,
    isClaimable: true,
    nonEscrowNotice: "Pembayaran dilakukan di luar Pulih, bukan escrow.",
    revision: 0,
    reviewReasonCode: null,
    reviewNote: null,
    skills: [],
    createdAt: "2026-12-01T00:00:00.000Z",
    updatedAt: "2026-12-01T00:00:00.000Z",
    ...partial,
  };
}

beforeEach(() => {
  // Freeze only `Date` so the fixed 31 Dec 2026 fixture deadline keeps the
  // claim flow "not expired" regardless of when the suite runs.
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2026-12-05T08:00:00.000Z"));
  setSupabaseDouble(null);
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  cleanup();
});

describe("JobDetail", () => {
  it("shows an owned listing without offering a claim", async () => {
    stubAuthenticatedUser();
    const requests = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.endsWith(`/karya/jobs/${JOB_ID}`)) {
        return jsonResponse({ data: makeJob({ ownedByViewer: true, isClaimable: false }) });
      }
      throw new Error(`Unexpected request: ${url}`);
    });
    vi.stubGlobal("fetch", requests);
    renderWithQueryClient(<JobDetail jobId={JOB_ID} />);

    expect(await screen.findByRole("heading", { name: "Tulis ringkasan artikel" })).toBeTruthy();
    expect(screen.getByText("Ini pekerjaan dari akun mitramu sendiri.")).toBeTruthy();
    const claim = screen.getByRole<HTMLButtonElement>("button", { name: "Belum bisa diambil" });
    expect(claim.disabled).toBe(true);
    fireEvent.click(claim);
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(requests.mock.calls.some(([input]) => String(input).endsWith("/claim"))).toBe(false);
  });

  it("claims the job once with an Idempotency-Key after confirmation", async () => {
    stubAuthenticatedUser();
    const headers: string[] = [];
    let resolveClaim!: (response: Response) => void;
    const claimResponse = new Promise<Response>((resolve) => {
      resolveClaim = resolve;
    });
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = String(input);
        if (url.endsWith(`/karya/jobs/${JOB_ID}/claim`)) {
          headers.push(String(new Headers(init?.headers).get("Idempotency-Key")));
          return claimResponse;
        }
        if (url.endsWith(`/karya/jobs/${JOB_ID}`)) {
          return jsonResponse({ data: makeJob() });
        }
        if (url.endsWith("/karya/level")) return jsonResponse({ data: LEVEL });
        throw new Error(`Unexpected request: ${url}`);
      }),
    );

    renderWithQueryClient(<JobDetail jobId={JOB_ID} />);

    const dialog = await openClaimDialog();
    expect(headers).toHaveLength(0);
    expect(dialog.getByText("Tanpa bayaran")).toBeTruthy();
    expect(dialog.queryByText(/20\.000/)).toBeNull();
    expect(await dialog.findByText(/Tingkat 1 memenuhi syarat/i)).toBeTruthy();

    const confirm = dialog.getByRole("button", { name: "Konfirmasi dan ambil" });
    fireEvent.click(confirm);
    fireEvent.click(confirm);
    await waitFor(() => expect(headers).toHaveLength(1));
    resolveClaim(jsonResponse({ data: { id: "assignment-1", status: "ASSIGNED" } }, 201));

    const success = await screen.findByText(/Pekerjaan berhasil diambil/i);
    await waitFor(() => expect(document.activeElement).toBe(success));
    expect(screen.getByText(/Buka ruang kerja Karya/i)).toBeTruthy();
    expect(headers).toHaveLength(1);
    expect(headers[0]).toMatch(/^[0-9a-f-]{36}$/i);
  });

  it("cancels without claiming and restores keyboard focus to the opener", async () => {
    stubAuthenticatedUser();
    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.endsWith(`/karya/jobs/${JOB_ID}`)) {
        return jsonResponse({ data: makeJob({ demoOnly: false, fundingStatus: "CONFIRMED" }) });
      }
      if (url.endsWith("/karya/level")) return jsonResponse({ data: LEVEL });
      throw new Error(`Unexpected request: ${url}`);
    });
    vi.stubGlobal("fetch", fetchMock);
    renderWithQueryClient(<JobDetail jobId={JOB_ID} />);

    const dialog = await openClaimDialog();
    expect(dialog.getByText(/Rp\s*20\.000/)).toBeTruthy();
    expect(dialog.getByText(/1,5 jam/)).toBeTruthy();
    expect(dialog.getByText(/31 Desember 2026/)).toBeTruthy();
    expect(dialog.getByText(/Dibayar penuh setelah kiriman disetujui/)).toBeTruthy();
    const title = dialog.getByRole("heading", { name: "Konfirmasi pengambilan" });
    expect(document.activeElement).toBe(title);
    fireEvent.keyDown(title, { key: "Escape" });

    await waitFor(() => {
      expect(screen.queryByRole("dialog")).toBeNull();
      expect(document.activeElement).toBe(screen.getByRole("button", { name: "Ambil pekerjaan ini" }));
    });
    expect(fetchMock.mock.calls.some(([input]) => String(input).endsWith("/claim"))).toBe(false);
  });

  it.each([
    { name: "below three cumulative days", level: { ...LEVEL, level: 0, checkinDays: 2, maximumRewardIdr: null }, rewardIdr: "20000", text: /2 dari 3 hari/i },
    { name: "above the permitted amount", level: LEVEL, rewardIdr: "50001", text: /hingga Rp\s*50\.000/i },
  ])("keeps the job preview visible but stops claims $name", async ({ level, rewardIdr, text }) => {
    stubAuthenticatedUser();
    vi.stubGlobal("fetch", vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.endsWith(`/karya/jobs/${JOB_ID}`)) return jsonResponse({
        data: makeJob({ rewardIdr, demoOnly: false, fundingStatus: "CONFIRMED" }),
      });
      if (url.endsWith("/karya/level")) return jsonResponse({ data: level });
      throw new Error(`Unexpected request: ${url}`);
    }));
    renderWithQueryClient(<JobDetail jobId={JOB_ID} />);

    const dialog = await openClaimDialog();
    expect(await dialog.findByText(text)).toBeTruthy();
    expect(dialog.getByRole<HTMLButtonElement>("button", { name: "Konfirmasi dan ambil" }).disabled).toBe(true);
    expect(dialog.getByRole("link", { name: "Buka Nyala" }).getAttribute("href")).toBe("/check-in");
  });

  it("explains a full quota on 409 SLOT_UNAVAILABLE and offers a refetch", async () => {
    stubAuthenticatedUser();
    let slotTaken = false;
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL) => {
        const url = String(input);
        if (url.endsWith(`/karya/jobs/${JOB_ID}/claim`)) {
          slotTaken = true;
          return jsonResponse(
            {
              error: {
                code: "SLOT_UNAVAILABLE",
                message: "Kuota pekerjaan sudah penuh atau tidak lagi tersedia.",
                requestId: "req-2",
              },
            },
            409,
          );
        }
        if (url.endsWith(`/karya/jobs/${JOB_ID}`)) {
          return jsonResponse({
            data: makeJob(slotTaken ? { remainingSlots: 0, isClaimable: false } : {}),
          });
        }
        if (url.endsWith("/karya/level")) return jsonResponse({ data: LEVEL });
        throw new Error(`Unexpected request: ${url}`);
      }),
    );

    renderWithQueryClient(<JobDetail jobId={JOB_ID} />);

    await confirmClaim();

    expect((await screen.findByRole("alert")).textContent).toMatch(/sudah penuh/i);
    fireEvent.click(screen.getByRole("button", { name: /Muat ulang pekerjaan/i }));
    expect(await screen.findByText("Kuota pekerjaan ini sudah penuh.")).toBeTruthy();
    expect((screen.getByRole("button", { name: "Konfirmasi dan ambil" }) as HTMLButtonElement).disabled).toBe(true);
  });

  it("explains a 403 self-claim rejection", async () => {
    stubAuthenticatedUser();
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL) => {
        const url = String(input);
        if (url.endsWith(`/karya/jobs/${JOB_ID}/claim`)) {
          return jsonResponse(
            {
              error: {
                code: "FORBIDDEN",
                message: "Akses tidak diizinkan.",
                requestId: "req-3",
              },
            },
            403,
          );
        }
        if (url.endsWith(`/karya/jobs/${JOB_ID}`)) {
          return jsonResponse({ data: makeJob() });
        }
        if (url.endsWith("/karya/level")) return jsonResponse({ data: LEVEL });
        throw new Error(`Unexpected request: ${url}`);
      }),
    );

    renderWithQueryClient(<JobDetail jobId={JOB_ID} />);

    await confirmClaim();

    expect((await screen.findByRole("alert")).textContent).toMatch(
      /pekerjaan milik mitra yang juga terhubung dengan akunmu/i,
    );
  });

  it("shows the partner payment commitment", async () => {
    stubAuthenticatedUser();
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL) => {
        const url = String(input);
        if (url.endsWith(`/karya/jobs/${JOB_ID}`)) {
          return jsonResponse({ data: makeJob({ demoOnly: false, fundingStatus: "CONFIRMED" }) });
        }
        throw new Error(`Unexpected request: ${url}`);
      }),
    );

    renderWithQueryClient(<JobDetail jobId={JOB_ID} />);

    expect(
      await screen.findByRole("heading", { name: /Komitmen pembayaran/i }),
    ).toBeTruthy();
    expect(
      screen.getByText("Dibayar penuh setelah kiriman disetujui."),
    ).toBeTruthy();
  });

  it("disables the claim button when the API marks the job unclaimable", async () => {
    stubAuthenticatedUser();
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL) => {
        const url = String(input);
        if (url.endsWith(`/karya/jobs/${JOB_ID}`)) {
          return jsonResponse({ data: makeJob({ isClaimable: false }) });
        }
        throw new Error(`Unexpected request: ${url}`);
      }),
    );

    renderWithQueryClient(<JobDetail jobId={JOB_ID} />);

    const button = await screen.findByRole("button", {
      name: /Belum bisa diambil/i,
    });
    expect((button as HTMLButtonElement).disabled).toBe(true);
    expect(
      screen.getByText(/Pekerjaan ini sedang tidak bisa diambil/),
    ).toBeTruthy();
  });

  it("disables the claim button when the quota is empty", async () => {
    stubAuthenticatedUser();
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL) => {
        const url = String(input);
        if (url.endsWith(`/karya/jobs/${JOB_ID}`)) {
          return jsonResponse({
            data: makeJob({ remainingSlots: 0, isClaimable: false }),
          });
        }
        throw new Error(`Unexpected request: ${url}`);
      }),
    );

    renderWithQueryClient(<JobDetail jobId={JOB_ID} />);

    const button = await screen.findByRole("button", {
      name: /Belum bisa diambil/i,
    });
    expect((button as HTMLButtonElement).disabled).toBe(true);
    expect(screen.getByText(/Kuota pekerjaan ini sudah penuh/)).toBeTruthy();
  });

  it("renders non-blocking skillMatch status while keeping claim enabled", async () => {
    stubAuthenticatedUser();
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL) => {
        const url = String(input);
        if (url.endsWith(`/karya/jobs/${JOB_ID}`)) {
          return jsonResponse({
            data: makeJob({
              skills: [{ skillCode: "WRITING", skillName: "Menulis", minLevel: 2 }],
              skillMatch: { matchedCount: 0, totalRequired: 1, eligible: false },
              isClaimable: true,
            }),
          });
        }
        throw new Error(`Unexpected request: ${url}`);
      }),
    );

    renderWithQueryClient(<JobDetail jobId={JOB_ID} />);

    expect(
      await screen.findByText(/Cocok 0 dari 1 keterampilan · info non-blokir/i),
    ).toBeTruthy();
    const claimButton = screen.getByRole("button", {
      name: /Ambil pekerjaan ini/i,
    }) as HTMLButtonElement;
    expect(claimButton.disabled).toBe(false);
  });
});
