import { cleanup, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { renderWithQueryClient } from "@/test/render";
import {
  makeAuthDouble,
  setSupabaseDouble,
  supabaseDouble,
} from "@/test/supabase-double";
import type { KaryaJob, PartnerProfile } from "../constants";
import { makeAssignment } from "@/test/karya-fixture";
import { PartnerWorkspace } from "./partner-workspace";

vi.mock("@/lib/supabase/client", () => ({
  getSupabaseBrowserClient: () => supabaseDouble.current,
}));

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

function errorResponse(code: string, status: number): Response {
  return jsonResponse(
    { error: { code, message: code, requestId: "req-test" } },
    status,
  );
}

function stubAuthenticatedUser() {
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://example.supabase.co");
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "sb_publishable_test");
  setSupabaseDouble(makeAuthDouble());
}

const JOB_ID = "55555555-5555-4555-8555-555555555555";

function makeProfile(partial: Partial<PartnerProfile> = {}): PartnerProfile {
  return {
    id: "66666666-6666-4666-8666-666666666666",
    displayName: "Mitra Uji",
    demoOnly: true,
    status: "VERIFIED",
    verifiedAt: "2026-12-02T00:00:00.000Z",
    ownerId: "u1",
    ownerUsername: "mitra_uji",
    description: "Menyediakan pekerjaan penulisan konten.",
    reviewReasonCode: null,
    createdAt: "2026-12-01T00:00:00.000Z",
    updatedAt: "2026-12-02T00:00:00.000Z",
    ...partial,
  };
}

function makeJob(partial: Partial<KaryaJob> = {}): KaryaJob {
  return {
    id: JOB_ID,
    partnerId: "66666666-6666-4666-8666-666666666666",
    partner: {
      id: "66666666-6666-4666-8666-666666666666",
      displayName: "Mitra Uji",
      demoOnly: true,
      status: "VERIFIED",
      verifiedAt: "2026-12-02T00:00:00.000Z",
    },
    title: "Draf pekerjaan contoh",
    description: "Deskripsi contoh yang cukup panjang.",
    instructions: "Instruksi contoh untuk pekerja.",
    deliverableType: "TEXT",
    acceptanceCriteria: "Kriteria contoh yang jelas.",
    estimatedMinutes: 60,
    rewardIdr: "25000",
    quota: 2,
    claimedCount: 0,
    remainingSlots: 2,
    deadlineAt: "2027-01-20T10:00:00.000Z",
    revisionLimit: 2,
    paymentCommitment: "Dibayar penuh lewat transfer setelah disetujui.",
    fundingStatus: "UNFUNDED",
    fundingLabel: "Belum ada pendanaan",
    status: "DRAFT",
    demoOnly: true,
    isClaimable: false,
    nonEscrowNotice: "Pembayaran dilakukan di luar Pulih, bukan escrow.",
    revision: 5,
    reviewReasonCode: null,
    reviewNote: null,
    skills: [],
    createdAt: "2026-12-01T00:00:00.000Z",
    updatedAt: "2026-12-01T00:00:00.000Z",
    ...partial,
  };
}

const SKILLS = [
  { id: "77777777-7777-4777-8777-777777777777", code: "WRITING", name: "Menulis" },
];

beforeEach(() => {
  // Freeze only `Date`: fixtures use fixed 2027 deadlines and the draft form
  // rejects deadlines in the past, so the suite must not depend on real time.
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

describe("PartnerWorkspace", () => {
  it("shows the application form when the account has no partner profile", async () => {
    stubAuthenticatedUser();
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL) => {
        const url = String(input);
        if (url.includes("/partner/profile")) return errorResponse("NOT_FOUND", 404);
        if (url.includes("/karya/skills")) return jsonResponse({ data: SKILLS });
        throw new Error(`Unexpected request: ${url}`);
      }),
    );

    renderWithQueryClient(<PartnerWorkspace />);

    expect(await screen.findByText("Daftar jadi mitra")).toBeTruthy();
    expect(
      screen.queryByRole("button", { name: /Buat pekerjaan/i }),
    ).toBeNull();
  });

  it("uploads an optional organization logo before sending the partner application", async () => {
    stubAuthenticatedUser();
    vi.stubGlobal("URL", class extends URL {
      static createObjectURL() { return "blob:preview"; }
      static revokeObjectURL() {}
    });
    const request = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      if (url.endsWith("/partner/profile") && init?.method === "POST") return jsonResponse({ data: makeProfile({ status: "PENDING", hasLogo: true }) });
      if (url.endsWith("/partner/profile")) return errorResponse("NOT_FOUND", 404);
      if (url.endsWith("/partner/images")) return jsonResponse({ data: { objectKey: "private/logo.png" } });
      if (url.endsWith("/karya/skills")) return jsonResponse({ data: SKILLS });
      throw new Error("Unexpected request: " + url);
    });
    vi.stubGlobal("fetch", request);
    renderWithQueryClient(<PartnerWorkspace />);

    fireEvent.change(await screen.findByLabelText("Nama organisasi"), { target: { value: "Studio Aksara" } });
    fireEvent.change(screen.getByLabelText("Deskripsi mitra"), { target: { value: "Menyiapkan naskah singkat untuk kegiatan warga." } });
    const logo = new File(["image-bytes"], "logo.png", { type: "image/png" });
    fireEvent.change(screen.getByLabelText("Logo organisasi"), { target: { files: [logo] } });
    expect(await screen.findByAltText("Pratinjau gambar")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Kirim pendaftaran" }));
    await waitFor(() => {
      const application = request.mock.calls.find(([url, init]) => String(url).endsWith("/partner/profile") && init?.method === "POST");
      expect(application?.[1]?.body).toBe(JSON.stringify({ displayName: "Studio Aksara", description: "Menyiapkan naskah singkat untuk kegiatan warga.", demoOnly: true, logoObjectKey: "private/logo.png" }));
    });
    expect(request.mock.calls.some(([url, init]) => String(url).endsWith("/partner/images") && init?.method === "POST" && init.body instanceof FormData && init.body.get("file") === logo && init.body.get("kind") === "PARTNER_LOGO")).toBe(true);
  });

  it("keeps the editor closed while the partner is pending", async () => {
    stubAuthenticatedUser();
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL) => {
        const url = String(input);
        if (url.includes("/partner/profile")) {
          return jsonResponse({ data: makeProfile({ status: "PENDING" }) });
        }
        if (url.includes("/karya/skills")) return jsonResponse({ data: SKILLS });
        throw new Error(`Unexpected request: ${url}`);
      }),
    );

    renderWithQueryClient(<PartnerWorkspace />);

    expect(
      await screen.findByText(/Pendaftaran mitra sedang ditinjau admin/i),
    ).toBeTruthy();
    expect(screen.queryByRole("button", { name: /Buat pekerjaan/i })).toBeNull();
  });

  it("lists jobs with admin review feedback for a verified partner", async () => {
    stubAuthenticatedUser();
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL) => {
        const url = String(input);
        if (url.includes("/partner/profile")) {
          return jsonResponse({ data: makeProfile() });
        }
        if (url.includes("/karya/skills")) return jsonResponse({ data: SKILLS });
        if (url.includes("/partner/jobs")) {
          return jsonResponse({
            data: [
              makeJob({
                reviewReasonCode: "TERMS_INCOMPLETE",
                reviewNote: "Lengkapi kriteria penerimaan.",
              }),
            ],
          });
        }
        throw new Error(`Unexpected request: ${url}`);
      }),
    );

    renderWithQueryClient(<PartnerWorkspace />);

    expect(await screen.findByText("Draf pekerjaan contoh")).toBeTruthy();
    expect(screen.getByText("Draf")).toBeTruthy();
    expect(screen.getByText(/Catatan tinjauan admin/i)).toBeTruthy();
    expect(screen.getByText("Lengkapi kriteria penerimaan.")).toBeTruthy();
    expect(screen.getByRole("button", { name: /Buat pekerjaan/i })).toBeTruthy();
  });

  it("creates a draft with an uploaded cover and an Idempotency-Key", async () => {
    stubAuthenticatedUser();
    vi.stubGlobal("URL", class extends URL {
      static createObjectURL() { return "blob:cover"; }
      static revokeObjectURL() {}
    });
    const postHeaders: string[] = [];
    const postBodies: Array<Record<string, unknown>> = [];
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = String(input);
        const method = init?.method ?? "GET";
        if (url.includes("/partner/profile")) {
          return jsonResponse({ data: makeProfile() });
        }
        if (url.includes("/karya/skills")) return jsonResponse({ data: SKILLS });
        if (url.endsWith("/partner/images") && init?.body instanceof FormData) {
          expect(init.body.get("kind")).toBe("JOB_COVER");
          expect((init.body.get("file") as File).type).toBe("image/png");
          return jsonResponse({ data: { objectKey: "private/cover.png" } });
        }
        if (url.endsWith("/partner/jobs") && method === "POST") {
          postHeaders.push(String(new Headers(init?.headers).get("Idempotency-Key")));
          postBodies.push(JSON.parse(String(init?.body)) as Record<string, unknown>);
          return jsonResponse({ data: makeJob({ title: "Pekerjaan baru" }) }, 201);
        }
        if (url.includes("/partner/jobs")) return jsonResponse({ data: [] });
        throw new Error(`Unexpected request: ${url}`);
      }),
    );

    renderWithQueryClient(<PartnerWorkspace />);

    fireEvent.click(await screen.findByRole("button", { name: /Buat pekerjaan/i }));

    fireEvent.change(screen.getByLabelText("Judul"), {
      target: { value: "Pekerjaan baru untuk ditinjau" },
    });
    fireEvent.change(screen.getByLabelText("Deskripsi"), {
      target: { value: "Deskripsi pekerjaan yang cukup panjang." },
    });
    fireEvent.change(screen.getByLabelText("Instruksi kerja"), {
      target: { value: "Kerjakan sesuai instruksi yang jelas ini." },
    });
    fireEvent.change(screen.getByLabelText("Kriteria diterima"), {
      target: { value: "Kriteria yang dapat diperiksa dengan jelas." },
    });
    fireEvent.change(screen.getByLabelText("Tarif (IDR, angka bulat)"), {
      target: { value: "25000" },
    });
    fireEvent.change(screen.getByLabelText("Komitmen pembayaran"), {
      target: { value: "Dibayar penuh setelah kiriman disetujui." },
    });
    fireEvent.change(screen.getByLabelText("Tenggat (WIB)"), {
      target: { value: "2027-02-01T10:00" },
    });

    const cover = new File(["image-bytes"], "cover.png", { type: "image/png" });
    fireEvent.change(screen.getByLabelText("Sampul pekerjaan"), { target: { files: [cover] } });
    fireEvent.click(screen.getByRole("button", { name: /^Buat draf$/ }));

    await waitFor(() => expect(postBodies).toHaveLength(1));
    expect(postBodies[0]).toMatchObject({
      title: "Pekerjaan baru untuk ditinjau",
      rewardIdr: "25000",
      coverObjectKey: "private/cover.png",
      deadlineAt: "2027-02-01T10:00:00+07:00",
    });
    expect(postHeaders[0]).toMatch(/^[0-9a-f-]{36}$/i);
  });

  it("sends the current revision when updating a draft", async () => {
    stubAuthenticatedUser();
    const patchBodies: Array<Record<string, unknown>> = [];
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = String(input);
        const method = init?.method ?? "GET";
        if (url.includes("/partner/profile")) {
          return jsonResponse({ data: makeProfile() });
        }
        if (url.includes("/karya/skills")) return jsonResponse({ data: SKILLS });
        if (url.includes(`/partner/jobs/${JOB_ID}`) && method === "PATCH") {
          patchBodies.push(JSON.parse(String(init?.body)) as Record<string, unknown>);
          return jsonResponse({ data: makeJob({ revision: 6 }) });
        }
        if (url.includes("/partner/jobs")) return jsonResponse({ data: [makeJob()] });
        throw new Error(`Unexpected request: ${url}`);
      }),
    );

    renderWithQueryClient(<PartnerWorkspace />);

    fireEvent.click(await screen.findByRole("button", { name: /Sunting draf/i }));

    fireEvent.change(screen.getByLabelText("Judul"), {
      target: { value: "Judul draf yang diperbarui" },
    });
    fireEvent.click(screen.getByRole("button", { name: /^Simpan draf$/ }));

    await waitFor(() => expect(patchBodies).toHaveLength(1));
    expect(patchBodies[0]?.revision).toBe(5);
    expect(patchBodies[0]?.title).toBe("Judul draf yang diperbarui");
    expect("demoOnly" in (patchBodies[0] ?? {})).toBe(false);
    expect(patchBodies[0]?.skillRequirements).toEqual([]);
    expect(
      await screen.findByText(/Draf "Draf pekerjaan contoh" diperbarui/),
    ).toBeTruthy();
  });

  it("loads the draft for each job when switching editors", async () => {
    stubAuthenticatedUser();
    const otherId = "88888888-8888-4888-8888-888888888888";
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL) => {
        const url = String(input);
        if (url.includes("/partner/profile")) {
          return jsonResponse({ data: makeProfile() });
        }
        if (url.includes("/karya/skills")) return jsonResponse({ data: SKILLS });
        if (url.includes("/partner/jobs")) {
          return jsonResponse({
            data: [
              makeJob({ title: "Draf pertama" }),
              makeJob({ id: otherId, title: "Draf kedua" }),
            ],
          });
        }
        throw new Error(`Unexpected request: ${url}`);
      }),
    );

    renderWithQueryClient(<PartnerWorkspace />);

    await screen.findByText("Draf pertama");
    const editButtons = screen.getAllByRole("button", { name: /Sunting draf/i });

    fireEvent.click(editButtons[0]!);
    fireEvent.change(screen.getByLabelText("Judul"), {
      target: { value: "Judul sementara" },
    });

    fireEvent.click(editButtons[1]!);
    expect(
      (screen.getByLabelText("Judul") as HTMLInputElement).value,
    ).toBe("Draf kedua");
  });

  it("shows a close-job error inside the dialog", async () => {
    stubAuthenticatedUser();
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = String(input);
        const method = init?.method ?? "GET";
        if (url.includes("/partner/profile")) {
          return jsonResponse({ data: makeProfile() });
        }
        if (url.includes("/karya/skills")) return jsonResponse({ data: SKILLS });
        if (url.endsWith("/close") && method === "POST") {
          return errorResponse("CONFLICT", 409);
        }
        if (url.includes("/partner/jobs")) return jsonResponse({ data: [makeJob()] });
        throw new Error(`Unexpected request: ${url}`);
      }),
    );

    renderWithQueryClient(<PartnerWorkspace />);

    fireEvent.click(
      await screen.findByRole("button", { name: /Tutup pekerjaan/i }),
    );
    const dialog = await screen.findByRole("dialog");
    fireEvent.click(
      within(dialog).getByRole("button", { name: /Tutup pekerjaan/i }),
    );

    expect(
      await within(dialog).findByText(/sudah berubah atau statusnya/i),
    ).toBeTruthy();
  });

  it("keeps the saving draft locked and blocks opening another draft until the save lands", async () => {
    stubAuthenticatedUser();
    const otherId = "88888888-8888-4888-8888-888888888888";
    let releasePatch: (() => void) | null = null;
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = String(input);
        const method = init?.method ?? "GET";
        if (url.includes("/partner/profile")) {
          return jsonResponse({ data: makeProfile() });
        }
        if (url.includes("/karya/skills")) return jsonResponse({ data: SKILLS });
        if (url.includes(`/partner/jobs/${JOB_ID}`) && method === "PATCH") {
          await new Promise<void>((resolve) => {
            releasePatch = resolve;
          });
          return jsonResponse({ data: makeJob({ revision: 6 }) });
        }
        if (url.includes("/partner/jobs")) {
          return jsonResponse({
            data: [
              makeJob({ title: "Draf pertama" }),
              makeJob({ id: otherId, title: "Draf kedua" }),
            ],
          });
        }
        throw new Error(`Unexpected request: ${url}`);
      }),
    );

    renderWithQueryClient(<PartnerWorkspace />);

    await screen.findByText("Draf pertama");
    const editButtons = () =>
      screen.getAllByRole("button", {
        name: /Sunting draf/i,
      }) as HTMLButtonElement[];
    const submitButtons = () =>
      screen.getAllByRole("button", {
        name: /Kirim untuk ditinjau/i,
      }) as HTMLButtonElement[];

    // Save the first draft, then its row must stay locked even after we open
    // the second draft's editor.
    fireEvent.click(editButtons()[0]!);
    fireEvent.click(screen.getByRole("button", { name: /^Simpan draf$/ }));
    await waitFor(() => expect(releasePatch).not.toBeNull());
    expect(editButtons()[1]!.disabled).toBe(true);
    expect(submitButtons()[0]!.disabled).toBe(true);

    releasePatch!();
    await waitFor(() => expect(screen.queryByLabelText("Judul")).toBeNull());
    await waitFor(() => expect(editButtons()[1]!.disabled).toBe(false));
    expect(submitButtons()[0]!.disabled).toBe(false);
  });

  it("locks status actions for the draft that is open in the editor until the save lands", async () => {
    stubAuthenticatedUser();
    let releasePatch: (() => void) | null = null;
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = String(input);
        const method = init?.method ?? "GET";
        if (url.includes("/partner/profile")) {
          return jsonResponse({ data: makeProfile() });
        }
        if (url.includes("/karya/skills")) return jsonResponse({ data: SKILLS });
        if (url.includes(`/partner/jobs/${JOB_ID}`) && method === "PATCH") {
          await new Promise<void>((resolve) => {
            releasePatch = resolve;
          });
          return jsonResponse({ data: makeJob({ revision: 6 }) });
        }
        if (url.includes("/partner/jobs")) return jsonResponse({ data: [makeJob()] });
        throw new Error(`Unexpected request: ${url}`);
      }),
    );

    renderWithQueryClient(<PartnerWorkspace />);

    await screen.findByText("Draf pekerjaan contoh");
    const submit = () =>
      screen.getByRole("button", {
        name: /Kirim untuk ditinjau/i,
      }) as HTMLButtonElement;
    const close = () =>
      screen.getByRole("button", {
        name: /Tutup pekerjaan/i,
      }) as HTMLButtonElement;
    expect(submit().disabled).toBe(false);
    expect(close().disabled).toBe(false);

    // Opening the editor for this draft must block its status actions.
    fireEvent.click(screen.getByRole("button", { name: /Sunting draf/i }));
    expect(submit().disabled).toBe(true);
    expect(close().disabled).toBe(true);

    // Still blocked while the editor save is in flight.
    fireEvent.click(screen.getByRole("button", { name: /^Simpan draf$/ }));
    await waitFor(() => expect(releasePatch).not.toBeNull());
    expect(submit().disabled).toBe(true);
    expect(close().disabled).toBe(true);

    // Once the save lands the editor closes, so the actions unlock again.
    releasePatch!();
    await waitFor(() => expect(screen.queryByLabelText("Judul")).toBeNull());
    await waitFor(() => expect(submit().disabled).toBe(false));
    expect(close().disabled).toBe(false);
  });

  it("loads assignment detail before offering review actions from the list", async () => {
    stubAuthenticatedUser();
    const ASSIGNMENT_ID = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL) => {
        const url = String(input);
        // The list endpoint omits submissions/payment/disputes, so the row must
        // read the detail endpoint before it can show review actions.
        if (url.endsWith(`/karya/assignments/${ASSIGNMENT_ID}`)) {
          return jsonResponse({
            data: makeAssignment({
              id: ASSIGNMENT_ID,
              status: "SUBMITTED",
              submissions: [
                {
                  id: "sub-1",
                  version: 1,
                  textBody: "hasil pertama",
                  submittedAt: "2026-12-04T00:00:00.000Z",
                  files: [],
                  review: null,
                },
              ],
            }),
          });
        }
        if (url.includes("/karya/assignments")) {
          return jsonResponse({
            data: [makeAssignment({ id: ASSIGNMENT_ID, status: "SUBMITTED" })],
          });
        }
        if (url.includes("/partner/profile")) {
          return jsonResponse({ data: makeProfile() });
        }
        if (url.includes("/karya/skills")) return jsonResponse({ data: SKILLS });
        if (url.includes("/partner/jobs")) return jsonResponse({ data: [] });
        throw new Error(`Unexpected request: ${url}`);
      }),
    );

    renderWithQueryClient(<PartnerWorkspace />);

    expect(await screen.findByText("Hasil masuk")).toBeTruthy();
    expect(await screen.findByText("Tulis ringkasan artikel")).toBeTruthy();
    expect(screen.getByText(/Pekerja pekerja_uji/)).toBeTruthy();
    expect(
      await screen.findByRole("button", { name: /Tinjau hasil/i }),
    ).toBeTruthy();
  });

  it("offers the payment proof form when the detail says it is awaiting payment", async () => {
    stubAuthenticatedUser();
    const ASSIGNMENT_ID = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL) => {
        const url = String(input);
        if (url.endsWith(`/karya/assignments/${ASSIGNMENT_ID}`)) {
          return jsonResponse({
            data: makeAssignment({
              id: ASSIGNMENT_ID,
              status: "AWAITING_PAYMENT",
              payment: {
                id: "pay-1",
                amountIdr: "20000",
                status: "AWAITING",
                proofObjectKey: null,
                paidClaimedAt: null,
                confirmedAt: null,
                createdAt: "2026-12-04T00:00:00.000Z",
                updatedAt: "2026-12-04T00:00:00.000Z",
              },
            }),
          });
        }
        if (url.includes("/karya/assignments")) {
          return jsonResponse({
            data: [
              makeAssignment({ id: ASSIGNMENT_ID, status: "AWAITING_PAYMENT" }),
            ],
          });
        }
        if (url.includes("/partner/profile")) {
          return jsonResponse({ data: makeProfile() });
        }
        if (url.includes("/karya/skills")) return jsonResponse({ data: SKILLS });
        if (url.includes("/partner/jobs")) return jsonResponse({ data: [] });
        throw new Error(`Unexpected request: ${url}`);
      }),
    );

    renderWithQueryClient(<PartnerWorkspace />);

    expect(
      await screen.findByRole("heading", { name: /Kirim bukti pembayaran/i }),
    ).toBeTruthy();
    expect(screen.getByText("Rp 20.000")).toBeTruthy();
  });

  it("uses partner perspective copy when a detail has no submissions yet", async () => {
    stubAuthenticatedUser();
    const ASSIGNMENT_ID = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL) => {
        const url = String(input);
        if (url.endsWith(`/karya/assignments/${ASSIGNMENT_ID}`)) {
          return jsonResponse({
            data: makeAssignment({ id: ASSIGNMENT_ID, status: "ASSIGNED" }),
          });
        }
        if (url.includes("/karya/assignments")) {
          return jsonResponse({
            data: [makeAssignment({ id: ASSIGNMENT_ID, status: "ASSIGNED" })],
          });
        }
        if (url.includes("/partner/profile")) {
          return jsonResponse({ data: makeProfile() });
        }
        if (url.includes("/karya/skills")) return jsonResponse({ data: SKILLS });
        if (url.includes("/partner/jobs")) return jsonResponse({ data: [] });
        throw new Error(`Unexpected request: ${url}`);
      }),
    );

    renderWithQueryClient(<PartnerWorkspace />);

    expect(
      await screen.findByText(
        /Hasil pekerja muncul di sini setelah mereka mengirim pekerjaan/i,
      ),
    ).toBeTruthy();
  });
});
