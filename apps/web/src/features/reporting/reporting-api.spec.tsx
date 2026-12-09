import * as React from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, cleanup, renderHook, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  makeAuthDouble,
  setSupabaseDouble,
  supabaseDouble,
} from "@/test/supabase-double";
import {
  shouldRetryReportingQuery,
  useCreateReport,
  useModerationReportQueue,
  useMyReports,
  useReportDetail,
  useSignEvidenceUpload,
  useTransitionReport,
} from "./reporting-api";
import { ApiClientError } from "@/lib/api/client";
import { queryKeys } from "@/lib/api/query-keys";

vi.mock("@/lib/supabase/client", () => ({
  getSupabaseBrowserClient: () => supabaseDouble.current,
}));

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

function wrapper({ children }: { children: React.ReactNode }) {
  const client = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  });
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}

const REPORT = {
  id: "11111111-1111-4111-8111-111111111111",
  reporterType: "GUEST",
  trackingEnabled: true,
  category: "SITE_URL",
  platform: "Website",
  targetDisplay: "situs[.]judol[.]test",
  description: null,
  observedAt: "2026-12-09T02:00:00.000Z",
  status: "SUBMITTED",
  revision: 1,
  forwardingChannel: null,
  officialReference: null,
  safeSummary: "Kategori: SITE_URL",
  officialChannel: {
    code: "ADUAN_KONTEN",
    name: "Aduan Konten",
    url: "https://aduankonten.id/",
    guidance: "Laporkan konten.",
  },
  nonRewardNotice: "Tidak ada imbalan per laporan.",
  evidences: [],
  statusHistories: [],
  createdAt: "2026-12-09T02:00:00.000Z",
  updatedAt: "2026-12-09T02:00:00.000Z",
  guestTrackingToken: "token-value-once",
};

const CREATE_INPUT = {
  category: "SITE_URL" as const,
  platform: "Website",
  target: "https://situs-judol.test",
  observedAt: "2026-12-09T02:00:00.000Z",
};

beforeEach(() => {
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://example.supabase.co");
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "sb_publishable_test");
  setSupabaseDouble(makeAuthDouble());
});

afterEach(() => {
  cleanup();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  setSupabaseDouble(null);
});

describe("shouldRetryReportingQuery", () => {
  it("never retries a validation or rate-limit rejection", () => {
    for (const status of [400, 401, 403, 404, 409, 422, 429, 503]) {
      const error = new ApiClientError({
        status,
        code: "X",
        message: "m",
        requestId: "r",
      });
      expect(shouldRetryReportingQuery(0, error)).toBe(false);
    }
  });

  it("retries once for an unexpected failure", () => {
    expect(shouldRetryReportingQuery(0, new Error("boom"))).toBe(true);
    expect(shouldRetryReportingQuery(1, new Error("boom"))).toBe(false);
  });
});

describe("useCreateReport", () => {
  it("keeps one Idempotency-Key across a retry of the same payload and mints a fresh one when the payload changes", async () => {
    const keys: string[] = [];
    let attempt = 0;
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
        if (!String(input).endsWith("/reports")) return jsonResponse({ data: {} });
        keys.push(new Headers(init?.headers).get("Idempotency-Key") ?? "");
        attempt += 1;
        // The first attempt dies on the network, so the user retries by hand.
        if (attempt === 1) throw new Error("ECONNRESET");
        return jsonResponse({ data: REPORT }, 201);
      }),
    );

    const { result } = renderHook(() => useCreateReport(), { wrapper });

    await act(async () => {
      await result.current.mutateAsync(CREATE_INPUT).catch(() => undefined);
    });
    await act(async () => {
      await result.current.mutateAsync(CREATE_INPUT);
    });

    // Same payload, so the retry replays the original key (TDD 6.1).
    expect(keys).toHaveLength(2);
    expect(keys[0]).not.toBe("");
    expect(keys[1]).toBe(keys[0]);

    // A changed payload is a different request, so it gets its own key.
    await act(async () => {
      await result.current.mutateAsync({
        ...CREATE_INPUT,
        target: "https://situs-judol-lain.test",
      });
    });
    expect(keys[2]).not.toBe(keys[0]);
  });

  it("does not send an Authorization header when there is no session", async () => {
    setSupabaseDouble(
      makeAuthDouble({
        getSession: vi.fn().mockResolvedValue({ data: { session: null } }),
      }),
    );
    let authorization: string | null = "unset";
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
        if (String(input).endsWith("/reports")) {
          authorization = new Headers(init?.headers).get("Authorization");
          return jsonResponse({ data: REPORT }, 201);
        }
        return jsonResponse({ data: {} });
      }),
    );

    const { result } = renderHook(() => useCreateReport(), { wrapper });
    await act(async () => {
      await result.current.mutateAsync(CREATE_INPUT);
    });

    expect(authorization).toBeNull();
  });

  it("invalidates user mine reports when a signed-in user submits", async () => {
    const client = new QueryClient({
      defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
    });
    const invalidateSpy = vi.spyOn(client, "invalidateQueries");
    vi.stubGlobal(
      "fetch",
      vi.fn(async () =>
        jsonResponse({ data: { ...REPORT, reporterType: "USER", guestTrackingToken: null } }, 201),
      ),
    );
    function Wrapper({ children }: { children: React.ReactNode }) {
      return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
    }

    const { result } = renderHook(() => useCreateReport(), { wrapper: Wrapper });
    await act(async () => {
      await result.current.mutateAsync(CREATE_INPUT);
    });

    await waitFor(() => {
      const calledWithMine = invalidateSpy.mock.calls.some(([arg]) => {
        const pred = (arg as {
          predicate?: (q: { queryKey: readonly unknown[] }) => boolean;
        })?.predicate;
        return typeof pred === "function"
          ? pred({ queryKey: queryKeys.myReports("u1") })
          : false;
      });
      expect(calledWithMine).toBe(true);
    });
  });
});

describe("useReportDetail & useTransitionReport", () => {
  it("always sends X-Report-Token without Authorization when guestToken is provided", async () => {
    let seenAuth: string | null = "unset";
    let seenToken: string | null = null;
    vi.stubGlobal(
      "fetch",
      vi.fn(async (_input: RequestInfo | URL, init?: RequestInit) => {
        const headers = new Headers(init?.headers);
        seenAuth = headers.get("Authorization");
        seenToken = headers.get("X-Report-Token");
        return jsonResponse({ data: REPORT });
      }),
    );

    const { result } = renderHook(
      () => useReportDetail(REPORT.id, { guestToken: "guest-tok-123" }),
      { wrapper },
    );

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(seenToken).toBe("guest-tok-123");
    expect(seenAuth).toBeNull();
  });

  it("invalidates the moderation queue after transitioning a report", async () => {
    const client = new QueryClient({
      defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
    });
    const invalidateSpy = vi.spyOn(client, "invalidateQueries");
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL) => {
        if (String(input).includes("/transition")) {
          return jsonResponse({ data: { ...REPORT, status: "UNDER_REVIEW", revision: 2 } });
        }
        return jsonResponse({ data: [REPORT] });
      }),
    );
    function Wrapper({ children }: { children: React.ReactNode }) {
      return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
    }

    const queueHook = renderHook(
      () => useModerationReportQueue("mod-1", "ALL"),
      { wrapper: Wrapper },
    );
    await waitFor(() => expect(queueHook.result.current.isSuccess).toBe(true));

    const { result } = renderHook(() => useTransitionReport("mod-1"), {
      wrapper: Wrapper,
    });
    await act(async () => {
      await result.current.mutateAsync({
        reportId: REPORT.id,
        input: {
          revision: 1,
          toStatus: "UNDER_REVIEW",
          reasonCode: "OTHER",
        },
      });
    });

    const invalidatedMod = invalidateSpy.mock.calls.some(([arg]) => {
      const key = (arg as { queryKey?: unknown[] })?.queryKey;
      return (
        Array.isArray(key) &&
        key[0] === "user" &&
        key[1] === "mod-1" &&
        key[2] === "moderation" &&
        key[3] === "gambling-reports"
      );
    });
    expect(invalidatedMod).toBe(true);
  });
});

describe("useMyReports", () => {
  it("follows meta.nextCursor and stops when the API stops returning one", async () => {
    const seenUrls: string[] = [];
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL) => {
        const url = String(input);
        seenUrls.push(url);
        if (url.includes("cursor=cursor-2")) {
          return jsonResponse({ data: [REPORT] });
        }
        return jsonResponse({
          data: [REPORT],
          meta: { nextCursor: "cursor-2" },
        });
      }),
    );

    const { result } = renderHook(() => useMyReports("u1"), { wrapper });

    await waitFor(() => {
      expect(result.current.isSuccess).toBe(true);
    });
    expect(seenUrls).toHaveLength(1);
    await waitFor(() => {
      expect(result.current.hasNextPage).toBe(true);
    });

    await act(async () => {
      await result.current.fetchNextPage();
    });

    await waitFor(() => {
      expect(result.current.data?.pages).toHaveLength(2);
    });
    expect(result.current.hasNextPage).toBe(false);
  });

  it("stays disabled without a session so no request fires", () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);

    const { result } = renderHook(() => useMyReports(null), { wrapper });

    expect(result.current.fetchStatus).toBe("idle");
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

describe("useSignEvidenceUpload", () => {
  it("rejects an oversized file before spending a request", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);

    const { result } = renderHook(() => useSignEvidenceUpload(), { wrapper });

    const tooBig = new File(
      [new Uint8Array(5_242_881)],
      "bukti.pdf",
      { type: "application/pdf" },
    );

    await act(async () => {
      await expect(result.current.mutateAsync(tooBig)).rejects.toThrow(
        /melebihi batas 5 MiB/,
      );
    });

    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("rejects a disallowed MIME type before spending a request", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);

    const { result } = renderHook(() => useSignEvidenceUpload(), { wrapper });
    const gif = new File([new Uint8Array(16)], "bukti.gif", { type: "image/gif" });

    await act(async () => {
      await expect(result.current.mutateAsync(gif)).rejects.toThrow(
        /Jenis berkas tidak didukung/,
      );
    });

    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("never calls the upload-sign endpoint for a guest", async () => {
    setSupabaseDouble(
      makeAuthDouble({
        getSession: vi.fn().mockResolvedValue({ data: { session: null } }),
      }),
    );
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);

    const { result } = renderHook(() => useSignEvidenceUpload(), { wrapper });
    const file = new File([new Uint8Array(16)], "bukti.pdf", {
      type: "application/pdf",
    });

    await act(async () => {
      await expect(result.current.mutateAsync(file)).rejects.toThrow(/Masuk/);
    });

    expect(fetchMock).not.toHaveBeenCalled();
  });
});
