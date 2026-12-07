import { act, cleanup, renderHook, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const listeners: Array<(event: string, session: unknown) => void> = [];
const getUser = vi.fn();
const getSession = vi.fn();

const client = {
  auth: {
    getUser,
    getSession,
    onAuthStateChange: (cb: (event: string, session: unknown) => void) => {
      listeners.push(cb);
      return { data: { subscription: { unsubscribe: () => void 0 } } };
    },
  },
};

vi.mock("@/lib/supabase/client", () => ({
  getSupabaseBrowserClient: () => client,
}));

// The hook decides its initial state from the env, so a test must look like a
// configured environment or it would never subscribe.
vi.mock("@/lib/supabase/env", () => ({
  readSupabaseEnv: () => ({ url: "https://example.supabase.co", publishableKey: "sb_publishable_x" }),
}));

const { useSession } = await import("./use-session");

const USER = {
  id: "6a1b0c9e-1111-4a2b-8c3d-4e5f60718293",
  user_metadata: { username: "langit_biru" },
};
const TOKEN = "jwt.token.value";

function signedIn() {
  getUser.mockResolvedValue({ data: { user: USER } });
  getSession.mockResolvedValue({ data: { session: { access_token: TOKEN } } });
}

function signedOut() {
  getUser.mockResolvedValue({ data: { user: null } });
  getSession.mockResolvedValue({ data: { session: null } });
}

beforeEach(() => {
  listeners.length = 0;
  getUser.mockReset();
  getSession.mockReset();
});

afterEach(() => {
  cleanup();
});

describe("useSession", () => {
  it("reports keluar and stops loading when there is no session", async () => {
    signedOut();
    const { result } = renderHook(() => useSession());

    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.status).toBe("keluar");
    expect(result.current.userId).toBeNull();
    expect(result.current.accessToken).toBeNull();
    expect(result.current.username).toBeNull();
  });

  it("reports masuk with the user id and bearer token", async () => {
    signedIn();
    const { result } = renderHook(() => useSession());

    await waitFor(() => expect(result.current.status).toBe("masuk"));
    expect(result.current.userId).toBe(USER.id);
    expect(result.current.accessToken).toBe(TOKEN);
    expect(result.current.loading).toBe(false);
    // The pseudonym hint rides in user_metadata so /onboarding can prefill it.
    expect(result.current.username).toBe("langit_biru");
    // The hook never fetches the profile itself; callers own GET /me.
    expect(result.current.profile).toBeNull();
  });

  it("drops back to keluar when the session ends", async () => {
    signedIn();
    const { result } = renderHook(() => useSession());
    await waitFor(() => expect(result.current.status).toBe("masuk"));

    await act(async () => {
      for (const listener of listeners) listener("SIGNED_OUT", null);
    });

    expect(result.current.status).toBe("keluar");
    expect(result.current.accessToken).toBeNull();
    expect(result.current.username).toBeNull();
  });

  it("falls back to keluar instead of hanging on memuat when getUser fails", async () => {
    getUser.mockRejectedValue(new Error("network"));
    getSession.mockResolvedValue({ data: { session: null } });
    const { result } = renderHook(() => useSession());

    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.status).toBe("keluar");
  });

  it("falls back to keluar when the session read fails after a user is found", async () => {
    getUser.mockResolvedValue({ data: { user: USER } });
    getSession.mockRejectedValue(new Error("network"));
    const { result } = renderHook(() => useSession());

    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.status).toBe("keluar");
  });
});