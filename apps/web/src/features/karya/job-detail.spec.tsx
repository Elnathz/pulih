import { cleanup, fireEvent, screen, waitFor } from "@testing-library/react";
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
  it("claims the job with an Idempotency-Key and confirms success", async () => {
    stubAuthenticatedUser();
    const headers: string[] = [];
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = String(input);
        if (url.endsWith(`/karya/jobs/${JOB_ID}/claim`)) {
          headers.push(String(new Headers(init?.headers).get("Idempotency-Key")));
          return jsonResponse({ data: { id: "assignment-1", status: "ASSIGNED" } }, 201);
        }
        if (url.endsWith(`/karya/jobs/${JOB_ID}`)) {
          return jsonResponse({ data: makeJob() });
        }
        throw new Error(`Unexpected request: ${url}`);
      }),
    );

    renderWithQueryClient(<JobDetail jobId={JOB_ID} />);

    const claimButton = await screen.findByRole("button", {
      name: /Ambil pekerjaan ini/i,
    });
    fireEvent.click(claimButton);

    expect(await screen.findByText(/Pekerjaan berhasil diambil/i)).toBeTruthy();
    expect(screen.getByText(/Buka ruang kerja Karya/i)).toBeTruthy();
    await waitFor(() => expect(headers).toHaveLength(1));
    expect(headers[0]).toMatch(/^[0-9a-f-]{36}$/i);
  });

  it("explains a full quota on 409 SLOT_UNAVAILABLE and offers a refetch", async () => {
    stubAuthenticatedUser();
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL) => {
        const url = String(input);
        if (url.endsWith(`/karya/jobs/${JOB_ID}/claim`)) {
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
          return jsonResponse({ data: makeJob() });
        }
        throw new Error(`Unexpected request: ${url}`);
      }),
    );

    renderWithQueryClient(<JobDetail jobId={JOB_ID} />);

    fireEvent.click(
      await screen.findByRole("button", { name: /Ambil pekerjaan ini/i }),
    );

    expect((await screen.findByRole("alert")).textContent).toMatch(/sudah penuh/i);
    expect(
      screen.getByRole("button", { name: /Muat ulang pekerjaan/i }),
    ).toBeTruthy();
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
        throw new Error(`Unexpected request: ${url}`);
      }),
    );

    renderWithQueryClient(<JobDetail jobId={JOB_ID} />);

    fireEvent.click(
      await screen.findByRole("button", { name: /Ambil pekerjaan ini/i }),
    );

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
          return jsonResponse({ data: makeJob() });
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
