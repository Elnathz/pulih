import { cleanup, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { renderWithQueryClient } from "@/test/render";
import { PartnerPanel } from "./partner-panel";
import { JobPanel } from "./job-panel";
import { DisputePanel } from "./dispute-panel";
import type {
  AdminDispute,
  KaryaJob,
  PartnerProfile,
} from "./constants";

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

const PARTNER = {
  id: "55555555-5555-4555-8555-555555555555",
  displayName: "Mitra Contoh",
  demoOnly: true,
  status: "PENDING",
  verifiedAt: null,
  ownerId: "owner-1",
  ownerUsername: "pemilik",
  description: "Membuka tugas kecil untuk pemulihan.",
  reviewReasonCode: null,
  createdAt: "2026-12-01T04:00:00.000Z",
  updatedAt: "2026-12-01T04:00:00.000Z",
} as unknown as PartnerProfile;

const JOB = {
  id: "66666666-6666-4666-8666-666666666666",
  partnerId: PARTNER.id,
  partner: { id: PARTNER.id, displayName: PARTNER.displayName, demoOnly: true },
  title: "Tulis catatan harian",
  description: "Catatan singkat.",
  instructions: "Tulis 200 kata.",
  deliverableType: "TEXT",
  acceptanceCriteria: "Rapi.",
  estimatedMinutes: 30,
  rewardIdr: "20000",
  quota: 3,
  claimedCount: 0,
  remainingSlots: 3,
  deadlineAt: "2099-12-01T04:00:00.000Z",
  revisionLimit: 2,
  paymentCommitment: "Dibayar setelah diterima.",
  fundingStatus: "SANDBOX_FUNDED",
  fundingLabel: "Pendanaan sandbox",
  status: "REVIEW",
  demoOnly: true,
  isClaimable: false,
  nonEscrowNotice: "Bukan escrow.",
  revision: 1,
  reviewReasonCode: null,
  reviewNote: null,
  skills: [],
  createdAt: "2026-12-01T04:00:00.000Z",
  updatedAt: "2026-12-01T04:00:00.000Z",
} as unknown as KaryaJob;

const DISPUTE = {
  id: "77777777-7777-4777-8777-777777777777",
  assignmentId: "88888888-8888-4888-8888-888888888888",
  openedBy: "worker-1",
  openedByUsername: "pekerja",
  previousStatus: "SUBMITTED",
  reason: "Hasil belum dibayar setelah disetujui.",
  status: "OPEN",
  resolution: null,
  resolvedBy: null,
  resolvedAt: null,
  createdAt: "2026-12-01T04:00:00.000Z",
  updatedAt: "2026-12-01T04:00:00.000Z",
  jobId: JOB.id,
  jobTitle: JOB.title,
  assignmentStatus: "DISPUTED",
  workerUsername: "pekerja",
  partnerDisplayName: PARTNER.displayName,
  rewardSnapshot: "20000",
  demoOnlySnapshot: true,
} as unknown as AdminDispute;

afterEach(() => {
  vi.unstubAllGlobals();
  cleanup();
});

describe("PartnerPanel", () => {
  it("approves a pending partner with an Idempotency-Key", async () => {
    const calls: Array<{ url: string; body?: unknown; key: string }> = [];

    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = String(input);
        const method = init?.method ?? "GET";
        const headers = new Headers(init?.headers);
        if (url.includes("/decision")) {
          calls.push({
            url,
            body: JSON.parse(String(init?.body)),
            key: headers.get("Idempotency-Key") ?? "",
          });
          return jsonResponse({
            data: { ...PARTNER, status: "VERIFIED" },
          }, 201);
        }
        expect(method).toBe("GET");
        return jsonResponse({ data: [PARTNER] });
      }),
    );

    renderWithQueryClient(<PartnerPanel userId="admin-1" />);

    fireEvent.click(await screen.findByRole("button", { name: /Tinjau mitra/i }));
    const dialog = await screen.findByRole("dialog");
    fireEvent.click(
      within(dialog).getByRole("button", { name: /Simpan keputusan/i }),
    );

    await waitFor(() => expect(calls).toHaveLength(1));
    expect(calls[0].url).toContain(`/admin/partners/${PARTNER.id}/decision`);
    expect(calls[0].body).toMatchObject({
      decision: "APPROVE",
      reasonCode: "PARTNER_VERIFIED",
    });
    expect(calls[0].key).toMatch(/^[0-9a-f-]{36}$/i);
    expect(await screen.findByText(/Mitra disetujui/i)).toBeTruthy();
  });
});

describe("JobPanel", () => {
  it("approves a demo job with sandbox funding only", async () => {
    const calls: Array<{ url: string; body?: unknown; key: string }> = [];

    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = String(input);
        const headers = new Headers(init?.headers);
        if (url.includes("/decision")) {
          calls.push({
            url,
            body: JSON.parse(String(init?.body)),
            key: headers.get("Idempotency-Key") ?? "",
          });
          return jsonResponse({ data: { ...JOB, status: "OPEN" } }, 201);
        }
        return jsonResponse({ data: [JOB] });
      }),
    );

    renderWithQueryClient(<JobPanel userId="admin-1" />);

    fireEvent.click(
      await screen.findByRole("button", { name: /Tinjau pekerjaan/i }),
    );
    const dialog = await screen.findByRole("dialog");
    fireEvent.click(
      within(dialog).getByRole("button", { name: /Simpan keputusan/i }),
    );

    await waitFor(() => expect(calls).toHaveLength(1));
    expect(calls[0].body).toMatchObject({
      decision: "APPROVE",
      reasonCode: "FUNDING_VERIFIED",
      fundingStatus: "SANDBOX_FUNDED",
      revision: JOB.revision,
    });
    expect(calls[0].key).toMatch(/^[0-9a-f-]{36}$/i);
    expect(await screen.findByText(/Pekerjaan disetujui/i)).toBeTruthy();
  });
});

describe("DisputePanel", () => {
  it("resolves an open dispute with a written resolution", async () => {
    const calls: Array<{ url: string; body?: unknown; key: string }> = [];

    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = String(input);
        const headers = new Headers(init?.headers);
        if (url.includes("/resolve")) {
          calls.push({
            url,
            body: JSON.parse(String(init?.body)),
            key: headers.get("Idempotency-Key") ?? "",
          });
          return jsonResponse({ data: { ...DISPUTE, status: "RESOLVED" } }, 201);
        }
        return jsonResponse({ data: [DISPUTE] });
      }),
    );

    renderWithQueryClient(<DisputePanel userId="admin-1" />);

    fireEvent.click(
      await screen.findByRole("button", { name: /Selesaikan sengketa/i }),
    );
    const dialog = await screen.findByRole("dialog");
    fireEvent.change(within(dialog).getByLabelText(/^Penyelesaian$/i), {
      target: {
        value: "Pekerjaan dikembalikan dan pembayaran dilanjutkan setelah konfirmasi.",
      },
    });
    fireEvent.click(within(dialog).getByRole("button", { name: /^Selesaikan$/i }));

    await waitFor(() => expect(calls).toHaveLength(1));
    expect(calls[0].url).toContain(`/admin/disputes/${DISPUTE.id}/resolve`);
    expect(calls[0].body).toMatchObject({
      targetStatus: "PREVIOUS",
      resolution: "Pekerjaan dikembalikan dan pembayaran dilanjutkan setelah konfirmasi.",
    });
    expect(calls[0].key).toMatch(/^[0-9a-f-]{36}$/i);
    expect(await screen.findByText(/Sengketa diselesaikan/i)).toBeTruthy();
  });
});