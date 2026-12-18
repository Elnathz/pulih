import { describe, expect, it } from "vitest";
import {
  getCrossWorkspaceNavItems,
  getMobilePrimaryNav,
  getNavItemsForRole,
  getRoleDisplayLabel,
  isWorkspaceNavActive,
} from "./navigation";

describe("role-aware navigation", () => {
  it("keeps guest navigation strictly public", () => {
    const items = getNavItemsForRole("guest");
    const hrefs = items.map((item) => item.href);
    expect(hrefs).toEqual(["/", "/fitur", "/lapor", "/edukasi", "/bantuan"]);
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

  it("drops the Rencana entry now that /recovery forwards to /dashboard", () => {
    const userHrefs = getNavItemsForRole("user").map((item) => item.href);
    expect(userHrefs).not.toContain("/recovery");
    expect(
      getNavItemsForRole("user").map((item) => item.label),
    ).not.toContain("Rencana");
  });

  it("isolates partner navigation from admin and recovery routes", () => {
    const partnerHrefs = getNavItemsForRole("partner").map((item) => item.href);
    expect(partnerHrefs).toContain("/partner");
    expect(partnerHrefs).not.toContain("/admin");
    expect(partnerHrefs).not.toContain("/check-in");
  });

  it.each([
    ["user", "/pengaturan"],
    ["partner", "/partner/pengaturan"],
    ["professional", "/professional/pengaturan"],
    ["admin", "/admin/pengaturan"],
  ] as const)("opens the %s settings route from its own workspace", (role, href) => {
    const settings = getNavItemsForRole(role).filter((item) => item.iconKey === "settings");
    expect(settings.map((item) => item.href)).toEqual([href]);
  });

  it("gives each partner destination its own mobile link", () => {
    expect(getMobilePrimaryNav("partner").map(({ href, label }) => ({ href, label }))).toEqual([
      { href: "/partner", label: "Dashboard" },
      { href: "/partner/pekerjaan", label: "Pekerjaan" },
      { href: "/partner/hasil-masuk", label: "Hasil masuk" },
      { href: "/partner/chat", label: "Chat" },
    ]);
    expect(getCrossWorkspaceNavItems(["USER", "PARTNER"], "user")[0]?.label).toBe("Workspace Mitra");
  });

  it("highlights the destination without also highlighting a workspace entry point", () => {
    expect(isWorkspaceNavActive("/partner/pekerjaan", "/partner")).toBe(false);
    expect(isWorkspaceNavActive("/partner/pekerjaan/1", "/partner/pekerjaan")).toBe(true);
    expect(isWorkspaceNavActive("/partner/pekerjaan-lain", "/partner/pekerjaan")).toBe(false);
    expect(isWorkspaceNavActive("/partner/chat/1", "/partner/chat")).toBe(true);
    expect(isWorkspaceNavActive("/partner/chat/1", "/partner/hasil-masuk")).toBe(false);
    expect(isWorkspaceNavActive("/admin/moderasi", "/admin")).toBe(false);
    expect(isWorkspaceNavActive("/professional/pengaturan", "/professional")).toBe(false);
    expect(isWorkspaceNavActive("/karya/saya/1", "/karya")).toBe(false);
    expect(isWorkspaceNavActive("/karya/saya/1", "/karya/saya")).toBe(true);
  });

  it("exposes moderation and admin routes to admin role", () => {
    const adminHrefs = getNavItemsForRole("admin").map((item) => item.href);
    expect(adminHrefs).toContain("/admin/moderasi");
    expect(adminHrefs).not.toContain("/moderation");
    expect(adminHrefs).toContain("/admin");
    expect(getRoleDisplayLabel("admin")).toBe("Admin");
  });

  it("offers admin workspace links inside the user shell from real profile roles", () => {
    const admin = getCrossWorkspaceNavItems(["USER", "ADMIN"], "user");
    expect(admin.map((item) => item.href)).toEqual(["/admin"]);

    expect(getCrossWorkspaceNavItems(["USER", "MODERATOR"], "user")).toEqual([]);
    expect(getCrossWorkspaceNavItems(["USER"], "user")).toEqual([]);
    expect(getCrossWorkspaceNavItems(["USER", "ADMIN"], "guest")).toEqual([]);
  });

  it("keeps cross workspace links out of the shell that already owns them", () => {
    const adminShell = getCrossWorkspaceNavItems(["USER", "ADMIN"], "admin");
    expect(adminShell.map((item) => item.href)).toEqual(["/dashboard"]);

    const partnerShell = getCrossWorkspaceNavItems(["USER", "PARTNER"], "partner");
    expect(partnerShell.map((item) => item.href)).toEqual(["/dashboard"]);
  });
});
