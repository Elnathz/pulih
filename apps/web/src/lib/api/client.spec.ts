import { describe, expect, it, vi } from "vitest";
import { ApiClientError, apiRequest, getApiHealth } from "./client";

describe("apiRequest", () => {
  it("parses ApiSuccess from GET /health with public caching", async () => {
    const fetchMock = vi.fn(async () => {
      return new Response(JSON.stringify({ data: { status: "ok" } }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    });

    const result = await getApiHealth(fetchMock as unknown as typeof fetch);

    expect(result).toEqual({ data: { status: "ok" } });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(init.cache).toBe("default");
  });

  it("enforces no-store and forwards Authorization and Idempotency-Key on private mutations", async () => {
    const fetchMock = vi.fn(async () => {
      return new Response(JSON.stringify({ data: { accepted: true } }), {
        status: 201,
      });
    });

    await apiRequest<{ accepted: boolean }>("/karya/jobs/123/claim", {
      method: "POST",
      body: {},
      accessToken: "test-token",
      idempotencyKey: "idem-uuid-1",
      fetchImpl: fetchMock as unknown as typeof fetch,
    });

    const [, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(init.cache).toBe("no-store");
    const headers = init.headers as Headers;
    expect(headers.get("Authorization")).toBe("Bearer test-token");
    expect(headers.get("Idempotency-Key")).toBe("idem-uuid-1");
    expect(headers.get("Content-Type")).toBe("application/json");
  });

  it("throws ApiClientError with structured backend fields on error response", async () => {
    const fetchMock = vi.fn(async () => {
      return new Response(
        JSON.stringify({
          error: {
            code: "SLOT_UNAVAILABLE",
            message: "Kuota pekerjaan sudah penuh.",
            requestId: "req-409",
            fields: [{ field: "jobId", message: "Kuota habis" }],
          },
        }),
        { status: 409 },
      );
    });

    await expect(
      apiRequest("/karya/jobs/123/claim", {
        method: "POST",
        fetchImpl: fetchMock as unknown as typeof fetch,
      }),
    ).rejects.toMatchObject({
      name: "ApiClientError",
      status: 409,
      code: "SLOT_UNAVAILABLE",
      message: "Kuota pekerjaan sudah penuh.",
      requestId: "req-409",
      fields: [{ field: "jobId", message: "Kuota habis" }],
    });
  });

  it("skips 401 login redirect when redirectOnUnauthorized is false on public routes", async () => {
    const assignMock = vi.fn();
    vi.stubGlobal("window", {
      location: { pathname: "/jeda", search: "", assign: assignMock },
    });
    const fetchMock = vi.fn(async () => {
      return new Response(
        JSON.stringify({
          error: { code: "UNAUTHORIZED", message: "expired", requestId: "r-401" },
        }),
        { status: 401 },
      );
    });

    try {
      await expect(
        apiRequest("/me", {
          isPublic: false,
          redirectOnUnauthorized: false,
          accessToken: "expired-token",
          fetchImpl: fetchMock as unknown as typeof fetch,
        }),
      ).rejects.toMatchObject({ status: 401 });

      const [, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
      expect(init.cache).toBe("no-store");
      expect(assignMock).not.toHaveBeenCalled();
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it("throws NETWORK_UNAVAILABLE ApiClientError when fetch rejects", async () => {
    const fetchMock = vi.fn(async () => {
      throw new Error("ECONNREFUSED");
    });

    try {
      await getApiHealth(fetchMock as unknown as typeof fetch);
      expect.unreachable("Expected ApiClientError");
    } catch (error) {
      expect(error).toBeInstanceOf(ApiClientError);
      const clientError = error as ApiClientError;
      expect(clientError.status).toBe(503);
      expect(clientError.code).toBe("NETWORK_UNAVAILABLE");
    }
  });

  it("forwards extra request headers, e.g. the guest report token", async () => {
    const fetchMock = vi.fn(async () => {
      return new Response(JSON.stringify({ data: { id: "r1" } }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    });

    await apiRequest("/reports/r1", {
      headers: { "X-Report-Token": "guest-token-value" },
      fetchImpl: fetchMock as unknown as typeof fetch,
    });

    const [, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect((init.headers as Headers).get("X-Report-Token")).toBe(
      "guest-token-value",
    );
  });

  it("surfaces Retry-After seconds on a 429 so the UI can say how long to wait", async () => {
    const fetchMock = vi.fn(async () => {
      return new Response(
        JSON.stringify({
          error: {
            code: "RATE_LIMITED",
            message: "Terlalu banyak percobaan.",
            requestId: "req-429",
          },
        }),
        {
          status: 429,
          headers: { "Content-Type": "application/json", "Retry-After": "42" },
        },
      );
    });

    const error = await apiRequest("/reports/r1", {
      fetchImpl: fetchMock as unknown as typeof fetch,
    }).catch((caught: unknown) => caught);

    expect(error).toBeInstanceOf(ApiClientError);
    expect((error as ApiClientError).retryAfterSeconds).toBe(42);
  });
});
