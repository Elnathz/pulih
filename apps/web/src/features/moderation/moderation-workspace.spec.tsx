import { cleanup, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { renderWithQueryClient } from "@/test/render";
import { ModerationWorkspace } from "./moderation-workspace";

vi.mock("@/features/auth/use-session", () => ({
  useSession: () => ({ userId: "synthetic-admin-session", loading: false }),
}));

function renderWorkspace(roles: string[]) {
  vi.stubGlobal("fetch", vi.fn(async (input: RequestInfo | URL) => {
    const path = new URL(String(input), "http://localhost").pathname;
    if (path.endsWith("/me")) {
      return Response.json({
        data: {
          id: "ec665295-bdae-4dd6-b25d-b683b124f311",
          username: "akun_uji",
          timezone: "Asia/Jakarta",
          locale: "id-ID",
          status: "ACTIVE",
          adultConfirmed: true,
          hideStreak: false,
          roles,
        },
      });
    }
    if (path.endsWith("/moderation/queue")) {
      return Response.json({ data: [] });
    }
    throw new Error("Unexpected request: " + path);
  }));
  renderWithQueryClient(<ModerationWorkspace />);
}

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("Pusat Moderasi", () => {
  it("shows the moderation tools to an admin", async () => {
    renderWorkspace(["ADMIN"]);

    expect(await screen.findByRole("heading", { name: "Pusat Moderasi" })).toBeTruthy();
    expect(screen.getByRole("tab", { name: "Laporan judol" })).toBeTruthy();
  });

  it("denies a session with only a retired MODERATOR grant and USER", async () => {
    renderWorkspace(["USER", "MODERATOR"]);

    expect(await screen.findByText("Akses terbatas")).toBeTruthy();
    expect(screen.queryByRole("tablist")).toBeNull();
  });
});
