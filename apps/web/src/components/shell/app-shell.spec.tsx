import { cleanup, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { renderWithQueryClient } from "@/test/render";
import { AppShell } from "./app-shell";

vi.mock("next/navigation", () => ({
  usePathname: () => "/dashboard",
  useRouter: () => ({
    push: vi.fn(),
    replace: vi.fn(),
    refresh: vi.fn(),
    back: vi.fn(),
  }),
}));

vi.mock("@/features/auth/use-session", () => ({
  useSession: () => ({
    status: "masuk",
    userId: null,
    email: null,
    profile: null,
    loading: false,
  }),
}));

afterEach(() => {
  cleanup();
});

describe("AppShell heading semantics (Issue #117)", () => {
  it("renders workspace breadcrumb as non-heading text so the page keeps a single h1", () => {
    renderWithQueryClient(
      <AppShell role="professional" workspaceTitle="Workspace Profesional">
        <div>
          <h1>Workspace Profesional</h1>
        </div>
      </AppShell>,
    );

    const headings = screen.getAllByRole("heading", { level: 1 });
    expect(headings).toHaveLength(1);
    expect(headings[0]?.textContent).toBe("Workspace Profesional");
  });

  it("shows a single role badge in the sidebar, solid primary active pill, and unified Butuh Jeda CTA", () => {
    renderWithQueryClient(
      <AppShell role="user" workspaceTitle="Dashboard">
        <div>
          <h1>Ringkasan Pemulihan</h1>
        </div>
      </AppShell>,
    );

    expect(screen.getAllByText("Pengguna")).toHaveLength(1);
    expect(screen.getByRole("link", { name: "Butuh Jeda" })).toBeTruthy();
    const activeLinks = screen
      .getAllByRole("link", { name: "Beranda" })
      .filter((el) => el.getAttribute("aria-current") === "page");
    expect(activeLinks.length).toBeGreaterThan(0);
    expect(activeLinks[0]?.className).toContain("bg-primary");

    const sidebar = screen.getByRole("complementary", {
      name: "Navigasi samping",
    });
    expect(sidebar.className).toContain("md:sticky");
    expect(sidebar.className).toContain("md:overflow-y-auto");
    expect(sidebar.className).not.toContain("md:overflow-hidden");
  });
});
