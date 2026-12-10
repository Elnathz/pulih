import { describe, expect, it } from "vitest";
import { communityErrorMessage } from "@/features/community/community-api";
import { partnerErrorMessage } from "@/features/karya/partner/partner-api";
import { notificationsErrorMessage } from "@/features/notifications/notifications-api";
import { ApiClientError } from "./client";
import {
  getDisplayRequestId,
  mapApiErrorToUiCopy,
  safeErrorMessage,
} from "./error-copy";

const ERROR_STATE_FIXTURES = {
  server5xxWithRequestId: {
    status: 503,
    code: "INTERNAL_ERROR",
    message: "raw backend message should never render",
    requestId: "req-7f9a2c41",
  },
  resourceNotFound404: {
    status: 404,
    code: "NOT_FOUND",
    message: "Notification not found",
    requestId: "req-8a2b4d10",
  },
  rateLimit429: {
    status: 429,
    code: "TOO_MANY_REQUESTS",
    message: "Rate limit exceeded",
    requestId: "req-3c1e9b04",
    retryAfterSeconds: 30,
  },
  networkOffline: {
    status: 503,
    code: "NETWORK_UNAVAILABLE",
    message: "Failed to fetch",
    requestId: "client-network-error",
  },
  unexpected3xxOrHtmlBody: {
    status: 302,
    code: "INVALID_RESPONSE",
    message: "Unexpected token < in JSON at position 0",
    requestId: "client-parse-error",
  },
} as const;

describe("getDisplayRequestId", () => {
  it("filters empty and client sentinel request IDs while keeping server IDs", () => {
    expect(getDisplayRequestId(undefined)).toBeUndefined();
    expect(getDisplayRequestId(null)).toBeUndefined();
    expect(getDisplayRequestId("")).toBeUndefined();
    expect(getDisplayRequestId("   ")).toBeUndefined();
    expect(getDisplayRequestId("unknown")).toBeUndefined();
    expect(getDisplayRequestId("client-network-error")).toBeUndefined();
    expect(getDisplayRequestId("client-parse-error")).toBeUndefined();
    expect(getDisplayRequestId("  req-7f9a2c41  ")).toBe("req-7f9a2c41");
  });
});

describe("mapApiErrorToUiCopy", () => {
  it("maps 5xx errors without leaking raw message or HTTP code and keeps server requestId", () => {
    const err = new ApiClientError(ERROR_STATE_FIXTURES.server5xxWithRequestId);
    const copy = mapApiErrorToUiCopy(err);

    expect(copy.variant).toBe("destructive");
    expect(copy.title).toBe("Bagian ini belum bisa dimuat");
    expect(copy.canRetry).toBe(true);
    expect(copy.requestId).toBe("req-7f9a2c41");
    expect(copy.description).not.toContain("raw backend message");
    expect(copy.title + copy.description).not.toMatch(/\b(500|502|503|504)\b/);
  });

  it("maps 404 notification vs general resource to neutral non-retryable copy", () => {
    const err = new ApiClientError(ERROR_STATE_FIXTURES.resourceNotFound404);
    const notif = mapApiErrorToUiCopy(err, { resourceKind: "notification" });
    expect(notif.variant).toBe("neutral");
    expect(notif.title).toBe("Pemberitahuan ini tidak tersedia");
    expect(notif.canRetry).toBe(false);
    expect(notif.requestId).toBeUndefined();

    const general = mapApiErrorToUiCopy(err);
    expect(general.variant).toBe("neutral");
    expect(general.title).toBe("Catatan ini tidak tersedia");
    expect(general.canRetry).toBe(false);
    expect(general.description).not.toContain("Notification not found");
  });

  it("maps 429 rate limits to warm copy with static retryAfterSeconds and no raw 429", () => {
    const err = new ApiClientError(ERROR_STATE_FIXTURES.rateLimit429);
    const copy = mapApiErrorToUiCopy(err);

    expect(copy.variant).toBe("warm");
    expect(copy.title).toBe("Beri jeda sebentar sebelum mencoba lagi");
    expect(copy.description).toContain("30 detik");
    expect(copy.canRetry).toBe(true);
    expect(copy.title + copy.description).not.toMatch(/\b429\b/);
  });

  it("maps NETWORK_UNAVAILABLE to warm calm breathing guidance and hides sentinel requestId", () => {
    const err = new ApiClientError(ERROR_STATE_FIXTURES.networkOffline);
    const copy = mapApiErrorToUiCopy(err);

    expect(copy.variant).toBe("warm");
    expect(copy.title).toBe("Tidak dapat terhubung saat ini");
    expect(copy.description).toContain("4 detik");
    expect(copy.description).not.toContain("Luring");
    expect(copy.description).not.toContain("Failed to fetch");
    expect(copy.requestId).toBeUndefined();
    expect(copy.showJedaShortcut).toBe(true);
  });

  it("maps 3xx and INVALID_RESPONSE cleanly and hides client-parse-error sentinel", () => {
    const htmlErr = new ApiClientError(
      ERROR_STATE_FIXTURES.unexpected3xxOrHtmlBody,
    );
    const copyHtml = mapApiErrorToUiCopy(htmlErr);
    expect(copyHtml.title).toBe("Data halaman tidak dapat dibaca");
    expect(copyHtml.canRetry).toBe(true);
    expect(copyHtml.requestId).toBeUndefined();
    expect(copyHtml.showHomeLink).toBe(true);
    expect(copyHtml.description).not.toContain("Unexpected token");

    const redirectErr = new ApiClientError({
      status: 307,
      code: "HTTP_ERROR",
      message: "Redirect",
      requestId: "req-edge-307",
    });
    const copy3xx = mapApiErrorToUiCopy(redirectErr);
    expect(copy3xx.title).toBe("Data halaman tidak dapat dibaca");
    expect(copy3xx.requestId).toBe("req-edge-307");
    expect(copy3xx.description).not.toMatch(/\b307\b|\b3xx\b/);
  });

  it("maps 401 session expiry and raw JS Error without exposing raw message", () => {
    const authErr = new ApiClientError({
      status: 401,
      code: "UNAUTHORIZED",
      message: "JWT expired",
      requestId: "req-401",
    });
    const authCopy = mapApiErrorToUiCopy(authErr);
    expect(authCopy.title).toBe("Sesi masuk sudah berakhir");
    expect(authCopy.isAuthExpired).toBe(true);
    expect(authCopy.canRetry).toBe(false);

    const unknownText = safeErrorMessage(new TypeError("Failed to fetch"));
    expect(unknownText).not.toContain("Failed to fetch");
    expect(unknownText).not.toContain("TypeError");
  });

  it("ensures partnerErrorMessage never leaks raw error.message on 500, 3xx, or JS Error", () => {
    const err500 = new ApiClientError({
      status: 500,
      code: "INTERNAL_ERROR",
      message: "raw partner stack",
      requestId: "req-p500",
    });
    const msg500 = partnerErrorMessage(err500);
    expect(msg500).not.toContain("raw partner stack");
    expect(msg500).not.toMatch(/\b500\b/);

    const errJs = partnerErrorMessage(new TypeError("Failed to fetch"));
    expect(errJs).not.toContain("Failed to fetch");
    expect(errJs).not.toContain("TypeError");
  });

  it("prioritizes NETWORK_UNAVAILABLE breathing guidance over generic 503 copy in domain mappers", () => {
    const netErr = new ApiClientError(ERROR_STATE_FIXTURES.networkOffline);
    expect(partnerErrorMessage(netErr)).toContain("4 detik");
    expect(communityErrorMessage(netErr)).toContain("4 detik");
    expect(notificationsErrorMessage(netErr)).toContain("4 detik");
  });
});
