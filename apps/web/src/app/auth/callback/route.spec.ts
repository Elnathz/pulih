import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { handleAuthCallback, type CallbackClientFactory } from "./route";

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

  it("verifies token_hash OTP recovery links and lands on /atur-ulang-password", async () => {
    const verifyOtp = vi.fn().mockResolvedValue({ error: null });
    const factory: CallbackClientFactory = () => ({
      auth: {
        exchangeCodeForSession: vi.fn(),
        verifyOtp,
      },
    });

    const req = new NextRequest(
      "http://localhost:3000/auth/callback?token_hash=hash-1&type=recovery",
    );
    const res = await handleAuthCallback(req, factory);

    expect(verifyOtp).toHaveBeenCalledWith({
      token_hash: "hash-1",
      type: "recovery",
    });
    expect(res.headers.get("location")).toBe(
      "http://localhost:3000/atur-ulang-password",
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
