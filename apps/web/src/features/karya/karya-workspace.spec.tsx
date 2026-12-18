import { cleanup, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { renderWithQueryClient } from "@/test/render";
import {
  makeAuthDouble,
  setSupabaseDouble,
  supabaseDouble,
} from "@/test/supabase-double";
import type { KaryaJob } from "./constants";
import { KaryaWorkspace } from "./karya-workspace";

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

function makeJob(partial: Partial<KaryaJob> = {}): KaryaJob {
  return {
    id: "22222222-2222-4222-8222-222222222222",
    partnerId: "33333333-3333-4333-8333-333333333333",
    partner: {
      id: "33333333-3333-4333-8333-333333333333",
      displayName: "Mitra Uji",
      demoOnly: true,
      status: "VERIFIED",
      verifiedAt: "2026-12-01T00:00:00.000Z",
    },
    title: "Tulis ringkasan artikel",
    description: "Deskripsi pekerjaan contoh yang cukup panjang.",
    instructions: "Ikuti instruksi ini.",
    deliverableType: "TEXT",
    acceptanceCriteria: "Kriteria contoh.",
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
    skills: [{ skillCode: "WRITING", skillName: "Menulis", minLevel: 2 }],
    createdAt: "2026-12-01T00:00:00.000Z",
    updatedAt: "2026-12-01T00:00:00.000Z",
    ...partial,
  };
}

const SKILLS = [
  {
    id: "44444444-4444-4444-8444-444444444444",
    code: "WRITING",
    name: "Menulis",
    category: "Konten",
  },
  { id: "55555555-5555-4555-8555-555555555555", code: "DESIGN", name: "Desain" },
];

beforeEach(() => {
  // Freeze only `Date` so the fixed 31 Dec 2026 fixture deadline stays in the
  // future however late the suite runs.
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

describe("KaryaWorkspace", () => {
  it("shows the confirmed tariff for paid jobs and a label for unpaid jobs", async () => {
    stubAuthenticatedUser();
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL) => {
        const url = String(input);
        if (url.includes("/karya/skills")) return jsonResponse({ data: SKILLS });
        if (url.includes("/karya/my-skills")) return jsonResponse({ data: [] });
        if (url.includes("/karya/jobs")) {
          return jsonResponse({
            data: [
              makeJob(),
              makeJob({
                id: "paid-job",
                title: "Susun panduan singkat",
                rewardIdr: "35000",
                demoOnly: false,
                fundingStatus: "CONFIRMED",
                fundingLabel: "Pendanaan terkonfirmasi",
                partner: { ...makeJob().partner, demoOnly: false },
              }),
            ],
          });
        }
        throw new Error(`Unexpected request: ${url}`);
      }),
    );

    renderWithQueryClient(<KaryaWorkspace />);

    const jobLink = await screen.findByRole("link", { name: "Tulis ringkasan artikel" });
    expect(jobLink.getAttribute("href")).toBe("/karya/22222222-2222-4222-8222-222222222222");
    expect(screen.getByText("Rp 35.000")).toBeTruthy();
    expect(screen.queryByText("Rp 20.000")).toBeNull();
    expect(screen.getAllByText("2 dari 3 slot tersisa")).toHaveLength(2);
    expect(screen.getByText("Tanpa bayaran")).toBeTruthy();
    expect(screen.getByText(/Mitra membayar langsung di luar Pulih/)).toBeTruthy();
    expect(screen.getAllByText("Mitra Uji")).toHaveLength(2);
  });

  it("shows the empty state when no job matches", async () => {
    stubAuthenticatedUser();
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL) => {
        const url = String(input);
        if (url.includes("/karya/skills")) return jsonResponse({ data: SKILLS });
        if (url.includes("/karya/my-skills")) return jsonResponse({ data: [] });
        if (url.includes("/karya/jobs")) return jsonResponse({ data: [] });
        throw new Error(`Unexpected request: ${url}`);
      }),
    );

    renderWithQueryClient(<KaryaWorkspace />);

    expect(await screen.findByText("Belum ada pekerjaan")).toBeTruthy();
  });

  it("sends the search term, grouped skill, and sort to the API", async () => {
    stubAuthenticatedUser();
    const urls: string[] = [];
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL) => {
        const url = String(input);
        urls.push(url);
        if (url.includes("/karya/skills")) return jsonResponse({ data: SKILLS });
        if (url.includes("/karya/my-skills")) return jsonResponse({ data: [] });
        if (url.includes("/karya/jobs")) return jsonResponse({ data: [makeJob()] });
        throw new Error(`Unexpected request: ${url}`);
      }),
    );

    renderWithQueryClient(<KaryaWorkspace />);
    await screen.findByText("Tulis ringkasan artikel");
    expect(urls.some((url) => url.includes("/karya/jobs?") && !new URL(url).searchParams.has("sort"))).toBe(true);

    fireEvent.change(screen.getByLabelText("Cari pekerjaan"), {
      target: { value: "artikel" },
    });
    fireEvent.click(screen.getByRole("button", { name: /^Cari$/ }));

    await waitFor(() => {
      expect(
        urls.some((url) => url.includes("q=artikel")),
      ).toBe(true);
    });

    const skillSelect = screen.getByRole("combobox", { name: "Keterampilan" });
    const contentGroup = within(skillSelect).getByRole("group", { name: "Konten" });
    const otherGroup = within(skillSelect).getByRole("group", { name: "Lainnya" });
    expect(within(contentGroup).getByRole("option", { name: "Menulis" })).toBeTruthy();
    expect(within(otherGroup).getByRole("option", { name: "Desain" })).toBeTruthy();
    fireEvent.change(skillSelect, {
      target: { value: "WRITING" },
    });

    await waitFor(() => {
      expect(
        urls.some(
          (url) => url.includes("skillCode=WRITING") && url.includes("q=artikel"),
        ),
      ).toBe(true);
    });

    const sortSelect = screen.getByRole("combobox", { name: "Urutkan" });
    expect(within(sortSelect).getAllByRole("option").map((option) => option.textContent))
      .toEqual(["Tenggat terdekat", "Terbaru", "Terlama", "Termurah", "Termahal", "Tercepat", "Durasi terlama"]);
    fireEvent.change(sortSelect, { target: { value: "PRICE_DESC" } });

    await waitFor(() => {
      expect(urls.some((url) => {
        const params = new URL(url).searchParams;
        return params.get("sort") === "PRICE_DESC" &&
          params.get("skillCode") === "WRITING" &&
          params.get("q") === "artikel";
      })).toBe(true);
    });
  });

  it("clears the search draft when filters are reset", async () => {
    stubAuthenticatedUser();
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL) => {
        const url = String(input);
        if (url.includes("/karya/skills")) return jsonResponse({ data: SKILLS });
        if (url.includes("/karya/my-skills")) return jsonResponse({ data: [] });
        if (url.includes("/karya/jobs")) return jsonResponse({ data: [] });
        throw new Error(`Unexpected request: ${url}`);
      }),
    );

    renderWithQueryClient(<KaryaWorkspace />);
    await screen.findByText("Belum ada pekerjaan");

    fireEvent.change(screen.getByLabelText("Cari pekerjaan"), {
      target: { value: "artikel" },
    });
    fireEvent.click(screen.getByRole("button", { name: /^Cari$/ }));

    await screen.findByText("Tidak ada pekerjaan yang cocok");
    fireEvent.click(screen.getByRole("button", { name: /Hapus filter/i }));

    expect(
      (screen.getByLabelText("Cari pekerjaan") as HTMLInputElement).value,
    ).toBe("");
  });

  it("surfaces a load error with retry", async () => {
    stubAuthenticatedUser();
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL) => {
        const url = String(input);
        if (url.includes("/karya/skills")) return jsonResponse({ data: SKILLS });
        if (url.includes("/karya/jobs")) {
          return jsonResponse(
            {
              error: {
                code: "SERVICE_UNAVAILABLE",
                message: "Layanan sementara tidak tersedia.",
                requestId: "req-1",
              },
            },
            503,
          );
        }
        throw new Error(`Unexpected request: ${url}`);
      }),
    );

    renderWithQueryClient(<KaryaWorkspace />);

    expect(await screen.findByText("Pekerjaan gagal dimuat")).toBeTruthy();
    expect(
      screen.getByText(/Layanan Karya sedang tidak tersedia/),
    ).toBeTruthy();
  });

  it("displays non-blocking skillMatch summary on job cards", async () => {
    stubAuthenticatedUser();
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL) => {
        const url = String(input);
        if (url.includes("/karya/skills")) return jsonResponse({ data: SKILLS });
        if (url.includes("/karya/my-skills")) return jsonResponse({ data: [] });
        if (url.includes("/karya/jobs")) {
          return jsonResponse({
            data: [
              makeJob({
                id: "job-eligible",
                title: "Pekerjaan cocok",
                skillMatch: { matchedCount: 1, totalRequired: 1, eligible: true },
              }),
              makeJob({
                id: "job-partial",
                title: "Pekerjaan tetap terbuka",
                skillMatch: { matchedCount: 0, totalRequired: 1, eligible: false },
              }),
            ],
          });
        }
        throw new Error(`Unexpected request: ${url}`);
      }),
    );

    renderWithQueryClient(<KaryaWorkspace />);

    expect(
      await screen.findByText("Keterampilan cocok (1/1)"),
    ).toBeTruthy();
    expect(
      screen.getByText(/Cocok 0 dari 1 keterampilan · tetap bisa diambil/i),
    ).toBeTruthy();
  });
});
