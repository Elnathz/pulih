import { cleanup, fireEvent, screen } from "@testing-library/react";
import type { UserProfile } from "@pulih/contracts";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import AdminSettingsPage from "@/app/(admin)/admin/pengaturan/page";
import PartnerSettingsPage from "@/app/(partner)/partner/pengaturan/page";
import ProfessionalSettingsPage from "@/app/(professional)/professional/pengaturan/page";
import { renderWithQueryClient } from "@/test/render";
import {
  makeAuthDouble,
  setSupabaseDouble,
  supabaseDouble,
} from "@/test/supabase-double";

vi.mock("@/lib/supabase/client", () => ({
  getSupabaseBrowserClient: () => supabaseDouble.current,
}));

const account: UserProfile = {
  id: "u1",
  username: "mitra_uji",
  timezone: "Asia/Jakarta",
  locale: "id",
  status: "ACTIVE",
  adultConfirmed: true,
  hideStreak: false,
  roles: ["USER", "PARTNER"],
};

function ok(data: unknown) {
  return new Response(JSON.stringify({ data }), {
    headers: { "Content-Type": "application/json" },
  });
}

beforeEach(() => {
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://example.supabase.co");
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "sb_publishable_test");
  setSupabaseDouble(makeAuthDouble());
});

afterEach(() => {
  cleanup();
  setSupabaseDouble(null);
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("workspace settings", () => {
  it.each([
    { roles: ["USER"], status: "ACTIVE" },
    { roles: ["USER", "PARTNER"], status: "SUSPENDED" },
  ] as const)("keeps the partner settings closed for $roles with status $status", async (profile) => {
    const requestedPaths: string[] = [];
    vi.stubGlobal("fetch", async (url: string) => {
      requestedPaths.push(url);
      return ok({ ...account, ...profile });
    });

    renderWithQueryClient(<PartnerSettingsPage />);

    expect(await screen.findByText("Akses terbatas")).toBeTruthy();
    expect(screen.queryByLabelText("Pilih logo baru")).toBeNull();
    expect(requestedPaths.some((path) => path.includes("/partner/"))).toBe(false);
  });

  it("links a multi-role professional to availability and personal privacy", async () => {
    vi.stubGlobal("fetch", async () =>
      ok({ ...account, roles: ["USER", "ADMIN", "PROFESSIONAL"] }),
    );

    renderWithQueryClient(<ProfessionalSettingsPage />);

    expect((await screen.findByRole("link", { name: "Kelola ketersediaan" })).getAttribute("href"))
      .toBe("/professional#tambah-ketersediaan");
    expect(screen.getByRole("link", { name: "Buka pengaturan akun" }).getAttribute("href"))
      .toBe("/pengaturan");
  });

  it("shows the current community write flag in admin settings", async () => {
    vi.stubGlobal("fetch", async (url: string) => {
      if (url.endsWith("/me")) return ok({ ...account, roles: ["USER", "ADMIN"] });
      if (url.endsWith("/moderation/feature-flags/community-write")) {
        return ok({ key: "community_write_enabled", environment: "test", enabled: true, updatedAt: "2026-12-18T00:00:00Z" });
      }
      throw new Error(`Unexpected request: ${url}`);
    });

    renderWithQueryClient(<AdminSettingsPage />);

    expect(await screen.findByText("Tulis dibuka")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Matikan fitur tulis" }));
    expect(await screen.findByRole("dialog", { name: "Matikan fitur tulis?" })).toBeTruthy();
  });

  it("submits the uploaded logo to the partner profile", async () => {
    const objectKey = "karya-images/partner-logo/u1/logo.png";
    const profile = { displayName: "Mitra Uji", status: "VERIFIED", hasLogo: false };
    const requests: { method: string; path: string; body?: BodyInit | null }[] = [];
    vi.stubGlobal("URL", class extends URL {
      static createObjectURL() { return "blob:partner-logo-test"; }
      static revokeObjectURL() {}
    });
    vi.stubGlobal("fetch", async (url: string, init?: RequestInit) => {
      const method = init?.method ?? "GET";
      const path = url.replace(/^.*\/api\/v1/, "");
      requests.push({ method, path, body: init?.body });
      if (path === "/me") return ok(account);
      if (path === "/partner/profile") return ok(profile);
      if (path === "/partner/images" && method === "POST") return ok({ objectKey });
      if (path === "/partner/profile/logo" && method === "PATCH") {
        profile.hasLogo = true;
        return ok(profile);
      }
      if (path === "/partner/profile/logo") return ok({ downloadUrl: "https://example.com/logo.png" });
      throw new Error(`Unexpected request: ${method} ${path}`);
    });

    renderWithQueryClient(<PartnerSettingsPage />);

    const picker = await screen.findByLabelText("Pilih logo baru");
    const submit = screen.getByRole("button", { name: "Simpan logo" }) as HTMLButtonElement;
    expect(submit.disabled).toBe(true);
    fireEvent.change(picker, { target: { files: [new File(["logo"], "logo.png", { type: "image/png" })] } });
    fireEvent.click(submit);

    expect((await screen.findByText("Logo organisasi diperbarui.")).getAttribute("role")).toBe("status");
    expect(submit.disabled).toBe(true);
    const upload = requests.find(({ path }) => path === "/partner/images");
    expect(upload?.method).toBe("POST");
    expect((upload?.body as FormData).get("kind")).toBe("PARTNER_LOGO");
    expect(requests.find(({ method }) => method === "PATCH")).toEqual({
      method: "PATCH",
      path: "/partner/profile/logo",
      body: JSON.stringify({ logoObjectKey: objectKey }),
    });
  });
});
