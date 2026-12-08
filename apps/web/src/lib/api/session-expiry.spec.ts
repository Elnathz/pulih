import { describe, expect, it } from "vitest";
import { sessionExpiredUrl } from "./session-expiry";

describe("sessionExpiredUrl", () => {
  it("carries the current path so the user returns after logging in", () => {
    expect(sessionExpiredUrl("/keuangan?bulan=2026-11")).toBe(
      "/login?sesi=kedaluwarsa&lanjut=%2Fkeuangan%3Fbulan%3D2026-11",
    );
  });

  it("never echoes an absolute URL back into lanjut", () => {
    // Both would otherwise let `?lanjut=` drive an off-site redirect.
    expect(sessionExpiredUrl("https://evil.example.com/login")).toBe(
      "/login?sesi=kedaluwarsa&lanjut=%2Fdashboard",
    );
    expect(sessionExpiredUrl("//evil.example.com")).toBe(
      "/login?sesi=kedaluwarsa&lanjut=%2Fdashboard",
    );
  });

  it("returns null on the login page so the redirect cannot loop", () => {
    expect(sessionExpiredUrl("/login")).toBeNull();
    expect(sessionExpiredUrl("/login?sesi=kedaluwarsa")).toBeNull();
  });
});
