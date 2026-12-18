import { cleanup, fireEvent, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { routerDouble } from "@/test/setup";
import { makeAuthDouble, setSupabaseDouble, supabaseDouble } from "@/test/supabase-double";
import { renderWithQueryClient } from "@/test/render";
import { SessionControls } from "./session-controls";

vi.mock("@/lib/supabase/client", () => ({
  getSupabaseBrowserClient: () => supabaseDouble.current,
}));

afterEach(() => {
  cleanup();
});

beforeEach(() => {
  for (const fn of Object.values(routerDouble)) fn.mockClear();
  setSupabaseDouble(null);
});

describe("SessionControls", () => {
  it("offers sign-in and sign-up instead of a logout button when signed out", () => {
    renderWithQueryClient(<SessionControls pseudonym={null} />);
    expect(screen.queryByRole("button", { name: "Keluar" })).toBeNull();
    expect(screen.getByRole("link", { name: "Masuk" }).getAttribute("href")).toBe(
      "/login",
    );
    expect(screen.getByRole("link", { name: "Daftar" }).getAttribute("href")).toBe(
      "/register",
    );
  });

  it("signs out, purges the private query cache, then navigates to login", async () => {
    const client = makeAuthDouble();
    setSupabaseDouble(client);
    const { queryClient } = renderWithQueryClient(
      <SessionControls pseudonym="langit_biru" />,
    );
    const removeSpy = vi.spyOn(queryClient, "removeQueries");

    fireEvent.click(screen.getByRole("button", { name: "Keluar" }));

    await waitFor(() => {
      expect(client.auth.signOut).toHaveBeenCalledTimes(1);
    });
    // Cache purge must happen even though the assertion above is async: the
    // order is signOut -> purge -> navigate (TDD 3.2).
    expect(removeSpy).toHaveBeenCalledTimes(1);
    await waitFor(() => {
      expect(routerDouble.replace).toHaveBeenCalledWith("/login");
    });
    expect(routerDouble.refresh).toHaveBeenCalledTimes(1);
  });

  it("still purges the cache when the Supabase env is absent", async () => {
    const { queryClient } = renderWithQueryClient(
      <SessionControls pseudonym="langit_biru" />,
    );
    const removeSpy = vi.spyOn(queryClient, "removeQueries");

    fireEvent.click(screen.getByRole("button", { name: "Keluar" }));

    await waitFor(() => {
      expect(removeSpy).toHaveBeenCalledTimes(1);
    });
    expect(routerDouble.replace).toHaveBeenCalledWith("/login");
  });

  it("keeps logout available when signedIn is true even before profile pseudonym loads", () => {
    renderWithQueryClient(<SessionControls pseudonym={null} signedIn />);
    expect(screen.queryByText("Belum ada sesi aktif.")).toBeNull();
    expect(screen.getByText("Sesi aktif")).toBeTruthy();
    const logoutBtn = screen.getByRole("button", { name: "Keluar" });
    expect(logoutBtn).toBeTruthy();
    expect(logoutBtn.className).toContain("min-h-11");
  });

  it("shows loading copy while initial session status is resolving", () => {
    renderWithQueryClient(<SessionControls pseudonym={null} signedIn={false} loading />);
    expect(screen.getByText("Memeriksa sesi…")).toBeTruthy();
    expect(screen.queryByText("Belum ada sesi aktif.")).toBeNull();
  });
});
