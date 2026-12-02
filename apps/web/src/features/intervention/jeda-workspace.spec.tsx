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
      screen.getByRole("heading", { level: 1, name: "Jeda Sejenak" }),
    ).toBeTruthy();

    // Pick trigger MONEY_STRESS -> loads template & support options.
    fireEvent.click(
      screen.getByRole("button", { name: /Tekanan uang atau utang/i }),
    );

    await waitFor(() => {
      expect(screen.getByText(/Terhubung ke panduan server/i)).toBeTruthy();
    });

    // Skip steps intentionally: support options & crisis referral still appear.
    fireEvent.click(
      screen.getByRole("button", {
        name: "Lewati langkah & langsung lihat bantuan",
      }),
    );

    expect(
      screen.getByText("Langkah dilewati — dukungan tetap terbuka"),
    ).toBeTruthy();
    expect(
      screen.getByText("Susun catatan keuangan manual saat kondisi sudah tenang"),
    ).toBeTruthy();
    expect(screen.getByText("Perlu login")).toBeTruthy();
    expect(screen.getByText("Mode tamu — sesi tidak disimpan")).toBeTruthy();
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

    fireEvent.click(
      screen.getByRole("button", { name: /Ajakan teman atau lingkungan/i }),
    );

    await waitFor(() => {
      expect(screen.getByText("Mode luring statis aktif")).toBeTruthy();
    });

    expect(screen.getByText(/Koneksi API tidak tersedia/i)).toBeTruthy();

    fireEvent.click(
      screen.getByRole("button", { name: /Lanjut ke dukungan/i }),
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

    fireEvent.click(
      screen.getByRole("button", { name: /Tekanan uang atau utang/i }),
    );
    fireEvent.click(
      screen.getByRole("button", { name: "Intensitas 9 dari 10 (dorongan berat)" }),
    );

    await waitFor(() => {
      expect(screen.getAllByText("Prioritas dukungan").length).toBeGreaterThan(0);
    });

    fireEvent.click(
      screen.getByRole("button", { name: /Lanjut ke dukungan/i }),
    );

    expect(
      screen.queryByLabelText(/Saya merasa cukup tenang untuk melihat peluang Karya/i),
    ).toBeNull();
    expect(
      screen.getByText("Utamakan jeda dan bantuan saat dorongan berat"),
    ).toBeTruthy();

    // Lowering afterLevel to 3 (< 8) calms distress state and re-enables optional Karya check.
    const afterFieldset = screen.getByRole("group", {
      name: /Intensitas dorongan setelah Jeda/i,
    });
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
        postBodies.push(JSON.parse(String(init?.body)));
        return jsonResponse({
          data: {
            id: "sess-1",
            templateId: API_MONEY_TEMPLATE.id,
            triggerCode: "MONEY_STRESS",
            beforeLevel: 4,
            afterLevel: 2,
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

    fireEvent.click(
      screen.getByRole("button", { name: /Tekanan uang atau utang/i }),
    );
    fireEvent.click(
      screen.getByRole("button", { name: "Intensitas 4 dari 10" }),
    );

    await waitFor(() => {
      expect(screen.getByLabelText(/Tunda keputusan keuangan 10 menit/i)).toBeTruthy();
    });
    fireEvent.click(screen.getByLabelText(/Tunda keputusan keuangan 10 menit/i));
    fireEvent.click(
      screen.getByRole("button", { name: /Lanjut ke dukungan/i }),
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
    fireEvent.click(
      screen.getByRole("button", { name: /Tekanan uang atau utang/i }),
    );
    fireEvent.click(
      screen.getByRole("button", { name: "Lewati langkah & langsung lihat bantuan" }),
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
    fireEvent.click(
      screen.getByRole("button", { name: /Tekanan uang atau utang/i }),
    );
    fireEvent.click(
      screen.getByRole("button", { name: "Lewati langkah & langsung lihat bantuan" }),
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
