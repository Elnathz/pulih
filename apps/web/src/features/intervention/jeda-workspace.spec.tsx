import { cleanup, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  makeAuthDouble,
  setSupabaseDouble,
  supabaseDouble,
} from "@/test/supabase-double";
import { renderWithQueryClient } from "@/test/render";
import type { InterventionTemplate } from "./constants";
import { JedaWorkspace } from "./jeda-workspace";

vi.mock("@/lib/supabase/client", () => ({
  getSupabaseBrowserClient: () => supabaseDouble.current,
}));

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

const API_MONEY_TEMPLATE: InterventionTemplate = {
  id: "6b0f1b60-2c4d-4d8e-9f11-000000000001",
  triggerCode: "MONEY_STRESS",
  version: 1,
  title: "Jeda saat tekanan uang atau utang",
  steps: [
    {
      stepId: "money-pause",
      title: "Tunda keputusan keuangan 10 menit",
      description: "Letakkan ponsel sejenak.",
      optional: true,
    },
  ],
  supportOptions: [
    {
      code: "SELF_FINANCE_PLAN",
      label: "Susun catatan keuangan manual saat kondisi sudah tenang",
      route: "/keuangan",
    },
    {
      code: "OFFICIAL_HELP",
      label: "Lihat daftar kanal bantuan resmi",
      route: "/bantuan",
    },
  ],
  highDistressThreshold: 8,
  highDistress: false,
  showKaryaOption: false,
  guidanceScope: "NON_CLINICAL_SELF_HELP",
  clinicalReviewed: false,
  reviewedAt: null,
  sourceUrl: "https://www.who.int/news-room/fact-sheets/detail/gambling",
  disclaimer:
    "Panduan Jeda bersifat bantu diri non-klinis dengan aturan tetap.",
  crisisReferral: {
    title: "Rujukan bantuan resmi selalu tersedia",
    guidance: "Hubungi kanal bantuan resmi.",
    helpRoute: "/bantuan",
    officialChannelLabel: "Layanan Sejiwa / Healing119 Kemenkes RI",
    officialChannelUrl: "https://healing119.id/",
    emphasized: false,
  },
};

function chooseTrigger(name: RegExp) {
  const skip = screen.queryByRole("button", { name: "Lewati ke pemicu" });
  if (skip) fireEvent.click(skip);
  fireEvent.click(screen.getByRole("button", { name }));
}

function openIntensity(stage: HTMLElement) {
  const summary = within(stage).getByText("Cek dorongan (opsional)");
  if (!summary.closest("details")?.open) fireEvent.click(summary);
  return summary;
}

beforeEach(() => {
  setSupabaseDouble(null);
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  cleanup();
});

describe("JedaWorkspace guest & offline resilience", () => {
  it("renders public header, 5 triggers, and saves nothing to API for guests", async () => {
    const postCalls: string[] = [];
    const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      if (init?.method && init.method !== "GET") {
        postCalls.push(`${init.method} ${url}`);
      }
      if (url.includes("/interventions/templates")) {
        return jsonResponse({ data: [API_MONEY_TEMPLATE] }, 200);
      }
      throw new Error(`Unexpected request: ${url}`);
    });
    vi.stubGlobal("fetch", fetchMock);

    renderWithQueryClient(<JedaWorkspace />);

    expect(
      screen.getByRole("heading", { level: 1, name: "Jeda dulu" }),
    ).toBeTruthy();

    // Pick trigger MONEY_STRESS -> loads template & support options.
    chooseTrigger(/Tekanan uang atau utang/i);

    expect(await screen.findByLabelText(/Tunda keputusan keuangan 10 menit/i)).toBeTruthy();

    // Skip steps intentionally: support options & crisis referral still appear.
    fireEvent.click(
      screen.getByRole("button", {
        name: "Lewati ke bantuan",
      }),
    );

    expect(
      screen.getByRole("heading", { name: "Dukungan dan refleksi" }),
    ).toBeTruthy();
    expect(
      screen.getByText("Susun catatan keuangan manual saat kondisi sudah tenang"),
    ).toBeTruthy();
    expect(screen.getByText("Perlu login")).toBeTruthy();
    expect(screen.getByText("Sesi tamu tidak disimpan")).toBeTruthy();
    expect(postCalls).toEqual([]);
  });

  it("activates static offline fallback seamlessly when template API fails", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => {
        throw new Error("Network down");
      }),
    );

    renderWithQueryClient(<JedaWorkspace />);

    chooseTrigger(/Ajakan teman atau lingkungan/i);

    expect(await screen.findByText("Panduan tetap tersedia saat koneksi terganggu.")).toBeTruthy();

    fireEvent.click(
      screen.getByRole("button", { name: "Lihat pilihan bantuan" }),
    );

    expect(
      screen.getByText("Baca pengalaman pemulihan di Ruang Cerita"),
    ).toBeTruthy();
    expect(screen.getByText("Perlu login")).toBeTruthy();
  });

  it("hides Karya readiness and emphasizes crisis referral on high distress (>= 8)", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL) => {
        const url = String(input);
        if (url.includes("/interventions/templates")) {
          return jsonResponse({
            data: [
              {
                ...API_MONEY_TEMPLATE,
                highDistress: true,
                crisisReferral: {
                  ...API_MONEY_TEMPLATE.crisisReferral,
                  title: "Dorongan atau tekanan terasa berat saat ini",
                  emphasized: true,
                },
              },
            ],
          });
        }
        return jsonResponse({ data: [] });
      }),
    );

    renderWithQueryClient(<JedaWorkspace />);

    chooseTrigger(/Tekanan uang atau utang/i);
    const guide = screen.getByRole("region", { name: "Coba langkah ini" });
    const intensity = openIntensity(guide);
    fireEvent.click(
      screen.getByRole("button", { name: "Intensitas 9 dari 10 (dorongan berat)" }),
    );

    await waitFor(() => {
      expect(screen.getAllByText("Prioritas dukungan").length).toBeGreaterThan(0);
    });
    expect(within(guide).getByRole("link", { name: "Cari bantuan sekarang" }).getAttribute("href"))
      .toBe("/bantuan");
    fireEvent.click(intensity);
    expect(intensity.closest("details")?.open).toBe(false);
    expect(within(guide).getAllByRole("link")[0]?.textContent)
      .toBe("Lihat kanal bantuan resmi");

    fireEvent.click(screen.getByRole("button", { name: "Kembali ke pilihan pemicu" }));
    const triggers = screen.getByRole("region", { name: "Apa yang memicu doronganmu?" });
    expect(within(triggers).getByRole("link", { name: "Lihat kanal bantuan resmi" }).getAttribute("href"))
      .toBe("/bantuan");
    chooseTrigger(/Tekanan uang atau utang/i);

    fireEvent.click(
      screen.getByRole("button", { name: "Lihat pilihan bantuan" }),
    );

    expect(
      screen.queryByLabelText(/Saya merasa cukup tenang untuk melihat peluang Karya/i),
    ).toBeNull();
    const support = screen.getByRole("region", { name: "Dukungan dan refleksi" });
    expect(within(support).getByText("Prioritas dukungan")).toBeTruthy();
    expect(within(support).getAllByRole("link")[0]?.textContent)
      .toBe("Buka Rujukan Resmi");

    // Lowering afterLevel to 3 (< 8) calms distress state and re-enables optional Karya check.
    openIntensity(support);
    const afterFieldset = screen.getByRole("group", {
      name: /Intensitas dorongan setelah Jeda/i,
    });
    fireEvent.click(
      within(afterFieldset).getByRole("button", { name: "Intensitas 9 dari 10 (dorongan berat)" }),
    );
    expect(within(support).getByRole("link", { name: "Cari bantuan sekarang" }).getAttribute("href"))
      .toBe("/bantuan");
    fireEvent.click(
      within(afterFieldset).getByRole("button", { name: "Intensitas 3 dari 10" }),
    );

    expect(
      screen.getByLabelText(/Saya merasa cukup tenang untuk melihat peluang Karya/i),
    ).toBeTruthy();
    expect(screen.queryAllByText("Prioritas dukungan")).toHaveLength(0);
  });
});

describe("JedaWorkspace signed-in opt-in save flow", () => {
  it("reads optional-consent-versions, grants intervention consent, and saves with Idempotency-Key", async () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://example.supabase.co");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "pk-test");
    setSupabaseDouble(makeAuthDouble());

    let interventionConsentGranted = false;
    let finishDelayedSave!: () => void;
    const delayedSave = new Promise<void>((resolve) => { finishDelayedSave = resolve; });
    const postHeaders: Array<{ url: string; key: string | null }> = [];
    const postBodies: unknown[] = [];

    const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      const method = init?.method ?? "GET";

      if (method === "GET" && url.includes("/interventions/templates")) {
        return jsonResponse({ data: [API_MONEY_TEMPLATE] });
      }
      if (method === "GET" && url.endsWith("/me")) {
        return jsonResponse({
          data: {
            id: "profile-1",
            username: "uji_pulih",
            timezone: "Asia/Jakarta",
            locale: "id-ID",
            status: "ACTIVE",
            adultConfirmed: true,
            roles: ["USER"],
          },
        });
      }
      if (method === "GET" && url.endsWith("/me/consents")) {
        const records = [
          {
            id: "c-terms",
            purpose: "terms",
            version: "2026-11-30-v1",
            grantedAt: "2026-12-01T00:00:00.000Z",
            revokedAt: null,
          },
          {
            id: "c-privacy",
            purpose: "privacy",
            version: "2026-11-30-v1",
            grantedAt: "2026-12-01T00:00:00.000Z",
            revokedAt: null,
          },
          ...(interventionConsentGranted
            ? [
                {
                  id: "c-jeda",
                  purpose: "intervention",
                  version: "2026-12-01-v1",
                  grantedAt: "2026-12-02T00:00:00.000Z",
                  revokedAt: null,
                },
              ]
            : []),
        ];
        return jsonResponse({ data: records });
      }
      if (method === "GET" && url.endsWith("/me/optional-consent-versions")) {
        return jsonResponse({
          data: [{ purpose: "intervention", version: "2026-12-01-v1" }],
        });
      }
      if (method === "GET" && url.includes("/interventions/sessions")) {
        return jsonResponse({ data: [] });
      }
      if (method === "POST" && url.endsWith("/me/consents")) {
        interventionConsentGranted = true;
        postHeaders.push({
          url,
          key: (init?.headers as Headers).get("Idempotency-Key"),
        });
        return jsonResponse({
          data: {
            id: "c-jeda",
            purpose: "intervention",
            version: "2026-12-01-v1",
            grantedAt: "2026-12-02T00:00:00.000Z",
            revokedAt: null,
          },
        });
      }
      if (method === "POST" && url.endsWith("/interventions/sessions")) {
        postHeaders.push({
          url,
          key: (init?.headers as Headers).get("Idempotency-Key"),
        });
        const payload = JSON.parse(String(init?.body));
        postBodies.push(payload);
        if (postBodies.length === 3) await delayedSave;
        return jsonResponse({
          data: {
            id: "sess-1",
            templateId: API_MONEY_TEMPLATE.id,
            triggerCode: "MONEY_STRESS",
            beforeLevel: payload.beforeLevel ?? null,
            afterLevel: payload.afterLevel ?? null,
            chosenActions: ["money-pause"],
            skippedSteps: false,
            readyForKarya: true,
            showKaryaOption: true,
            highDistress: false,
            completedAt: "2026-12-02T06:00:00.000Z",
            createdAt: "2026-12-02T06:00:00.000Z",
            crisisReferral: API_MONEY_TEMPLATE.crisisReferral,
          },
        });
      }
      throw new Error(`Unhandled mock request: ${method} ${url}`);
    });
    vi.stubGlobal("fetch", fetchMock);

    renderWithQueryClient(<JedaWorkspace />);

    chooseTrigger(/Tekanan uang atau utang/i);
    openIntensity(screen.getByRole("region", { name: "Coba langkah ini" }));
    fireEvent.click(
      screen.getByRole("button", { name: "Intensitas 4 dari 10" }),
    );

    await waitFor(() => {
      expect(screen.getByLabelText(/Tunda keputusan keuangan 10 menit/i)).toBeTruthy();
    });
    fireEvent.click(screen.getByLabelText(/Tunda keputusan keuangan 10 menit/i));
    fireEvent.click(
      screen.getByRole("button", { name: "Lihat pilihan bantuan" }),
    );

    const optInBtn = await screen.findByRole("button", {
      name: "Aktifkan izin simpan sesi Jeda",
    });
    fireEvent.click(optInBtn);

    const saveBtn = await screen.findByRole("button", {
      name: "Simpan sesi Jeda",
    });
    fireEvent.click(saveBtn);

    await waitFor(() => {
      expect(screen.getByText("Sesi Jeda tersimpan")).toBeTruthy();
    });

    expect(postHeaders).toHaveLength(2);
    expect(postHeaders[0]?.url.endsWith("/me/consents")).toBe(true);
    expect(postHeaders[0]?.key).toMatch(/^[0-9a-f-]{36}$/i);
    expect(postHeaders[1]?.url.endsWith("/interventions/sessions")).toBe(true);
    expect(postHeaders[1]?.key).toMatch(/^[0-9a-f-]{36}$/i);
    expect(postBodies[0]).toMatchObject({
      templateId: API_MONEY_TEMPLATE.id,
      triggerCode: "MONEY_STRESS",
      beforeLevel: 4,
      chosenActions: ["money-pause"],
      skippedSteps: false,
      completed: true,
    });

    fireEvent.click(screen.getByRole("button", { name: "Kembali ke panduan" }));
    fireEvent.click(screen.getByRole("button", { name: "Kembali ke pilihan pemicu" }));
    chooseTrigger(/Tekanan uang atau utang/i);
    fireEvent.click(screen.getByRole("button", { name: "Lihat pilihan bantuan" }));
    const savedButton = screen.getByRole<HTMLButtonElement>("button", { name: "Sesi tersimpan" });
    expect(savedButton.disabled).toBe(true);
    fireEvent.click(savedButton);
    expect(postHeaders).toHaveLength(2);

    fireEvent.click(screen.getByRole("button", { name: "Mulai sesi baru" }));
    chooseTrigger(/Tekanan uang atau utang/i);
    openIntensity(screen.getByRole("region", { name: "Coba langkah ini" }));
    const newIntensity = screen.getByRole("button", { name: "Intensitas 4 dari 10" });
    expect(newIntensity.getAttribute("aria-pressed")).toBe("false");
    fireEvent.click(newIntensity);
    fireEvent.click(screen.getByLabelText(/Tunda keputusan keuangan 10 menit/i));
    fireEvent.click(screen.getByRole("button", { name: "Lihat pilihan bantuan" }));
    fireEvent.click(await screen.findByRole("button", { name: "Simpan sesi Jeda" }));

    await screen.findByText("Sesi Jeda tersimpan");
    expect(postBodies[1]).toEqual(postBodies[0]);
    expect(postHeaders[2]?.key).toMatch(/^[0-9a-f-]{36}$/i);
    expect(postHeaders[2]?.key).not.toBe(postHeaders[1]?.key);

    const support = screen.getByRole("region", { name: "Dukungan dan refleksi" });
    openIntensity(support);
    fireEvent.click(within(support).getByRole("button", { name: "Intensitas 2 dari 10" }));
    fireEvent.click(within(support).getByRole("button", { name: "Simpan sesi Jeda" }));
    await waitFor(() => expect(postBodies).toHaveLength(3));
    fireEvent.click(within(support).getByRole("button", { name: "Intensitas 9 dari 10 (dorongan berat)" }));
    finishDelayedSave();

    await within(support).findByRole("button", { name: "Simpan sesi Jeda" });
    expect(within(support).getByRole("link", { name: "Cari bantuan sekarang" })).toBeTruthy();
    expect(within(support).queryByLabelText(/Saya merasa cukup tenang untuk melihat peluang Karya/i)).toBeNull();
  });

  it("keeps public Jeda usable without redirecting when private user check returns 401", async () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://example.supabase.co");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "pk-test");
    setSupabaseDouble(makeAuthDouble());

    const assignSpy = vi.fn();
    Object.defineProperty(window, "location", {
      writable: true,
      value: { ...window.location, assign: assignSpy },
    });

    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL) => {
        const url = String(input);
        if (url.includes("/interventions/templates")) {
          return jsonResponse({ data: [API_MONEY_TEMPLATE] });
        }
        return jsonResponse(
          { error: { code: "UNAUTHORIZED", message: "expired", requestId: "r1" } },
          401,
        );
      }),
    );

    renderWithQueryClient(<JedaWorkspace />);
    chooseTrigger(/Tekanan uang atau utang/i);
    fireEvent.click(
      screen.getByRole("button", { name: "Lewati ke bantuan" }),
    );

    await waitFor(() => {
      expect(screen.getByText("Sesi akun kedaluwarsa")).toBeTruthy();
    });
    expect(assignSpy).not.toHaveBeenCalled();
  });

  it("does not query GET /interventions/sessions when required terms/privacy consents are missing", async () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://example.supabase.co");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "pk-test");
    setSupabaseDouble(makeAuthDouble());

    const requestedUrls: string[] = [];
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL) => {
        const url = String(input);
        requestedUrls.push(url);
        if (url.endsWith("/me")) {
          return jsonResponse({
            data: {
              id: "profile-1",
              username: "uji_baru",
              timezone: "Asia/Jakarta",
              locale: "id-ID",
              status: "ACTIVE",
              adultConfirmed: true,
              roles: ["USER"],
            },
          });
        }
        if (url.endsWith("/me/consents")) {
          return jsonResponse({ data: [] });
        }
        if (url.endsWith("/me/optional-consent-versions")) {
          return jsonResponse({ data: [] });
        }
        if (url.includes("/interventions/templates")) {
          return jsonResponse({ data: [API_MONEY_TEMPLATE] });
        }
        throw new Error(`Unexpected GET/POST request: ${url}`);
      }),
    );

    renderWithQueryClient(<JedaWorkspace />);
    chooseTrigger(/Tekanan uang atau utang/i);
    fireEvent.click(
      screen.getByRole("button", { name: "Lewati ke bantuan" }),
    );

    await waitFor(() => {
      expect(screen.getByText("Persetujuan dasar belum aktif")).toBeTruthy();
    });
    expect(
      requestedUrls.some((url) => url.includes("/interventions/sessions")),
    ).toBe(false);
    expect(screen.queryByText("Riwayat Jeda terakhirmu")).toBeNull();
  });
});
