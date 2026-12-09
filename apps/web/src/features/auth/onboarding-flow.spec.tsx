import { cleanup, fireEvent, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { pathnameDouble, routerDouble, searchParamsDouble } from "@/test/setup";
import { renderWithQueryClient } from "@/test/render";
import {
  makeAuthDouble,
  setSupabaseDouble,
  supabaseDouble,
} from "@/test/supabase-double";
import { OnboardingFlow } from "./onboarding-flow";
import { OnboardingGate } from "./onboarding-gate";

vi.mock("@/lib/supabase/client", () => ({
  getSupabaseBrowserClient: () => supabaseDouble.current,
}));

function jsonResponse(body: unknown, status: number): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

function apiError(status: number, code: string, message = "error"): Response {
  return jsonResponse(
    { error: { code, message, requestId: `req-${status}` } },
    status,
  );
}

const PROFILE = {
  id: "p1",
  username: "langit_biru",
  timezone: "Asia/Jakarta",
  locale: "id",
  status: "ACTIVE",
  adultConfirmed: true,
  roles: ["USER"],
};

const DOCS = [
  {
    purpose: "terms",
    version: "v1",
    documentUrl: "https://example.test/terms/v1",
  },
  {
    purpose: "privacy",
    version: "v1",
    documentUrl: "https://example.test/privacy/v1",
  },
];

describe("OnboardingFlow (D-025)", () => {
  beforeEach(() => {
    for (const fn of Object.values(routerDouble)) fn.mockClear();
    searchParamsDouble.value = new URLSearchParams();
    setSupabaseDouble(makeAuthDouble());
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    setSupabaseDouble(null);
  });

  it("handles 409 PROFILE_SETUP_REQUIRED -> POST /me/bootstrap -> GET /me/consent-versions -> POST /me/consents", async () => {
    setSupabaseDouble(
      makeAuthDouble({
        getUser: vi.fn().mockResolvedValue({
          data: {
            user: { id: "u1", user_metadata: { username: "langit_biru" } },
          },
        }),
      }),
    );
    let profileCreated = false;
    const activeConsents: unknown[] = [];
    const postConsentHeaders: string[] = [];

    const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      const method = init?.method ?? "GET";

      if (url.endsWith("/me") && method === "GET") {
        if (!profileCreated) {
          return apiError(409, "PROFILE_SETUP_REQUIRED", "Lengkapi profil.");
        }
        return jsonResponse({ data: PROFILE }, 200);
      }

      if (url.endsWith("/me/bootstrap") && method === "POST") {
        profileCreated = true;
        return jsonResponse({ data: PROFILE }, 200);
      }

      if (url.endsWith("/me/consent-versions") && method === "GET") {
        return jsonResponse({ data: DOCS }, 200);
      }

      if (url.endsWith("/me/consents") && method === "GET") {
        return jsonResponse({ data: activeConsents }, 200);
      }

      if (url.endsWith("/me/consents") && method === "POST") {
        postConsentHeaders.push(
          (init?.headers as Headers).get("Idempotency-Key") ?? "",
        );
        const body = JSON.parse(String(init?.body)) as {
          purpose: string;
          version: string;
          consentId: string;
        };
        const record = {
          id: body.consentId,
          purpose: body.purpose,
          version: body.version,
          grantedAt: "2026-11-30T16:00:00.000Z",
          revokedAt: null,
        };
        activeConsents.push(record);
        return jsonResponse({ data: record }, 200);
      }

      return apiError(404, "NOT_FOUND");
    });
    vi.stubGlobal("fetch", fetchMock);

    renderWithQueryClient(<OnboardingFlow />);

    // Auto-bootstrap already ran from the sign-up metadata, so step 1 is
    // skipped without any user interaction.
    const links = await screen.findAllByRole("link", { name: "Baca dokumen" });
    expect(links.map((el) => el.getAttribute("href"))).toEqual([
      "https://example.test/terms/v1",
      "https://example.test/privacy/v1",
    ]);

    fireEvent.click(screen.getByLabelText(/Ketentuan Layanan versi v1/));
    fireEvent.click(screen.getByLabelText(/Kebijakan Privasi versi v1/));
    fireEvent.click(
      screen.getByRole("button", { name: "Simpan persetujuan & lanjutkan" }),
    );

    await waitFor(() => {
      expect(routerDouble.replace).toHaveBeenCalledWith("/dashboard");
    });
    expect(postConsentHeaders).toHaveLength(2);
    expect(postConsentHeaders[0]).not.toBe(postConsentHeaders[1]);
  });

  it("auto-bootstraps from sign-up metadata and skips step 1", async () => {
    setSupabaseDouble(
      makeAuthDouble({
        getUser: vi.fn().mockResolvedValue({
          data: {
            user: { id: "u1", user_metadata: { username: "langit_biru" } },
          },
        }),
      }),
    );
    let profileCreated = false;
    const bootstrapBodies: unknown[] = [];

    const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      const method = init?.method ?? "GET";

      if (url.endsWith("/me") && method === "GET") {
        if (!profileCreated) {
          return apiError(409, "PROFILE_SETUP_REQUIRED", "Lengkapi profil.");
        }
        return jsonResponse({ data: PROFILE }, 200);
      }

      if (url.endsWith("/me/bootstrap") && method === "POST") {
        bootstrapBodies.push(JSON.parse(String(init?.body)));
        profileCreated = true;
        return jsonResponse({ data: PROFILE }, 200);
      }

      if (url.endsWith("/me/consent-versions") && method === "GET") {
        return jsonResponse({ data: DOCS }, 200);
      }

      if (url.endsWith("/me/consents") && method === "GET") {
        return jsonResponse({ data: [] }, 200);
      }

      return apiError(404, "NOT_FOUND");
    });
    vi.stubGlobal("fetch", fetchMock);

    renderWithQueryClient(<OnboardingFlow />);

    // Step 1 never renders: the metadata already answered it.
    const links = await screen.findAllByRole("link", { name: "Baca dokumen" });
    expect(links).toHaveLength(2);
    expect(screen.queryByLabelText("Username")).toBeNull();
    expect(bootstrapBodies).toEqual([
      {
        username: "langit_biru",
        timezone: expect.any(String),
        adultConsent: true,
      },
    ]);
  });

  it("falls back to step 1 with the server username error when auto-bootstrap conflicts", async () => {
    setSupabaseDouble(
      makeAuthDouble({
        getUser: vi.fn().mockResolvedValue({
          data: {
            user: { id: "u1", user_metadata: { username: "langit_biru" } },
          },
        }),
      }),
    );
    let bootstrapCalls = 0;
    let profileCreated = false;

    const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      const method = init?.method ?? "GET";

      if (url.endsWith("/me") && method === "GET") {
        if (!profileCreated) {
          return apiError(409, "PROFILE_SETUP_REQUIRED", "Lengkapi profil.");
        }
        return jsonResponse({ data: PROFILE }, 200);
      }

      if (url.endsWith("/me/bootstrap") && method === "POST") {
        bootstrapCalls += 1;
        if (bootstrapCalls === 1) {
          return jsonResponse(
            {
              error: {
                code: "USERNAME_TAKEN",
                message: "Username sudah dipakai.",
                requestId: "req-409",
                fields: [{ field: "username", message: "Username sudah dipakai." }],
              },
            },
            409,
          );
        }
        profileCreated = true;
        return jsonResponse({ data: PROFILE }, 200);
      }

      if (url.endsWith("/me/consent-versions") && method === "GET") {
        return jsonResponse({ data: DOCS }, 200);
      }

      if (url.endsWith("/me/consents") && method === "GET") {
        return jsonResponse({ data: [] }, 200);
      }

      return apiError(404, "NOT_FOUND");
    });
    vi.stubGlobal("fetch", fetchMock);

    renderWithQueryClient(<OnboardingFlow />);

    const nameInput = (await screen.findByLabelText(
      "Username",
    )) as HTMLInputElement;
    expect(nameInput.value).toBe("langit_biru");
    expect(await screen.findByText("Username sudah dipakai.")).toBeTruthy();
    // Exactly one automatic attempt, then the human takes over.
    expect(bootstrapCalls).toBe(1);

    fireEvent.change(nameInput, { target: { value: "langit_biru2" } });
    fireEvent.click(screen.getByLabelText(/Saya berusia 18 tahun/));
    fireEvent.click(
      screen.getByRole("button", { name: "Simpan profil dan lanjutkan" }),
    );

    const links = await screen.findAllByRole("link", { name: "Baca dokumen" });
    expect(links).toHaveLength(2);
  });

  it("keeps step 1 for accounts without a sign-up username (Google OAuth)", async () => {
    setSupabaseDouble(
      makeAuthDouble({
        getUser: vi.fn().mockResolvedValue({
          data: { user: { id: "u1", user_metadata: {} } },
        }),
      }),
    );
    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.endsWith("/me")) {
        return apiError(409, "PROFILE_SETUP_REQUIRED", "Lengkapi profil.");
      }
      return apiError(404, "NOT_FOUND");
    });
    vi.stubGlobal("fetch", fetchMock);

    renderWithQueryClient(<OnboardingFlow />);

    const nameInput = (await screen.findByLabelText(
      "Username",
    )) as HTMLInputElement;
    expect(nameInput.value).toBe("");
    const bootstrapCalls = fetchMock.mock.calls.filter((call) =>
      String(call[0]).endsWith("/me/bootstrap"),
    );
    expect(bootstrapCalls).toHaveLength(0);
  });

  it("does not retry auto-bootstrap in a loop after a failure", async () => {
    setSupabaseDouble(
      makeAuthDouble({
        getUser: vi.fn().mockResolvedValue({
          data: {
            user: { id: "u1", user_metadata: { username: "langit_biru" } },
          },
        }),
      }),
    );
    const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      const method = init?.method ?? "GET";
      if (url.endsWith("/me/bootstrap") && method === "POST") {
        return apiError(503, "SERVICE_UNAVAILABLE");
      }
      if (url.endsWith("/me") && method === "GET") {
        return apiError(409, "PROFILE_SETUP_REQUIRED", "Lengkapi profil.");
      }
      return apiError(404, "NOT_FOUND");
    });
    vi.stubGlobal("fetch", fetchMock);

    renderWithQueryClient(<OnboardingFlow />);

    await screen.findByLabelText("Username");
    await waitFor(() => {
      const bootstrapCalls = fetchMock.mock.calls.filter((call) =>
        String(call[0]).endsWith("/me/bootstrap"),
      );
      expect(bootstrapCalls).toHaveLength(1);
    });
  });

  it("blocks access and does not navigate to /dashboard when GET /me/consent-versions returns 503", async () => {
    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.endsWith("/me")) return jsonResponse({ data: PROFILE }, 200);
      if (url.endsWith("/me/consents")) return jsonResponse({ data: [] }, 200);
      if (url.endsWith("/me/consent-versions")) {
        return apiError(503, "SERVICE_UNAVAILABLE");
      }
      return apiError(404, "NOT_FOUND");
    });
    vi.stubGlobal("fetch", fetchMock);

    renderWithQueryClient(<OnboardingFlow />);

    expect(
      await screen.findByText("Pencatatan persetujuan belum siap"),
    ).toBeTruthy();
    expect(routerDouble.replace).not.toHaveBeenCalledWith("/dashboard");
  });

  it("stays on verification notice when GET /me returns 403 instead of showing bootstrap", async () => {
    const fetchMock = vi.fn(async () => apiError(403, "FORBIDDEN"));
    vi.stubGlobal("fetch", fetchMock);

    renderWithQueryClient(<OnboardingFlow />);

    expect(
      await screen.findByText("Akun belum boleh memakai fitur ini."),
    ).toBeTruthy();
    expect(screen.queryByLabelText("Username")).toBeNull();
    expect(
      screen.getByRole("link", { name: "Kirim ulang verifikasi" }).getAttribute("href"),
    ).toBe("/verifikasi-email");
  });

  it("maps backend username validation error onto the pseudonym input during bootstrap", async () => {
    const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      const method = init?.method ?? "GET";
      if (url.endsWith("/me") && method === "GET") {
        return apiError(409, "PROFILE_SETUP_REQUIRED", "Lengkapi profil.");
      }
      if (url.endsWith("/me/bootstrap") && method === "POST") {
        return jsonResponse(
          {
            error: {
              code: "VALIDATION_ERROR",
              message: "Validasi gagal",
              requestId: "req-400",
              fields: [{ field: "username", message: "Nama samaran sudah dipakai." }],
            },
          },
          400,
        );
      }
      return apiError(404, "NOT_FOUND");
    });
    vi.stubGlobal("fetch", fetchMock);

    renderWithQueryClient(<OnboardingFlow />);

    const nameInput = await screen.findByLabelText("Username");
    fireEvent.change(nameInput, { target: { value: "langit_biru" } });
    fireEvent.click(screen.getByLabelText(/Saya berusia 18 tahun/));
    fireEvent.click(
      screen.getByRole("button", { name: "Simpan profil dan lanjutkan" }),
    );

    expect(await screen.findByText("Nama samaran sudah dipakai.")).toBeTruthy();
  });

  it("prefills the pseudonym from sign-up metadata and hides the timezone dropdown", async () => {
    setSupabaseDouble(
      makeAuthDouble({
        getUser: vi.fn().mockResolvedValue({
          data: {
            user: { id: "u1", user_metadata: { username: "langit_biru" } },
          },
        }),
      }),
    );
    vi.stubGlobal(
      "fetch",
      vi.fn(async () =>
        apiError(409, "PROFILE_SETUP_REQUIRED", "Lengkapi profil."),
      ),
    );

    renderWithQueryClient(<OnboardingFlow />);

    const nameInput = (await screen.findByLabelText(
      "Username",
    )) as HTMLInputElement;
    expect(nameInput.value).toBe("langit_biru");
    // The zone is auto-detected, so no dropdown asks the user to choose again.
    expect(screen.queryByRole("combobox")).toBeNull();
    expect(screen.getByText(/Terdeteksi otomatis/)).toBeTruthy();
  });

  it("falls back to Asia/Jakarta when the browser reports a non-IANA zone", async () => {
    const original = Intl.DateTimeFormat.prototype.resolvedOptions;
    vi.spyOn(
      Intl.DateTimeFormat.prototype,
      "resolvedOptions",
    ).mockImplementation(function (this: Intl.DateTimeFormat) {
      return { ...original.call(this), timeZone: "GMT" };
    });
    vi.stubGlobal(
      "fetch",
      vi.fn(async () =>
        apiError(409, "PROFILE_SETUP_REQUIRED", "Lengkapi profil."),
      ),
    );

    renderWithQueryClient(<OnboardingFlow />);

    // "GMT" fails the schema regex, and the field is a hidden input, so the
    // user cannot fix it here. The fallback must not strand them on submit.
    expect(await screen.findByText(/Terdeteksi otomatis/)).toBeTruthy();
    expect(screen.getByText("Asia/Jakarta")).toBeTruthy();
  });
});

describe("OnboardingGate", () => {
  beforeEach(() => {
    for (const fn of Object.values(routerDouble)) fn.mockClear();
    pathnameDouble.value = "/";
    setSupabaseDouble(makeAuthDouble());
  });

  afterEach(() => {
    pathnameDouble.value = "/";
    cleanup();
    vi.unstubAllGlobals();
    setSupabaseDouble(null);
  });

  it("redirects to /onboarding when GET /me returns 409 PROFILE_SETUP_REQUIRED", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => apiError(409, "PROFILE_SETUP_REQUIRED")),
    );

    renderWithQueryClient(
      <OnboardingGate>
        <div>Konten Dashboard</div>
      </OnboardingGate>,
    );

    await waitFor(() => {
      expect(routerDouble.replace).toHaveBeenCalledWith("/onboarding");
    });
    expect(screen.queryByText("Konten Dashboard")).toBeNull();
  });

  it("redirects to /onboarding when consent documents return 503", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL) => {
        const url = String(input);
        if (url.endsWith("/me")) return jsonResponse({ data: PROFILE }, 200);
        if (url.endsWith("/me/consents")) return jsonResponse({ data: [] }, 200);
        return apiError(503, "SERVICE_UNAVAILABLE");
      }),
    );

    renderWithQueryClient(
      <OnboardingGate>
        <div>Konten Dashboard</div>
      </OnboardingGate>,
    );

    await waitFor(() => {
      expect(routerDouble.replace).toHaveBeenCalledWith("/onboarding");
    });
    expect(screen.queryByText("Konten Dashboard")).toBeNull();
  });

  it("renders workspace content once profile and required consents match current versions", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL) => {
        const url = String(input);
        if (url.endsWith("/me")) return jsonResponse({ data: PROFILE }, 200);
        if (url.endsWith("/me/consent-versions")) {
          return jsonResponse({ data: DOCS }, 200);
        }
        if (url.endsWith("/me/consents")) {
          return jsonResponse(
            {
              data: [
                {
                  id: "c1",
                  purpose: "terms",
                  version: "v1",
                  grantedAt: "2026-11-30T16:00:00.000Z",
                  revokedAt: null,
                },
                {
                  id: "c2",
                  purpose: "privacy",
                  version: "v1",
                  grantedAt: "2026-11-30T16:00:00.000Z",
                  revokedAt: null,
                },
              ],
            },
            200,
          );
        }
        return apiError(404, "NOT_FOUND");
      }),
    );

    renderWithQueryClient(
      <OnboardingGate>
        <div>Konten Dashboard</div>
      </OnboardingGate>,
    );

    expect(await screen.findByText("Konten Dashboard")).toBeTruthy();
    expect(routerDouble.replace).not.toHaveBeenCalled();
  });

  it("allows /pengaturan when profile exists even if consent documents return 503 (D-017, D-019)", async () => {
    pathnameDouble.value = "/pengaturan";
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL) => {
        const url = String(input);
        if (url.endsWith("/me")) return jsonResponse({ data: PROFILE }, 200);
        if (url.endsWith("/me/consents")) return jsonResponse({ data: [] }, 200);
        return apiError(503, "SERVICE_UNAVAILABLE");
      }),
    );

    renderWithQueryClient(
      <OnboardingGate>
        <div>Halaman Pengaturan</div>
      </OnboardingGate>,
    );

    expect(await screen.findByText("Halaman Pengaturan")).toBeTruthy();
    expect(routerDouble.replace).not.toHaveBeenCalled();
  });

  it("still redirects /pengaturan to /onboarding when GET /me returns 409 PROFILE_SETUP_REQUIRED", async () => {
    pathnameDouble.value = "/pengaturan";
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => apiError(409, "PROFILE_SETUP_REQUIRED")),
    );

    renderWithQueryClient(
      <OnboardingGate>
        <div>Halaman Pengaturan</div>
      </OnboardingGate>,
    );

    await waitFor(() => {
      expect(routerDouble.replace).toHaveBeenCalledWith(
        "/onboarding?lanjut=%2Fpengaturan",
      );
    });
    expect(screen.queryByText("Halaman Pengaturan")).toBeNull();
  });
});
