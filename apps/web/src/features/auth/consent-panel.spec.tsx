import { cleanup, fireEvent, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { makeAuthDouble, setSupabaseDouble, supabaseDouble } from "@/test/supabase-double";
import { renderWithQueryClient } from "@/test/render";
import { ConsentPanel, toConsentRequest } from "./consent-panel";
import { CONSENT_VERSIONS } from "./schema";

vi.mock("@/lib/supabase/client", () => ({
  getSupabaseBrowserClient: () => supabaseDouble.current,
}));

afterEach(() => {
  cleanup();
});

beforeEach(() => {
  setSupabaseDouble(null);
});

const SCREENING = "Menyimpan hasil skrining";
const UUID = "3f1a7c2e-5b4d-4e8a-9c1f-2d6b0a7e5c31";

function switchFor(name: string) {
  return screen.getByRole("switch", { name });
}

describe("ConsentPanel", () => {
  it("starts with every consent revoked and the toggle track off", () => {
    renderWithQueryClient(<ConsentPanel />);
    const control = switchFor("Ketentuan Layanan");
    expect(control.getAttribute("aria-checked")).toBe("false");
    expect(control.querySelector('[data-state="off"]')).toBeTruthy();
  });

  it("disables a toggle whose approved version is undecided", () => {
    renderWithQueryClient(<ConsentPanel />);
    // No endpoint exposes the active version yet (D-017), so the default map
    // has nulls and the switch must not invite a request that would 503.
    expect(CONSENT_VERSIONS.terms).toBeNull();
    expect((switchFor("Ketentuan Layanan") as HTMLButtonElement).disabled).toBe(
      true,
    );
  });

  it("shows the label, the required badge, and the pending-version hint", () => {
    renderWithQueryClient(<ConsentPanel />);
    expect(screen.getByText("Ketentuan Layanan")).toBeTruthy();
    expect(screen.getAllByText("wajib").length).toBe(2);
    expect(screen.getAllByText("versi belum ditetapkan").length).toBe(6);
  });

  it("tells the user to sign in rather than offering a write that cannot work", () => {
    renderWithQueryClient(<ConsentPanel />);
    expect(screen.getByText(/Masuk dulu untuk mencatat/)).toBeTruthy();
  });
});

/**
 * Locks the payload contract: nothing can be built without a version and a
 * record id, because the backend rejects both (503 and 400 respectively).
 */
describe("toConsentRequest", () => {
  const PURPOSE = "screening" as const;
  const base = { granted: true, consentId: UUID, version: "v1", idempotencyKey: null };

  it("returns null while the approved version is undecided", () => {
    expect(toConsentRequest(PURPOSE, { ...base, version: null })).toBeNull();
  });

  it("returns null when there is no record id yet", () => {
    expect(toConsentRequest(PURPOSE, { ...base, consentId: null })).toBeNull();
  });

  it("builds the body plus the version and consent id the server requires", () => {
    expect(toConsentRequest(PURPOSE, base)).toEqual({
      purpose: "screening",
      version: "v1",
      granted: true,
      consentId: UUID,
    });
  });
});

/** The active record `GET /me/consents` returns once a grant has succeeded. */
const ACTIVE_RECORD = {
  id: UUID,
  purpose: "screening",
  version: "v1",
  grantedAt: "2026-11-01T00:00:00.000Z",
  revokedAt: null,
};

function jsonResponse(body: unknown, status: number): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

function apiError(status: number, code: string): Response {
  return jsonResponse({ error: { code, message: "gagal", requestId: "r1" } }, status);
}

/**
 * Revoke path with a session and a server-seeded record. The three D-021 rules
 * that a naive implementation gets wrong: replaying the key, dropping it after
 * success, and refetching on 409.
 */
describe("ConsentPanel revoke against the API", () => {
  let postKeys: string[];
  let postBodies: unknown[];
  let getCount: number;
  let postResponses: (() => Response)[];

  function stubFetch() {
    postKeys = [];
    postBodies = [];
    getCount = 0;
    postResponses = [];
    const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      const method = init?.method ?? "GET";
      if (method === "GET" && url.endsWith("/me/consent-versions")) {
        return apiError(503, "SERVICE_UNAVAILABLE");
      }
      if (method === "GET") {
        getCount += 1;
        return jsonResponse({ data: [ACTIVE_RECORD] }, 200);
      }
      postKeys.push((init?.headers as Headers).get("Idempotency-Key") ?? "");
      postBodies.push(JSON.parse(String(init?.body)));
      const next = postResponses.shift();
      return next ? next() : jsonResponse({ data: ACTIVE_RECORD }, 201);
    });
    vi.stubGlobal("fetch", fetchMock);
  }

  async function startRevoke() {
    await waitFor(() => {
      expect(switchFor(SCREENING).getAttribute("aria-checked")).toBe("true");
    });
    fireEvent.click(switchFor(SCREENING));
    fireEvent.click(await screen.findByRole("button", { name: "Cabut persetujuan" }));
  }

  beforeEach(() => {
    setSupabaseDouble(makeAuthDouble());
    stubFetch();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    setSupabaseDouble(null);
  });

  it("replays the same Idempotency-Key when the user retries a failed revoke", async () => {
    postResponses.push(() => apiError(503, "SERVICE_UNAVAILABLE"));
    postResponses.push(() => apiError(503, "SERVICE_UNAVAILABLE"));

    renderWithQueryClient(<ConsentPanel userId="u1" />);
    await startRevoke();

    await waitFor(() => {
      expect(screen.getByText("Pencatatan persetujuan belum siap")).toBeTruthy();
    });
    // A failed revoke must not leave the switch lying about server state.
    expect(switchFor(SCREENING).getAttribute("aria-checked")).toBe("true");

    fireEvent.click(switchFor(SCREENING));
    fireEvent.click(await screen.findByRole("button", { name: "Cabut persetujuan" }));

    await waitFor(() => {
      expect(postKeys.length).toBe(2);
    });
    expect(postKeys[0]).toBe(postKeys[1]);
    // Identical payload, or the server answers 409 for the reused key.
    expect(postBodies[0]).toEqual(postBodies[1]);
  });

  it("drops the key after success so the next action mints a new one", async () => {
    postResponses.push(() =>
      jsonResponse({ data: { ...ACTIVE_RECORD, revokedAt: "2026-11-30T00:00:00.000Z" } }, 201),
    );

    renderWithQueryClient(<ConsentPanel userId="u1" />);
    await startRevoke();

    await waitFor(() => {
      expect(switchFor(SCREENING).getAttribute("aria-checked")).toBe("false");
    });

    // Grant again: a fresh consentId and a fresh key (a revoked id is a 409).
    fireEvent.click(switchFor(SCREENING));

    await waitFor(() => {
      expect(postKeys.length).toBe(2);
    });
    expect(postKeys[1]).not.toBe(postKeys[0]);
    expect(postBodies[1]).not.toEqual(postBodies[0]);
  });

  it("refetches the list and clears the key when the action is stale (409)", async () => {
    postResponses.push(() => apiError(409, "IDEMPOTENCY_CONFLICT"));

    renderWithQueryClient(<ConsentPanel userId="u1" />);
    await startRevoke();

    await waitFor(() => {
      expect(screen.getByText("Persetujuan sudah berubah di tempat lain")).toBeTruthy();
    });
    // Initial load plus the invalidate-triggered refetch.
    await waitFor(() => {
      expect(getCount).toBeGreaterThanOrEqual(2);
    });

    // Key dropped: the retry must not replay a stale action.
    postResponses.push(() => apiError(503, "SERVICE_UNAVAILABLE"));
    fireEvent.click(switchFor(SCREENING));
    fireEvent.click(await screen.findByRole("button", { name: "Cabut persetujuan" }));
    await waitFor(() => {
      expect(postKeys.length).toBe(2);
    });
    expect(postKeys[1]).not.toBe(postKeys[0]);
  });

  it("reads active versions and document links for terms and privacy from GET /me/consent-versions", async () => {
    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.endsWith("/me/consent-versions")) {
        return jsonResponse(
          {
            data: [
              {
                purpose: "terms",
                version: "v2",
                documentUrl: "https://example.test/terms/v2",
              },
              {
                purpose: "privacy",
                version: "v3",
                documentUrl: "https://example.test/privacy/v3",
              },
            ],
          },
          200,
        );
      }
      return jsonResponse({ data: [] }, 200);
    });
    vi.stubGlobal("fetch", fetchMock);

    renderWithQueryClient(<ConsentPanel userId="u1" />);

    const link = await screen.findByRole("link", { name: "Baca dokumen (vv2)" });
    expect(link.getAttribute("href")).toBe("https://example.test/terms/v2");
    expect((switchFor("Ketentuan Layanan") as HTMLButtonElement).disabled).toBe(false);
    expect((switchFor("Kebijakan Privasi") as HTMLButtonElement).disabled).toBe(false);
  });
});
