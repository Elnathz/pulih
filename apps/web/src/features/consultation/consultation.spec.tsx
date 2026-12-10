import {
  cleanup,
  fireEvent,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { renderWithQueryClient } from "@/test/render";
import { KonsultasiWorkspace } from "./konsultasi-workspace";
import { ProfessionalWorkspace } from "./professional-workspace";

let mockSession: {
  status: "memuat" | "tamu" | "masuk";
  userId: string | null;
  profile: {
    id: string;
    displayName: string;
    roles: string[];
  } | null;
  error: null;
  refresh: () => Promise<void>;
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

const SANDBOX_NOTICE =
  "Mode Sandbox: jadwal profesional dan janji temu ini adalah data simulasi.";
const NON_CLINICAL_NOTICE =
  "Pulih bukan layanan medis dan tidak menyediakan diagnosis klinis.";

const PROF_A = {
  id: "11111111-1111-4111-8111-111111111111",
  displayName: "Sinta Rahma, M.Psi.",
  category: "PSYCHOLOGIST",
  bio: "Pendamping pemulihan perilaku dan kebiasaan digital.",
  credentialsSummary: "SIPP Sandbox #01",
  serviceScope: "Pendampingan kebiasaan digital non-klinis",
  specialties: ["Kebiasaan digital", "Pemulihan perilaku"],
  languages: ["id"],
  openSlotCount: 2,
  demoOnly: true,
  isSandbox: true,
  sandboxNotice: SANDBOX_NOTICE,
  nonClinicalNotice: NON_CLINICAL_NOTICE,
};

const SLOT_1 = {
  id: "22222222-2222-4222-8222-222222222222",
  professionalId: PROF_A.id,
  startsAt: "2026-12-20T03:00:00.000Z",
  endsAt: "2026-12-20T03:45:00.000Z",
  kind: "FREE_INTRO",
  feeIdr: "0",
  status: "OPEN",
  isSandbox: true,
};

const SLOT_2 = {
  id: "33333333-3333-4333-8333-333333333333",
  professionalId: PROF_A.id,
  startsAt: "2026-12-21T03:00:00.000Z",
  endsAt: "2026-12-21T03:45:00.000Z",
  kind: "FREE_INTRO",
  feeIdr: "0",
  status: "OPEN",
  isSandbox: true,
};

const APPOINTMENT_1 = {
  id: "44444444-4444-4444-8444-444444444444",
  status: "REQUESTED",
  note: "Ingin bahas pemicu malam hari",
  cancelReason: null,
  confirmedAt: null,
  completedAt: null,
  cancelledAt: null,
  createdAt: "2026-12-10T01:00:00.000Z",
  updatedAt: "2026-12-10T01:00:00.000Z",
  professional: {
    id: PROF_A.id,
    displayName: PROF_A.displayName,
    category: PROF_A.category,
  },
  slot: {
    id: SLOT_1.id,
    startsAt: SLOT_1.startsAt,
    endsAt: SLOT_1.endsAt,
    kind: SLOT_1.kind,
    feeIdr: SLOT_1.feeIdr,
    status: "HELD",
  },
  isSandbox: true,
  sandboxNotice: SANDBOX_NOTICE,
  nonClinicalNotice: NON_CLINICAL_NOTICE,
};

beforeEach(() => {
  mockSession = {
    status: "masuk",
    userId: "user-1",
    profile: {
      id: "user-1",
      displayName: "Pengguna Uji",
      roles: ["USER"],
    },
    error: null,
    refresh: vi.fn(async () => undefined),
  };
});

afterEach(() => {
  vi.unstubAllGlobals();
  cleanup();
});

describe("KonsultasiWorkspace", () => {
  it("renders official referral banner above sandbox directory and submits booking with Idempotency-Key", async () => {
    const requests: Array<{
      url: string;
      method: string;
      idempotencyKey: string | null;
      body?: Record<string, unknown>;
    }> = [];

    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = String(input);
        const method = init?.method ?? "GET";
        const headers = new Headers(init?.headers);
        const idempotencyKey = headers.get("Idempotency-Key");

        if (url.endsWith("/professionals") && method === "GET") {
          return jsonResponse({ data: [PROF_A] });
        }
        if (url.includes(`/professionals/${PROF_A.id}/slots`) && method === "GET") {
          return jsonResponse({ data: [SLOT_1, SLOT_2] });
        }
        if (url.endsWith("/appointments") && method === "GET") {
          return jsonResponse({ data: [] });
        }
        if (url.endsWith("/appointments") && method === "POST") {
          const parsed = JSON.parse(String(init?.body)) as Record<string, unknown>;
          requests.push({ url, method, idempotencyKey, body: parsed });
          return jsonResponse({ data: APPOINTMENT_1 }, 201);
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
      name: /Direktori Pendamping \(Mode Sandbox\)/i,
    });
    expect(
      Boolean(
        referralHeading.compareDocumentPosition(dirHeading) &
          Node.DOCUMENT_POSITION_FOLLOWING,
      ),
    ).toBe(true);

    expect(screen.getByText(SANDBOX_NOTICE)).toBeTruthy();
    expect(screen.getByText(NON_CLINICAL_NOTICE)).toBeTruthy();
    expect(screen.getAllByText("Mode Sandbox").length).toBeGreaterThanOrEqual(2);

    fireEvent.click(
      await screen.findByRole("button", { name: /Lihat & pilih slot/i }),
    );

    const slotButtons = await screen.findAllByRole("button", {
      name: /Sesi perkenalan \(simulasi\)/i,
    });
    fireEvent.click(slotButtons[0]);

    const noteInput = screen.getByLabelText(/Catatan singkat topik/i);
    fireEvent.change(noteInput, { target: { value: "<script>alert(1)</script>" } });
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
      slotId: SLOT_1.id,
      note: "Ingin bahas pemicu malam hari",
    });
  });

  it("shows /bantuan guidance on 409 slot conflict and handles reschedule + cancel with Idempotency-Key", async () => {
    const requests: Array<{
      url: string;
      method: string;
      idempotencyKey: string | null;
      body?: Record<string, unknown>;
    }> = [];

    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = String(input);
        const method = init?.method ?? "GET";
        const headers = new Headers(init?.headers);
        const idempotencyKey = headers.get("Idempotency-Key");

        if (url.endsWith("/professionals") && method === "GET") {
          return jsonResponse({ data: [PROF_A] });
        }
        if (url.includes(`/professionals/${PROF_A.id}/slots`) && method === "GET") {
          return jsonResponse({ data: [SLOT_1, SLOT_2] });
        }
        if (url.endsWith("/appointments") && method === "GET") {
          return jsonResponse({ data: [APPOINTMENT_1] });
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
        if (
          url.endsWith(`/appointments/${APPOINTMENT_1.id}/reschedule`) &&
          method === "POST"
        ) {
          const parsed = JSON.parse(String(init?.body)) as Record<string, unknown>;
          requests.push({ url, method, idempotencyKey, body: parsed });
          return jsonResponse({
            data: { ...APPOINTMENT_1, slot: { ...SLOT_2, status: "HELD" } },
          });
        }
        if (
          url.endsWith(`/appointments/${APPOINTMENT_1.id}/cancel`) &&
          method === "POST"
        ) {
          const parsed = JSON.parse(String(init?.body)) as Record<string, unknown>;
          requests.push({ url, method, idempotencyKey, body: parsed });
          return jsonResponse({
            data: { ...APPOINTMENT_1, status: "CANCELLED" },
          });
        }
        throw new Error(`Unexpected request: ${method} ${url}`);
      }),
    );

    renderWithQueryClient(<KonsultasiWorkspace />);

    fireEvent.click(
      await screen.findByRole("button", { name: /Lihat & pilih slot/i }),
    );
    const slotButtons = await screen.findAllByRole("button", {
      name: /Sesi perkenalan \(simulasi\)/i,
    });
    fireEvent.click(slotButtons[0]);
    fireEvent.click(screen.getByRole("button", { name: /Ajukan janji temu/i }));

    const alert = await screen.findByRole("alert");
    expect(alert.textContent).toMatch(/Slot atau status janji temu sudah berubah/i);
    const fallbackBantuan = screen.getByRole("link", {
      name: /Butuh bantuan segera\? Buka Bantuan Resmi/i,
    });
    expect(fallbackBantuan.getAttribute("href")).toBe("/bantuan");

    const appointmentsHeading = screen.getByRole("heading", {
      name: /Janji Temu Saya/i,
    });
    const appointmentSection = appointmentsHeading.closest("section")!;

    fireEvent.click(
      within(appointmentSection).getByRole("button", { name: /Jadwalkan ulang/i }),
    );
    const newSlotButtons = await within(appointmentSection).findAllByRole(
      "button",
      { name: /Sesi perkenalan \(simulasi\)/i },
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
      within(appointmentSection).getByRole("button", { name: /Batalkan janji/i }),
    );
    fireEvent.change(
      within(appointmentSection).getByLabelText(/Alasan pembatalan \(opsional\)/i),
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
});

describe("ProfessionalWorkspace", () => {
  it("blocks plain USER role and provides link to /konsultasi", () => {
    renderWithQueryClient(<ProfessionalWorkspace />);

    expect(
      screen.getByText(/Akses workspace profesional belum tersedia/i),
    ).toBeTruthy();
    const link = screen.getByRole("link", { name: /Buka Konsultasi/i });
    expect(link.getAttribute("href")).toBe("/konsultasi");
  });

  it("allows ADMIN to create future slot and manage incoming appointments with Idempotency-Key", async () => {
    mockSession = {
      ...mockSession,
      userId: "admin-1",
      profile: {
        id: "admin-1",
        displayName: "Admin Sandbox",
        roles: ["ADMIN"],
      },
    };

    const requests: Array<{
      url: string;
      method: string;
      idempotencyKey: string | null;
      body?: Record<string, unknown>;
    }> = [];

    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = String(input);
        const method = init?.method ?? "GET";
        const headers = new Headers(init?.headers);
        const idempotencyKey = headers.get("Idempotency-Key");

        if (url.endsWith("/professionals") && method === "GET") {
          return jsonResponse({ data: [PROF_A] });
        }
        if (url.endsWith("/appointments") && method === "GET") {
          return jsonResponse({
            data: [
              APPOINTMENT_1,
              {
                ...APPOINTMENT_1,
                id: "55555555-5555-4555-8555-555555555555",
                status: "CONFIRMED",
              },
            ],
          });
        }
        if (url.endsWith("/professional/slots") && method === "POST") {
          const parsed = JSON.parse(String(init?.body)) as Record<string, unknown>;
          requests.push({ url, method, idempotencyKey, body: parsed });
          return jsonResponse({ data: SLOT_1 }, 201);
        }
        if (url.includes("/confirm") && method === "POST") {
          requests.push({ url, method, idempotencyKey });
          return jsonResponse({
            data: { ...APPOINTMENT_1, status: "CONFIRMED" },
          });
        }
        if (url.includes("/complete") && method === "POST") {
          requests.push({ url, method, idempotencyKey });
          return jsonResponse({
            data: { ...APPOINTMENT_1, status: "COMPLETED" },
          });
        }
        if (url.includes("/cancel") && method === "POST") {
          requests.push({ url, method, idempotencyKey });
          return jsonResponse({
            data: { ...APPOINTMENT_1, status: "CANCELLED" },
          });
        }
        throw new Error(`Unexpected request: ${method} ${url}`);
      }),
    );

    renderWithQueryClient(<ProfessionalWorkspace />);

    await screen.findByLabelText(/Profil Sandbox/i);

    // Invalid duration (< 15 minutes) is rejected client-side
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

    // Valid future slot (45 minutes) submits to POST /professional/slots
    fireEvent.change(screen.getByLabelText(/Waktu selesai/i), {
      target: { value: "2030-01-10T10:45" },
    });
    fireEvent.click(screen.getByRole("button", { name: /Tambah slot/i }));

    await waitFor(() => expect(requests).toHaveLength(1));
    expect(requests[0].url).toContain("/professional/slots");
    expect(requests[0].body?.professionalId).toBe(PROF_A.id);

    // Confirm, complete, and cancel actions send Idempotency-Key
    fireEvent.click(
      await screen.findByRole("button", { name: /Konfirmasi jadwal/i }),
    );
    await waitFor(() => expect(requests).toHaveLength(2));
    expect(requests[1].idempotencyKey).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: /Tandai selesai/i }));
    await waitFor(() => expect(requests).toHaveLength(3));
    expect(requests[2].idempotencyKey).toBeTruthy();

    const cancelButtons = screen.getAllByRole("button", {
      name: /^Batalkan$/i,
    });
    fireEvent.click(cancelButtons[0]);
    fireEvent.click(
      screen.getByRole("button", { name: /Konfirmasi pembatalan/i }),
    );
    await waitFor(() => expect(requests).toHaveLength(4));
    expect(requests[3].idempotencyKey).toBeTruthy();
  });
});
