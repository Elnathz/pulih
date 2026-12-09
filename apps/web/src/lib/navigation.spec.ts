import { describe, expect, it } from "vitest";
import {
  getMobilePrimaryNav,
  getNavItemsForRole,
  getRoleDisplayLabel,
} from "./navigation";

describe("role-aware navigation", () => {
  it("keeps guest navigation strictly public", () => {
    const items = getNavItemsForRole("guest");
    const hrefs = items.map((item) => item.href);
    expect(hrefs).toEqual(["/", "/fitur", "/edukasi", "/bantuan", "/lapor"]);
  });

  it("limits user mobile bottom bar to at most 4 primary items", () => {
    const mobile = getMobilePrimaryNav("user");
    expect(mobile.length).toBeLessThanOrEqual(4);
    expect(mobile.map((item) => item.href)).toEqual([
      "/dashboard",
      "/check-in",
      "/karya",
      "/keuangan",
    ]);
  });

  it("isolates partner navigation from admin and recovery routes", () => {
    const partnerHrefs = getNavItemsForRole("partner").map((item) => item.href);
    expect(partnerHrefs).toContain("/partner");
    expect(partnerHrefs).not.toContain("/admin");
    expect(partnerHrefs).not.toContain("/check-in");
  });

  it("exposes moderation and admin routes to admin role", () => {
    const adminHrefs = getNavItemsForRole("admin").map((item) => item.href);
    expect(adminHrefs).toContain("/moderation");
    expect(adminHrefs).toContain("/admin");
    expect(getRoleDisplayLabel("admin")).toBe("Admin");
  });
});
