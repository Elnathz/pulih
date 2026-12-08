import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  handleAuthCallback,
  handleAuthCallbackPost,
  type CallbackClientFactory,
} from "./route";

function formRequest(
  url: string,
  fields: Record<string, string>,
  headers: Record<string, string> = {},
): NextRequest {
  const body = new URLSearchParams(fields);
  return new NextRequest(url, {
    method: "POST",
    headers: {
      "content-type": "application/x-www-form-urlencoded",
      ...headers,
    },
    body: body.toString(),
  });
}

describe("GET /auth/callback", () => {
  beforeEach(() => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://pulih.supabase.co");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "sb_publishable_test");
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("redirects safely to /login when Supabase env is missing", async () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "");
    const req = new NextRequest("http://localhost:3000/auth/callback?code=abc");
    const res = await handleAuthCallback(req);
    expect(res.status).toBe(307);
    expect(res.headers.get("location")).toBe("http://localhost:3000/login");
  });

  it("exchanges a PKCE code, persists session cookies, and follows safe next", async () => {
    const exchangeCodeForSession = vi.fn().mockResolvedValue({ error: null });
    const verifyOtp = vi.fn();
    const factory: CallbackClientFactory = (_url, _key, cookies) => ({
      auth: {
        exchangeCodeForSession: async (code) => {
          cookies.setAll([{ name: "sb-session", value: "cookie-val", options: { path: "/" } }]);
          return exchangeCodeForSession(code);
        },
        verifyOtp,
      },
    });

    const req = new NextRequest(
      "http://localhost:3000/auth/callback?code=pkce-123&next=/atur-ulang-password",
    );
    const res = await handleAuthCallback(req, factory);

    expect(exchangeCodeForSession).toHaveBeenCalledWith("pkce-123");
    expect(verifyOtp).not.toHaveBeenCalled();
    expect(res.headers.get("location")).toBe(
      "http://localhost:3000/atur-ulang-password",
    );
    expect(res.cookies.get("sb-session")?.value).toBe("cookie-val");
  });

  it("blocks open-redirect targets in next and falls back to /dashboard", async () => {
    const factory: CallbackClientFactory = () => ({
      auth: {
        exchangeCodeForSession: vi.fn().mockResolvedValue({ error: null }),
        verifyOtp: vi.fn(),
      },
    });

    const req = new NextRequest(
      "http://localhost:3000/auth/callback?code=pkce-123&next=//evil.example",
    );
    const res = await handleAuthCallback(req, factory);
    expect(res.headers.get("location")).toBe("http://localhost:3000/dashboard");
  });

  it("forwards token_hash to /konfirmasi without consuming it (issue #44)", async () => {
    const verifyOtp = vi.fn();
    const factory: CallbackClientFactory = () => ({
      auth: {
        exchangeCodeForSession: vi.fn(),
        verifyOtp,
      },
    });

    const req = new NextRequest(
      "http://localhost:3000/auth/callback?token_hash=hash-1&type=email",
    );
    const res = await handleAuthCallback(req, factory);

    expect(verifyOtp).not.toHaveBeenCalled();
    const location = new URL(res.headers.get("location") ?? "");
    expect(location.pathname).toBe("/konfirmasi");
    expect(location.searchParams.get("token_hash")).toBe("hash-1");
    expect(location.searchParams.get("type")).toBe("email");
    expect(location.searchParams.get("next")).toBe("/onboarding");
    expect(res.headers.get("cache-control")).toBe("no-store");
  });

  it("keeps the recovery destination when forwarding a recovery token", async () => {
    const factory: CallbackClientFactory = () => ({
      auth: {
        exchangeCodeForSession: vi.fn(),
        verifyOtp: vi.fn(),
      },
    });

    const req = new NextRequest(
      "http://localhost:3000/auth/callback?token_hash=hash-r&type=recovery",
    );
    const res = await handleAuthCallback(req, factory);
    const location = new URL(res.headers.get("location") ?? "");
    expect(location.pathname).toBe("/konfirmasi");
    expect(location.searchParams.get("next")).toBe("/atur-ulang-password");
  });

  it("sends links with no code or token to ?tautan=tidak-lengkap", async () => {
    const factory: CallbackClientFactory = () => ({
      auth: {
        exchangeCodeForSession: vi.fn(),
        verifyOtp: vi.fn(),
      },
    });

    const req = new NextRequest("http://localhost:3000/auth/callback");
    const res = await handleAuthCallback(req, factory);
    expect(res.headers.get("location")).toBe(
      "http://localhost:3000/verifikasi-email?tautan=tidak-lengkap",
    );
  });

  it("redirects expired verification links to /verifikasi-email without setting cookies", async () => {
    const factory: CallbackClientFactory = (_url, _key, cookies) => ({
      auth: {
        exchangeCodeForSession: async () => {
          cookies.setAll([{ name: "stale", value: "x" }]);
          return { error: new Error("otp_expired") };
        },
        verifyOtp: vi.fn(),
      },
    });

    const req = new NextRequest("http://localhost:3000/auth/callback?code=bad");
    const res = await handleAuthCallback(req, factory);
    expect(res.headers.get("location")).toBe(
      "http://localhost:3000/verifikasi-email?tautan=kedaluwarsa",
    );
    expect(res.cookies.get("stale")).toBeUndefined();
  });

  it("redirects expired recovery links to /atur-ulang-password?tautan=kedaluwarsa", async () => {
    const factory: CallbackClientFactory = () => ({
      auth: {
        exchangeCodeForSession: vi.fn().mockResolvedValue({ error: new Error("expired") }),
        verifyOtp: vi.fn(),
      },
    });

    const req = new NextRequest(
      "http://localhost:3000/auth/callback?error=access_denied&next=/atur-ulang-password",
    );
    const res = await handleAuthCallback(req, factory);
    expect(res.headers.get("location")).toBe(
      "http://localhost:3000/atur-ulang-password?tautan=kedaluwarsa",
    );
  });

  it("sends a cancelled Google hop to /login?masuk=batal, not the email page", async () => {
    const factory: CallbackClientFactory = () => ({
      auth: { exchangeCodeForSession: vi.fn(), verifyOtp: vi.fn() },
    });

    const req = new NextRequest(
      "http://localhost:3000/auth/callback?alur=oauth&error=access_denied",
    );
    const res = await handleAuthCallback(req, factory);
    expect(res.headers.get("location")).toBe(
      "http://localhost:3000/login?masuk=batal",
    );
  });

  it("keeps a safe continuation target when Google is cancelled", async () => {
    const factory: CallbackClientFactory = () => ({
      auth: { exchangeCodeForSession: vi.fn(), verifyOtp: vi.fn() },
    });

    const req = new NextRequest(
      "http://localhost:3000/auth/callback?alur=oauth&error=access_denied&next=%2Fpengaturan",
    );
    const res = await handleAuthCallback(req, factory);
    const location = new URL(res.headers.get("location") ?? "");
    expect(location.pathname).toBe("/login");
    expect(location.searchParams.get("masuk")).toBe("batal");
    expect(location.searchParams.get("lanjut")).toBe("/pengaturan");
  });

  it("drops an unsafe continuation target from the cancelled redirect", async () => {
    const factory: CallbackClientFactory = () => ({
      auth: { exchangeCodeForSession: vi.fn(), verifyOtp: vi.fn() },
    });

    const req = new NextRequest(
      "http://localhost:3000/auth/callback?alur=oauth&error=access_denied&next=//evil.example",
    );
    const res = await handleAuthCallback(req, factory);
    const location = new URL(res.headers.get("location") ?? "");
    expect(location.searchParams.get("masuk")).toBe("batal");
    expect(location.searchParams.get("lanjut")).toBeNull();
  });

  it("sends a failed Google exchange to /login?masuk=gagal", async () => {
    const factory: CallbackClientFactory = () => ({
      auth: {
        exchangeCodeForSession: vi
          .fn()
          .mockResolvedValue({ error: new Error("bad code") }),
        verifyOtp: vi.fn(),
      },
    });

    const req = new NextRequest(
      "http://localhost:3000/auth/callback?alur=oauth&code=bad",
    );
    const res = await handleAuthCallback(req, factory);
    expect(res.headers.get("location")).toBe(
      "http://localhost:3000/login?masuk=gagal",
    );
  });

  it("treats a Google callback with no code as a failure", async () => {
    const factory: CallbackClientFactory = () => ({
      auth: { exchangeCodeForSession: vi.fn(), verifyOtp: vi.fn() },
    });

    const req = new NextRequest("http://localhost:3000/auth/callback?alur=oauth");
    const res = await handleAuthCallback(req, factory);
    expect(res.headers.get("location")).toBe(
      "http://localhost:3000/login?masuk=gagal",
    );
  });

  it("uses forwarded public origin instead of 0.0.0.0:3000 behind Caddy proxy on success and error", async () => {
    const factory: CallbackClientFactory = () => ({
      auth: {
        exchangeCodeForSession: vi.fn().mockResolvedValue({ error: null }),
        verifyOtp: vi.fn(),
      },
    });

    const successReq = new NextRequest(
      "https://0.0.0.0:3000/auth/callback?code=pkce-staging",
      {
        headers: {
          "x-forwarded-host": "dev.mulaipulih.my.id",
          "x-forwarded-proto": "https",
        },
      },
    );
    const successRes = await handleAuthCallback(successReq, factory);
    expect(successRes.headers.get("location")).toBe(
      "https://dev.mulaipulih.my.id/dashboard",
    );

    const expiredReq = new NextRequest(
      "https://0.0.0.0:3000/auth/callback?error=access_denied",
      {
        headers: {
          "x-forwarded-host": "dev.mulaipulih.my.id",
          "x-forwarded-proto": "https",
        },
      },
    );
    const expiredRes = await handleAuthCallback(expiredReq, factory);
    expect(expiredRes.headers.get("location")).toBe(
      "https://dev.mulaipulih.my.id/verifikasi-email?tautan=kedaluwarsa",
    );
  });
});

describe("POST /auth/callback", () => {
  beforeEach(() => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://pulih.supabase.co");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "sb_publishable_test");
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("verifies the token, persists cookies, and answers 303 to the safe next", async () => {
    const verifyOtp = vi.fn().mockResolvedValue({ error: null });
    const factory: CallbackClientFactory = (_url, _key, cookies) => ({
      auth: {
        exchangeCodeForSession: vi.fn(),
        verifyOtp: async (params) => {
          cookies.setAll([
            { name: "sb-session", value: "cookie-val", options: { path: "/" } },
          ]);
          return verifyOtp(params);
        },
      },
    });

    const req = formRequest(
      "http://localhost:3000/auth/callback",
      { token_hash: "hash-1", type: "email", next: "/onboarding" },
      { origin: "http://localhost:3000" },
    );
    const res = await handleAuthCallbackPost(req, factory);

    expect(verifyOtp).toHaveBeenCalledWith({
      token_hash: "hash-1",
      type: "email",
    });
    expect(res.status).toBe(303);
    expect(res.headers.get("location")).toBe("http://localhost:3000/onboarding");
    expect(res.cookies.get("sb-session")?.value).toBe("cookie-val");
    expect(res.headers.get("cache-control")).toBe("no-store");
  });

  it("routes an expired token to the kedaluwarsa recovery page", async () => {
    const factory: CallbackClientFactory = () => ({
      auth: {
        exchangeCodeForSession: vi.fn(),
        verifyOtp: vi.fn().mockResolvedValue({ error: new Error("otp_expired") }),
      },
    });

    const req = formRequest(
      "http://localhost:3000/auth/callback",
      { token_hash: "hash-2", type: "email" },
      { origin: "http://localhost:3000" },
    );
    const res = await handleAuthCallbackPost(req, factory);
    expect(res.headers.get("location")).toBe(
      "http://localhost:3000/verifikasi-email?tautan=kedaluwarsa",
    );
  });

  it("refuses a cross-site post before touching the token", async () => {
    const verifyOtp = vi.fn();
    const factory: CallbackClientFactory = () => ({
      auth: {
        exchangeCodeForSession: vi.fn(),
        verifyOtp,
      },
    });

    const req = formRequest(
      "http://localhost:3000/auth/callback",
      { token_hash: "hash-3", type: "email" },
      { origin: "https://evil.example", "sec-fetch-site": "cross-site" },
    );
    const res = await handleAuthCallbackPost(req, factory);
    expect(res.status).toBe(403);
    expect(verifyOtp).not.toHaveBeenCalled();
  });

  it("refuses a post with neither Origin nor Sec-Fetch-Site before touching the token", async () => {
    const verifyOtp = vi.fn();
    const factory: CallbackClientFactory = () => ({
      auth: {
        exchangeCodeForSession: vi.fn(),
        verifyOtp,
      },
    });

    const req = formRequest("http://localhost:3000/auth/callback", {
      token_hash: "hash-4",
      type: "email",
    });
    const res = await handleAuthCallbackPost(req, factory);
    expect(res.status).toBe(403);
    expect(verifyOtp).not.toHaveBeenCalled();
  });

  it("routes missing parameters to ?tautan=tidak-lengkap", async () => {
    const verifyOtp = vi.fn();
    const factory: CallbackClientFactory = () => ({
      auth: {
        exchangeCodeForSession: vi.fn(),
        verifyOtp,
      },
    });

    const req = formRequest(
      "http://localhost:3000/auth/callback",
      { type: "email" },
      { origin: "http://localhost:3000" },
    );
    const res = await handleAuthCallbackPost(req, factory);
    expect(verifyOtp).not.toHaveBeenCalled();
    expect(res.headers.get("location")).toBe(
      "http://localhost:3000/verifikasi-email?tautan=tidak-lengkap",
    );
  });

  it("keeps the recovery destination for a recovery token", async () => {
    const factory: CallbackClientFactory = () => ({
      auth: {
        exchangeCodeForSession: vi.fn(),
        verifyOtp: vi.fn().mockResolvedValue({ error: null }),
      },
    });

    const req = formRequest(
      "http://localhost:3000/auth/callback",
      { token_hash: "hash-r", type: "recovery" },
      { origin: "http://localhost:3000" },
    );
    const res = await handleAuthCallbackPost(req, factory);
    expect(res.headers.get("location")).toBe(
      "http://localhost:3000/atur-ulang-password",
    );
  });
});
