import {
  cleanup,
  fireEvent,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { renderWithQueryClient } from "@/test/render";
import type {
  AppointmentItem,
  AvailabilitySlotItem,
  ProfessionalItem,
} from "./constants";
import { KonsultasiDetailWorkspace } from "./konsultasi-detail-workspace";
import { KonsultasiWorkspace } from "./konsultasi-workspace";
import { ProfessionalWorkspace } from "./professional-workspace";

/**
 * Mirrors real `useSession()` contract (`use-session.ts`):
 * `profile` is ALWAYS `null`; components MUST fetch `GET /me` via `useProfile`.
 */
let mockSession: {
  status: "memuat" | "masuk" | "keluar";
  loading: boolean;
  userId: string | null;
  accessToken: string | null;
  profile: null;
  username: string | null;
};

vi.mock("@/features/auth/use-session", () => ({
  useSession: () => mockSession,
}));

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

function makeMeProfile(id: string, roles: string[], username = "uji_user") {
  return {
    id,
    username,
    displayName: username,
    timezone: "Asia/Jakarta",
    roles,
  };
}

const SANDBOX_NOTICE =
  "Mode Sandbox: jadwal profesional dan janji temu ini adalah data simulasi.";
const NON_CLINICAL_NOTICE =
  "Pulih bukan layanan medis dan tidak menyediakan diagnosis klinis.";

const PROFILE_USER_ID = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const OTHER_USER_ID = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";
const ADMIN_PROFILE_ID = "cccccccc-cccc-4ccc-8ccc-cccccccccccc";
const PROF_PROFILE_ID = "dddddddd-dddd-4ddd-8ddd-dddddddddddd";

const PROF_A: ProfessionalItem = {
  id: "11111111-1111-4111-8111-111111111111",
  displayName: "Sinta Rahma, M.Psi.",
  category: "PSYCHOLOGIST",
  specialties: ["Kebiasaan digital", "Pemulihan perilaku"],
  serviceScope: "Pendampingan kebiasaan digital non-klinis",
  bio: "Pendamping pemulihan perilaku dan kebiasaan digital.",
  demoOnly: true,
  verifiedAt: "2026-12-01T00:00:00.000Z",
  openSlotCount: 2,
  sandboxNotice: SANDBOX_NOTICE,
  nonClinicalNotice: NON_CLINICAL_NOTICE,
};

const SLOT_1: AvailabilitySlotItem = {
  id: "22222222-2222-4222-8222-222222222222",
  professionalId: PROF_A.id,
  startsAt: "2026-12-20T03:00:00.000Z",
  endsAt: "2026-12-20T03:45:00.000Z",
  kind: "FREE_INTRO",
  feeIdr: "0",
  status: "OPEN",
  demoOnly: true,
};

const SLOT_2: AvailabilitySlotItem = {
  id: "33333333-3333-4333-8333-333333333333",
  professionalId: PROF_A.id,
  startsAt: "2026-12-21T03:00:00.000Z",
  endsAt: "2026-12-21T03:45:00.000Z",
  kind: "FREE_INTRO",
  feeIdr: "0",
  status: "OPEN",
  demoOnly: true,
};

function makeAppointment(
  overrides: Partial<AppointmentItem> = {},
): AppointmentItem {
  return {
    id: "44444444-4444-4444-8444-444444444444",
    slotId: SLOT_1.id,
    userId: PROFILE_USER_ID,
    status: "REQUESTED",
    demoOnly: true,
    note: "Ingin bahas pemicu malam hari",
    cancelReason: null,
    supersedesId: null,
    professional: {
      id: PROF_A.id,
      displayName: PROF_A.displayName,
      category: PROF_A.category,
      demoOnly: true,
    },
    slot: {
      ...SLOT_1,
      status: "HELD",
    },
    conversationId: "99999999-9999-4999-8999-999999999999",
    requestedAt: "2026-12-10T01:00:00.000Z",
    confirmedAt: null,
    cancelledAt: null,
    completedAt: null,
    expiresAt: "2026-12-10T03:00:00.000Z",
    sandboxNotice: SANDBOX_NOTICE,
    nonClinicalNotice: NON_CLINICAL_NOTICE,
    ...overrides,
  };
}

beforeEach(() => {
  mockSession = {
    status: "masuk",
    loading: false,
    userId: "auth-uid-user-1",
    accessToken: "test-token",
    profile: null,
    username: "pengguna_uji",
  };
});

afterEach(() => {
  vi.unstubAllGlobals();
  cleanup();
});

describe("KonsultasiWorkspace", () => {
  it("renders official referral banner above consultant directory cards linking to /konsultasi/[id]", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = String(input);
        const method = init?.method ?? "GET";

        if (url.endsWith("/me") && method === "GET") {
          return jsonResponse({ data: makeMeProfile(PROFILE_USER_ID, ["USER"]) });
        }
        if (url.endsWith("/professionals") && method === "GET") {
          return jsonResponse({ data: [PROF_A] });
        }
        if (url.endsWith("/appointments") && method === "GET") {
          return jsonResponse({ data: [] });
        }
        throw new Error(`Unexpected request: ${method} ${url}`);
      }),
    );

    renderWithQueryClient(<KonsultasiWorkspace />);

    const referralHeading = await screen.findByRole("heading", {
      name: /Butuh bantuan profesional nyata sekarang\?/i,
    });
    const officialLink = screen.getByRole("link", {
      name: /Buka Bantuan Resmi \(Healing119\)/i,
    });
    expect(officialLink.getAttribute("href")).toBe("/bantuan");

    const dirHeading = await screen.findByRole("heading", {
      name: /Direktori Pendamping/i,
    });
    expect(
      Boolean(
        referralHeading.compareDocumentPosition(dirHeading) &
          Node.DOCUMENT_POSITION_FOLLOWING,
      ),
    ).toBe(true);

    expect(screen.queryByText("Mode Sandbox")).toBeNull();
    expect(screen.getByAltText(`Foto ${PROF_A.displayName}`)).toBeTruthy();

    const detailLink = await screen.findByRole("link", {
      name: /Lihat profil & jadwal/i,
    });
    expect(detailLink.getAttribute("href")).toBe(`/konsultasi/${PROF_A.id}`);
  });

  it("isolates own bookings from incoming professional and admin Sandbox rows in multi-role accounts", async () => {
    const ownBooking = makeAppointment({
      id: "44444444-4444-4444-8444-444444444444",
      userId: PROFILE_USER_ID,
      note: "Catatan pribadi milik sendiri",
    });
    const incomingClientBooking = makeAppointment({
      id: "55555555-5555-4555-8555-555555555555",
      userId: OTHER_USER_ID,
      note: "Catatan klien lain yang masuk",
      professional: {
        id: "66666666-6666-4666-8666-666666666666",
        displayName: "Multi Role User",
        category: "COUNSELOR",
        demoOnly: false,
      },
      demoOnly: false,
    });
    const adminSandboxBooking = makeAppointment({
      id: "77777777-7777-4777-8777-777777777777",
      userId: OTHER_USER_ID,
      note: "Catatan admin sandbox lain",
      demoOnly: true,
    });

    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL) => {
        const url = String(input);
        if (url.endsWith("/me")) {
          return jsonResponse({
            data: makeMeProfile(PROFILE_USER_ID, [
              "USER",
              "PROFESSIONAL",
              "ADMIN",
            ]),
          });
        }
        if (url.endsWith("/professionals")) {
          return jsonResponse({ data: [PROF_A] });
        }
        if (url.endsWith("/appointments")) {
          return jsonResponse({
            data: [ownBooking, incomingClientBooking, adminSandboxBooking],
          });
        }
        throw new Error(`Unexpected request: ${url}`);
      }),
    );

    renderWithQueryClient(<KonsultasiWorkspace />);

    const appointmentsHeading = await screen.findByRole("heading", {
      name: /Janji Temu Saya/i,
    });
    const section = appointmentsHeading.closest("section")!;

    await within(section).findByText(/Catatan pribadi milik sendiri/i);
    expect(
      within(section).queryByText(/Catatan klien lain yang masuk/i),
    ).toBeNull();
    expect(
      within(section).queryByText(/Catatan admin sandbox lain/i),
    ).toBeNull();

    const workspaceLink = within(section).getByRole("link", {
      name: /Kelola 2 jadwal masuk di Workspace Profesional/i,
    });
    expect(workspaceLink.getAttribute("href")).toBe("/professional");
  });

  it("handles reschedule and cancel with Idempotency-Key in Janji Temu Saya", async () => {
    const requests: Array<{
      url: string;
      method: string;
      idempotencyKey: string | null;
      body?: Record<string, unknown>;
    }> = [];

    const ownBooking = makeAppointment();

    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = String(input);
        const method = init?.method ?? "GET";
        const headers = new Headers(init?.headers);
        const idempotencyKey = headers.get("Idempotency-Key");

        if (url.endsWith("/me") && method === "GET") {
          return jsonResponse({ data: makeMeProfile(PROFILE_USER_ID, ["USER"]) });
        }
        if (url.endsWith("/professionals") && method === "GET") {
          return jsonResponse({ data: [PROF_A] });
        }
        if (
          url.includes(`/professionals/${PROF_A.id}/slots`) &&
          method === "GET"
        ) {
          return jsonResponse({ data: [SLOT_1, SLOT_2] });
        }
        if (url.endsWith("/appointments") && method === "GET") {
          return jsonResponse({ data: [ownBooking] });
        }
        if (
          url.endsWith(`/appointments/${ownBooking.id}/reschedule`) &&
          method === "POST"
        ) {
          const parsed = JSON.parse(String(init?.body)) as Record<
            string,
            unknown
          >;
          requests.push({ url, method, idempotencyKey, body: parsed });
          return jsonResponse({
            data: { ...ownBooking, slot: { ...SLOT_2, status: "HELD" } },
          });
        }
        if (
          url.endsWith(`/appointments/${ownBooking.id}/cancel`) &&
          method === "POST"
        ) {
          const parsed = JSON.parse(String(init?.body)) as Record<
            string,
            unknown
          >;
          requests.push({ url, method, idempotencyKey, body: parsed });
          return jsonResponse({
            data: { ...ownBooking, status: "CANCELLED" },
          });
        }
        throw new Error(`Unexpected request: ${method} ${url}`);
      }),
    );

    renderWithQueryClient(<KonsultasiWorkspace />);

    const appointmentsHeading = await screen.findByRole("heading", {
      name: /Janji Temu Saya/i,
    });
    const appointmentSection = appointmentsHeading.closest("section")!;

    fireEvent.click(
      within(appointmentSection).getByRole("button", {
        name: /Jadwalkan ulang/i,
      }),
    );
    const newSlotButtons = await within(appointmentSection).findAllByRole(
      "button",
      { name: /Gratis/i },
    );
    fireEvent.click(newSlotButtons[1]);
    fireEvent.click(
      within(appointmentSection).getByRole("button", {
        name: /Simpan jadwal ulang/i,
      }),
    );

    await waitFor(() => expect(requests).toHaveLength(1));
    expect(requests[0].idempotencyKey).toBeTruthy();
    expect(requests[0].body).toEqual({ newSlotId: SLOT_2.id });

    fireEvent.click(
      within(appointmentSection).getByRole("button", {
        name: /Batalkan janji/i,
      }),
    );
    fireEvent.change(
      within(appointmentSection).getByLabelText(
        /Alasan pembatalan \(opsional\)/i,
      ),
      { target: { value: "Ada agenda mendadak" } },
    );
    fireEvent.click(
      within(appointmentSection).getByRole("button", {
        name: /Konfirmasi pembatalan/i,
      }),
    );

    await waitFor(() => expect(requests).toHaveLength(2));
    expect(requests[1].idempotencyKey).toBeTruthy();
    expect(requests[1].body).toEqual({ reason: "Ada agenda mendadak" });
  });

  it("renders profile error state when GET /me fails", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL) => {
        const url = String(input);
        if (url.endsWith("/me")) {
          return jsonResponse(
            { error: { code: "UNAUTHORIZED", message: "Unauthorized" } },
            401,
          );
        }
        return jsonResponse({ data: [] });
      }),
    );

    renderWithQueryClient(<KonsultasiWorkspace />);

    expect(await screen.findByText(/Akun gagal dimuat/i)).toBeTruthy();
  });
});

describe("KonsultasiDetailWorkspace", () => {
  it("shows full bio, separates free and paid slots clearly, validates HTML, and submits booking with Idempotency-Key", async () => {
    const requests: Array<{
      url: string;
      method: string;
      idempotencyKey: string | null;
      body?: Record<string, unknown>;
    }> = [];
    const paidSlot: AvailabilitySlotItem = {
      ...SLOT_2,
      id: "33333333-3333-4333-8333-333333333399",
      kind: "PAID_EXTERNAL",
      feeIdr: "120000",
    };

    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = String(input);
        const method = init?.method ?? "GET";
        const headers = new Headers(init?.headers);
        const idempotencyKey = headers.get("Idempotency-Key");

        if (url.endsWith("/me") && method === "GET") {
          return jsonResponse({ data: makeMeProfile(PROFILE_USER_ID, ["USER"]) });
        }
        if (url.endsWith("/professionals") && method === "GET") {
          return jsonResponse({ data: [PROF_A] });
        }
        if (
          url.includes(`/professionals/${PROF_A.id}/slots`) &&
          method === "GET"
        ) {
          return jsonResponse({ data: [SLOT_1, paidSlot] });
        }
        if (url.endsWith("/appointments") && method === "POST") {
          const parsed = JSON.parse(String(init?.body)) as Record<
            string,
            unknown
          >;
          requests.push({ url, method, idempotencyKey, body: parsed });
          return jsonResponse({ data: makeAppointment({ slot: { ...paidSlot, status: "HELD" }, slotId: paidSlot.id }) }, 201);
        }
        throw new Error(`Unexpected request: ${method} ${url}`);
      }),
    );

    renderWithQueryClient(<KonsultasiDetailWorkspace professionalId={PROF_A.id} />);

    expect(await screen.findByText(PROF_A.bio!)).toBeTruthy();

    const freeList = await screen.findByRole("list", {
      name: /Slot tersedia: Sesi perkenalan gratis/i,
    });
    const paidList = await screen.findByRole("list", {
      name: /Slot tersedia: Sesi pendampingan berbayar/i,
    });
    expect(within(freeList).getByRole("button", { name: /Gratis/i })).toBeTruthy();

    const paidButton = within(paidList).getByRole("button", { name: /120\.000/i });
    fireEvent.click(paidButton);

    const noteInput = screen.getByLabelText(/Catatan singkat topik/i);
    fireEvent.change(noteInput, {
      target: { value: "<script>alert(1)</script>" },
    });
    fireEvent.click(screen.getByRole("button", { name: /Ajukan janji temu/i }));

    expect(
      await screen.findByText(/tidak boleh mengandung karakter < atau >/i),
    ).toBeTruthy();
    expect(requests).toHaveLength(0);

    fireEvent.change(noteInput, {
      target: { value: "Ingin bahas pemicu malam hari" },
    });
    fireEvent.click(screen.getByRole("button", { name: /Ajukan janji temu/i }));

    await waitFor(() => expect(requests).toHaveLength(1));
    expect(requests[0].idempotencyKey).toBeTruthy();
    expect(requests[0].body).toEqual({
      slotId: paidSlot.id,
      note: "Ingin bahas pemicu malam hari",
    });
    expect(await screen.findByText(/Permintaan jadwal tercatat/i)).toBeTruthy();
  });

  it("hides booking form, renders non-interactive read-only slots, and never sends POST /appointments for PROFESSIONAL-only or ADMIN-only accounts", async () => {
    for (const roles of [["PROFESSIONAL"], ["ADMIN"]]) {
      cleanup();
      mockSession = {
        ...mockSession,
        userId: `auth-uid-${roles[0]}`,
        profile: null,
      };

      const postCalls: string[] = [];
      vi.stubGlobal(
        "fetch",
        vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
          const url = String(input);
          const method = init?.method ?? "GET";
          if (method === "POST") {
            postCalls.push(url);
            return jsonResponse({ error: { code: "FORBIDDEN" } }, 403);
          }
          if (url.endsWith("/me")) {
            return jsonResponse({
              data: makeMeProfile(
                roles[0] === "ADMIN" ? ADMIN_PROFILE_ID : PROF_PROFILE_ID,
                roles,
              ),
            });
          }
          if (url.endsWith("/professionals")) {
            return jsonResponse({ data: [PROF_A] });
          }
          if (url.includes(`/professionals/${PROF_A.id}/slots`)) {
            return jsonResponse({ data: [SLOT_1] });
          }
          throw new Error(`Unexpected request: ${method} ${url}`);
        }),
      );

      renderWithQueryClient(<KonsultasiDetailWorkspace professionalId={PROF_A.id} />);

      const wsLink = await screen.findByRole("link", {
        name: /Buka Workspace Profesional/i,
      });
      expect(wsLink.getAttribute("href")).toBe("/professional");

      const slotList = await screen.findByRole("list", {
        name: /Slot tersedia: Sesi perkenalan gratis/i,
      });
      expect(within(slotList).getByText(/^Gratis$/i)).toBeTruthy();
      expect(within(slotList).queryAllByRole("button")).toHaveLength(0);

      expect(
        screen.queryByRole("button", { name: /Ajukan janji temu/i }),
      ).toBeNull();
      expect(postCalls).toHaveLength(0);
    }
  });

  it("allows multi-role USER+ADMIN account to submit booking with Idempotency-Key", async () => {
    const postRequests: Array<{
      idempotencyKey: string | null;
      body: Record<string, unknown>;
    }> = [];

    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = String(input);
        const method = init?.method ?? "GET";
        const headers = new Headers(init?.headers);
        if (url.endsWith("/me") && method === "GET") {
          return jsonResponse({
            data: makeMeProfile(ADMIN_PROFILE_ID, ["USER", "ADMIN"]),
          });
        }
        if (url.endsWith("/professionals") && method === "GET") {
          return jsonResponse({ data: [PROF_A] });
        }
        if (
          url.includes(`/professionals/${PROF_A.id}/slots`) &&
          method === "GET"
        ) {
          return jsonResponse({ data: [SLOT_1] });
        }
        if (url.endsWith("/appointments") && method === "POST") {
          postRequests.push({
            idempotencyKey: headers.get("Idempotency-Key"),
            body: JSON.parse(String(init?.body)) as Record<string, unknown>,
          });
          return jsonResponse(
            { data: makeAppointment({ userId: ADMIN_PROFILE_ID }) },
            201,
          );
        }
        throw new Error(`Unexpected request: ${method} ${url}`);
      }),
    );

    renderWithQueryClient(<KonsultasiDetailWorkspace professionalId={PROF_A.id} />);

    fireEvent.click(
      await screen.findByRole("button", {
        name: /Gratis/i,
      }),
    );
    fireEvent.click(screen.getByRole("button", { name: /Ajukan janji temu/i }));

    await waitFor(() => expect(postRequests).toHaveLength(1));
    expect(postRequests[0].idempotencyKey).toBeTruthy();
    expect(postRequests[0].body).toEqual({ slotId: SLOT_1.id });
  });

  it("shows /bantuan guidance on 409 slot conflict", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = String(input);
        const method = init?.method ?? "GET";
        if (url.endsWith("/me") && method === "GET") {
          return jsonResponse({ data: makeMeProfile(PROFILE_USER_ID, ["USER"]) });
        }
        if (url.endsWith("/professionals") && method === "GET") {
          return jsonResponse({ data: [PROF_A] });
        }
        if (
          url.includes(`/professionals/${PROF_A.id}/slots`) &&
          method === "GET"
        ) {
          return jsonResponse({ data: [SLOT_1] });
        }
        if (url.endsWith("/appointments") && method === "POST") {
          return jsonResponse(
            {
              error: {
                code: "SLOT_UNAVAILABLE",
                message: "Slot ini sudah dipilih pengguna lain.",
                requestId: "req-409",
              },
            },
            409,
          );
        }
        throw new Error(`Unexpected request: ${method} ${url}`);
      }),
    );

    renderWithQueryClient(<KonsultasiDetailWorkspace professionalId={PROF_A.id} />);

    fireEvent.click(await screen.findByRole("button", { name: /Gratis/i }));
    fireEvent.click(screen.getByRole("button", { name: /Ajukan janji temu/i }));

    const alert = await screen.findByRole("alert");
    expect(alert.textContent).toMatch(
      /Slot atau status janji temu sudah berubah/i,
    );
    const fallbackBantuan = screen.getByRole("link", {
      name: /Butuh bantuan segera\? Buka Bantuan Resmi/i,
    });
    expect(fallbackBantuan.getAttribute("href")).toBe("/bantuan");
  });
});

describe("ProfessionalWorkspace", () => {
  it("blocks plain USER role loaded from GET /me and provides link to /konsultasi", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL) => {
        const url = String(input);
        if (url.endsWith("/me")) {
          return jsonResponse({ data: makeMeProfile(PROFILE_USER_ID, ["USER"]) });
        }
        throw new Error(`Unexpected request: ${url}`);
      }),
    );

    renderWithQueryClient(<ProfessionalWorkspace />);

    expect(
      await screen.findByText(/Akses workspace profesional belum tersedia/i),
    ).toBeTruthy();
    const link = screen.getByRole("link", { name: /Buka Konsultasi/i });
    expect(link.getAttribute("href")).toBe("/konsultasi");
  });

  it("allows ADMIN+USER non-professional to create slot, confirm, and complete without showing cancel button or own bookings", async () => {
    const requests: Array<{
      url: string;
      method: string;
      idempotencyKey: string | null;
      body?: Record<string, unknown>;
    }> = [];

    const ownPersonalBooking = makeAppointment({
      id: "44444444-4444-4444-8444-444444444441",
      userId: ADMIN_PROFILE_ID,
      note: "Booking pribadi milik admin sendiri",
    });
    const incomingRequested = makeAppointment({
      id: "44444444-4444-4444-8444-444444444444",
      userId: OTHER_USER_ID,
      status: "REQUESTED",
      note: "Permintaan klien sandbox 1",
    });
    const incomingConfirmed = makeAppointment({
      id: "55555555-5555-4555-8555-555555555555",
      userId: OTHER_USER_ID,
      status: "CONFIRMED",
      note: "Permintaan klien sandbox 2",
    });

    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = String(input);
        const method = init?.method ?? "GET";
        const headers = new Headers(init?.headers);
        const idempotencyKey = headers.get("Idempotency-Key");

        if (url.endsWith("/me") && method === "GET") {
          return jsonResponse({
            data: makeMeProfile(ADMIN_PROFILE_ID, ["ADMIN", "USER"]),
          });
        }
        if (url.endsWith("/professionals") && method === "GET") {
          return jsonResponse({ data: [PROF_A] });
        }
        if (url.endsWith("/appointments") && method === "GET") {
          return jsonResponse({
            data: [ownPersonalBooking, incomingRequested, incomingConfirmed],
          });
        }
        if (url.endsWith("/professional/slots") && method === "POST") {
          const parsed = JSON.parse(String(init?.body)) as Record<
            string,
            unknown
          >;
          requests.push({ url, method, idempotencyKey, body: parsed });
          return jsonResponse({ data: SLOT_1 }, 201);
        }
        if (url.includes("/confirm") && method === "POST") {
          requests.push({ url, method, idempotencyKey });
          return jsonResponse({
            data: { ...incomingRequested, status: "CONFIRMED" },
          });
        }
        if (url.includes("/complete") && method === "POST") {
          requests.push({ url, method, idempotencyKey });
          return jsonResponse({
            data: { ...incomingConfirmed, status: "COMPLETED" },
          });
        }
        throw new Error(`Unexpected request: ${method} ${url}`);
      }),
    );

    renderWithQueryClient(<ProfessionalWorkspace />);

    const incoming = await screen.findByRole("heading", { name: "Jadwal masuk" });
    const addSlot = screen.getByRole("heading", { name: "Tambah slot ketersediaan" });
    expect(incoming.compareDocumentPosition(addSlot) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    const shortcut = screen.getByRole("link", { name: "Tambah waktu tersedia" });
    const target = shortcut.getAttribute("href");
    expect(target?.startsWith("#")).toBe(true);
    expect(document.getElementById(target?.slice(1) ?? "")?.contains(addSlot)).toBe(true);
    await screen.findByLabelText("Profil profesional");

    expect(
      screen.queryByText(/Booking pribadi milik admin sendiri/i),
    ).toBeNull();
    const ownLink = await screen.findByRole("link", {
      name: /Lihat 1 janji temu pribadimu di Konsultasi/i,
    });
    expect(ownLink.getAttribute("href")).toBe("/konsultasi");

    expect(screen.queryByRole("button", { name: /^Batalkan$/i })).toBeNull();

    fireEvent.change(screen.getByLabelText(/Waktu mulai/i), {
      target: { value: "2030-01-10T10:00" },
    });
    fireEvent.change(screen.getByLabelText(/Waktu selesai/i), {
      target: { value: "2030-01-10T10:05" },
    });
    fireEvent.click(screen.getByRole("button", { name: /Tambah slot/i }));
    expect(
      await screen.findByText(/Durasi slot harus antara 15 sampai 180 menit/i),
    ).toBeTruthy();

    fireEvent.change(screen.getByLabelText(/Waktu selesai/i), {
      target: { value: "2030-01-10T10:45" },
    });
    fireEvent.click(screen.getByRole("button", { name: /Tambah slot/i }));

    await waitFor(() => expect(requests).toHaveLength(1));
    expect(requests[0].url).toContain("/professional/slots");
    expect(requests[0].body?.professionalId).toBe(PROF_A.id);

    fireEvent.click(
      await screen.findByRole("button", { name: /Konfirmasi jadwal/i }),
    );
    await waitFor(() => expect(requests).toHaveLength(2));
    expect(requests[1].idempotencyKey).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: /Tandai selesai/i }));
    await waitFor(() => expect(requests).toHaveLength(3));
    expect(requests[2].idempotencyKey).toBeTruthy();
  });

  it("allows PROFESSIONAL participant to cancel, resets draft across cards, and scopes 403/404/409/503 API errors to the failing card", async () => {
    const card1 = makeAppointment({
      id: "44444444-4444-4444-8444-444444444444",
      userId: OTHER_USER_ID,
      status: "REQUESTED",
      note: "Klien pertama",
    });
    const card2 = makeAppointment({
      id: "55555555-5555-4555-8555-555555555555",
      userId: OTHER_USER_ID,
      status: "CONFIRMED",
      note: "Klien kedua",
    });

    let cancelStatus = 403;
    let confirmStatus = 503;
    let appointmentGetCount = 0;
    const cancelKeys: string[] = [];

    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = String(input);
        const method = init?.method ?? "GET";
        const headers = new Headers(init?.headers);
        const idempotencyKey = headers.get("Idempotency-Key");

        if (url.endsWith("/me") && method === "GET") {
          return jsonResponse({
            data: makeMeProfile(PROF_PROFILE_ID, ["PROFESSIONAL"]),
          });
        }
        if (url.endsWith("/appointments") && method === "GET") {
          appointmentGetCount += 1;
          return jsonResponse({ data: [card1, card2] });
        }
        if (url.includes(`/${card1.id}/confirm`) && method === "POST") {
          return jsonResponse(
            {
              error: {
                code: "SERVICE_UNAVAILABLE",
                message: "Unavailable",
                requestId: "req-503",
              },
            },
            confirmStatus,
          );
        }
        if (url.includes(`/${card1.id}/cancel`) && method === "POST") {
          if (idempotencyKey) cancelKeys.push(idempotencyKey);
          if (cancelStatus >= 400) {
            return jsonResponse(
              {
                error: {
                  code: "ERR",
                  message: "Denied",
                  requestId: `req-${cancelStatus}`,
                },
              },
              cancelStatus,
            );
          }
          return jsonResponse({ data: { ...card1, status: "CANCELLED" } });
        }
        throw new Error(`Unexpected request: ${method} ${url}`);
      }),
    );

    renderWithQueryClient(<ProfessionalWorkspace />);

    const articles = await screen.findAllByRole("article");
    expect(articles).toHaveLength(2);
    const article1 = articles[0];
    const article2 = articles[1];

    fireEvent.click(
      within(article1).getByRole("button", { name: /Konfirmasi jadwal/i }),
    );
    expect(
      await within(article1).findByText(
        /Layanan jadwal konsultasi sedang tidak tersedia/i,
      ),
    ).toBeTruthy();
    expect(within(article2).queryByRole("alert")).toBeNull();
    expect(screen.queryByText(/Janji temu dikonfirmasi/i)).toBeNull();

    fireEvent.click(within(article1).getByRole("button", { name: /^Batalkan$/i }));
    fireEvent.change(
      within(article1).getByLabelText(/Alasan pembatalan \(opsional\)/i),
      { target: { value: "Alasan kartu 1" } },
    );
    fireEvent.click(
      within(article1).getByRole("button", { name: /Konfirmasi pembatalan/i }),
    );
    expect(
      await within(article1).findByText(
        /Akunmu belum memiliki izin untuk tindakan konsultasi ini/i,
      ),
    ).toBeTruthy();
    expect(screen.queryByText(/Janji temu dibatalkan/i)).toBeNull();

    cancelStatus = 404;
    fireEvent.click(
      within(article1).getByRole("button", { name: /Konfirmasi pembatalan/i }),
    );
    expect(
      await within(article1).findByText(
        /Jadwal atau janji temu tidak ditemukan/i,
      ),
    ).toBeTruthy();

    const getsBefore409 = appointmentGetCount;
    cancelStatus = 409;
    fireEvent.click(
      within(article1).getByRole("button", { name: /Konfirmasi pembatalan/i }),
    );
    expect(
      await within(article1).findByText(
        /Slot atau status janji temu sudah berubah/i,
      ),
    ).toBeTruthy();
    await waitFor(() =>
      expect(appointmentGetCount).toBeGreaterThan(getsBefore409),
    );

    fireEvent.click(within(article2).getByRole("button", { name: /^Batalkan$/i }));
    const card2Textarea = within(article2).getByLabelText(
      /Alasan pembatalan \(opsional\)/i,
    ) as HTMLTextAreaElement;
    expect(card2Textarea.value).toBe("");
    expect(within(article2).queryByRole("alert")).toBeNull();

    fireEvent.click(within(article1).getByRole("button", { name: /^Batalkan$/i }));
    const card1Textarea = within(article1).getByLabelText(
      /Alasan pembatalan \(opsional\)/i,
    ) as HTMLTextAreaElement;
    expect(card1Textarea.value).toBe("");

    cancelStatus = 200;
    confirmStatus = 200;
    fireEvent.click(
      within(article1).getByRole("button", { name: /Konfirmasi pembatalan/i }),
    );
    expect(await screen.findByText(/Janji temu dibatalkan\./i)).toBeTruthy();
    expect(cancelKeys.length).toBeGreaterThanOrEqual(4);
  });
});
