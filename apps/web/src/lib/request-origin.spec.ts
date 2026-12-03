import { NextRequest } from "next/server";
import { describe, expect, it } from "vitest";
import { resolveRequestOrigin } from "./request-origin";

describe("resolveRequestOrigin", () => {
  it("prefers validated x-forwarded-host and x-forwarded-proto over internal 0.0.0.0:3000 bind url", () => {
    const req = new NextRequest("https://0.0.0.0:3000/dashboard", {
      headers: {
        "x-forwarded-host": "dev.mulaipulih.my.id, proxy.internal",
        "x-forwarded-proto": "https, http",
      },
    });

    expect(resolveRequestOrigin(req)).toBe("https://dev.mulaipulih.my.id");
  });

  it("falls back to host header with port when x-forwarded-host is absent", () => {
    const req = new NextRequest("http://0.0.0.0:3000/login", {
      headers: {
        host: "localhost:3000",
      },
    });

    expect(resolveRequestOrigin(req)).toBe("http://localhost:3000");
  });

  it("rejects injected, malformed, or 0.0.0.0 forwarded hosts and falls back to request.nextUrl.origin", () => {
    for (const badHost of [
      "evil.example/path",
      "user@evil.example",
      "bad host.example",
      "evil.example?next=/",
      "evil.example#frag",
      "0.0.0.0",
      "0.0.0.0:3000",
      "example.com:99999",
    ]) {
      const req = new NextRequest("http://localhost:3000/dashboard", {
        headers: {
          "x-forwarded-host": badHost,
          "x-forwarded-proto": "https",
        },
      });
      expect(resolveRequestOrigin(req)).toBe("http://localhost:3000");
    }
  });

  it("ignores non-http(s) x-forwarded-proto values safely", () => {
    const req = new NextRequest("https://0.0.0.0:3000/dashboard", {
      headers: {
        "x-forwarded-host": "dev.mulaipulih.my.id",
        "x-forwarded-proto": "javascript",
      },
    });

    expect(resolveRequestOrigin(req)).toBe("https://dev.mulaipulih.my.id");
  });
});
