import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { makeAuthDouble, setSupabaseDouble, supabaseDouble } from "@/test/supabase-double";
import { PublicHeader } from "./public-header";

vi.mock("next/navigation", () => ({
  usePathname: () => "/",
}));

vi.mock("@/lib/supabase/client", () => ({
  getSupabaseBrowserClient: () => supabaseDouble.current,
}));

/**
 * Public header session indicator (issue #44, WBS 1.9).
 *
 * A signed-in visitor on a public page must see `Buka Dashboard` instead of
 * `Masuk`/`Daftar Akun`, so the landing page stops claiming nobody is logged in.
 */
describe("PublicHeader session indicator", () => {
  beforeEach(() => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://pulih.supabase.co");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "sb_publishable_test");
    setSupabaseDouble(null);
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllEnvs();
  });

  it("shows Masuk and Daftar Akun when signed out", async () => {
    setSupabaseDouble(
      makeAuthDouble({
        getUser: vi.fn().mockResolvedValue({ data: { user: null } }),
      }),
    );
    render(<PublicHeader />);

    await waitFor(() =>
      expect(screen.getByRole("link", { name: "Masuk" })).toBeTruthy(),
    );
    expect(screen.queryByRole("link", { name: "Buka Dashboard" })).toBeNull();
  });

  it("replaces auth links with Buka Dashboard when signed in", async () => {
    setSupabaseDouble(makeAuthDouble());
    render(<PublicHeader />);

    await waitFor(() =>
      expect(screen.getByRole("link", { name: "Buka Dashboard" })).toBeTruthy(),
    );
    expect(screen.queryByRole("link", { name: "Masuk" })).toBeNull();
  });

  it("does not flash guest links while the session is still loading", () => {
    setSupabaseDouble(
      makeAuthDouble({
        getUser: vi.fn().mockReturnValue(new Promise(() => {})),
      }),
    );
    const { container } = render(<PublicHeader />);

    expect(screen.queryByRole("link", { name: "Masuk" })).toBeNull();
    expect(screen.queryByRole("link", { name: "Buka Dashboard" })).toBeNull();
    expect(container.querySelector(".animate-pulse")).not.toBeNull();
  });

  it("hides Daftar Akun and offers Buka Dashboard in the mobile drawer", async () => {
    setSupabaseDouble(makeAuthDouble());
    render(<PublicHeader />);

    await waitFor(() =>
      expect(screen.getByRole("link", { name: "Buka Dashboard" })).toBeTruthy(),
    );

    fireEvent.click(
      screen.getByRole("button", { name: "Buka menu navigasi" }),
    );

    const drawer = await screen.findByRole("dialog");
    expect(
      within(drawer).getByRole("link", { name: "Buka Dashboard" }),
    ).toBeTruthy();
    expect(within(drawer).queryByRole("link", { name: "Daftar Akun" })).toBeNull();
    expect(within(drawer).queryByRole("link", { name: "Masuk" })).toBeNull();
  });
});
