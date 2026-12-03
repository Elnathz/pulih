import { NextRequest } from "next/server";
import { describe, expect, it } from "vitest";
import { isProtectedPath, loginRedirectUrl } from "./middleware";

function request(path: string) {
  return new NextRequest(new URL(`http://localhost:3000${path}`));
}

describe("isProtectedPath", () => {
  it("protects account routes and their children", () => {
    expect(isProtectedPath("/dashboard")).toBe(true);
    expect(isProtectedPath("/karya/saya")).toBe(true);
    expect(isProtectedPath("/onboarding")).toBe(true);
    expect(isProtectedPath("/pengaturan")).toBe(true);
    expect(isProtectedPath("/admin")).toBe(true);
  });

  it("leaves public and auth routes open", () => {
    expect(isProtectedPath("/")).toBe(false);
    expect(isProtectedPath("/edukasi")).toBe(false);
    expect(isProtectedPath("/jeda")).toBe(false);
    expect(isProtectedPath("/login")).toBe(false);
    expect(isProtectedPath("/register")).toBe(false);
  });

  it("does not match a shared prefix", () => {
    // "/karya" is protected but "/karyawan" must not be.
    expect(isProtectedPath("/karyawan")).toBe(false);
    expect(isProtectedPath("/dashboard-lain")).toBe(false);
  });
});

describe("loginRedirectUrl", () => {
  it("keeps the original path as the continue target", () => {
    const url = loginRedirectUrl(request("/karya/saya"));
    expect(url.pathname).toBe("/login");
    expect(url.searchParams.get("sesi")).toBe("kedaluwarsa");
    expect(url.searchParams.get("lanjut")).toBe("/karya/saya");
  });

  it("keeps the query string of the original request", () => {
    const url = loginRedirectUrl(request("/dashboard?tab=harian"));
    expect(url.searchParams.get("lanjut")).toBe("/dashboard?tab=harian");
  });

  it("never builds an absolute continue target, so it cannot be an open redirect", () => {
    const url = loginRedirectUrl(request("/pengaturan"));
    const lanjut = url.searchParams.get("lanjut") ?? "";
    expect(lanjut.startsWith("/")).toBe(true);
    expect(lanjut.startsWith("//")).toBe(false);
    expect(lanjut).not.toContain("://");
  });

  it("uses forwarded public origin instead of 0.0.0.0:3000 behind Caddy proxy", () => {
    const req = new NextRequest(new URL("https://0.0.0.0:3000/dashboard"), {
      headers: {
        "x-forwarded-host": "dev.mulaipulih.my.id",
        "x-forwarded-proto": "https",
      },
    });
    const url = loginRedirectUrl(req);
    expect(url.toString()).toBe(
      "https://dev.mulaipulih.my.id/login?sesi=kedaluwarsa&lanjut=%2Fdashboard",
    );
  });
});