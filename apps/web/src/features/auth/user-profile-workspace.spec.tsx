import { cleanup, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { renderWithQueryClient } from "@/test/render";
import { UserProfileWorkspace } from "./user-profile-workspace";

const fixtures = vi.hoisted(() => ({ hideStreak: false, recovery: vi.fn() }));
vi.mock("./use-session", () => ({ useSession: () => ({ status: "masuk", userId: "user-1", loading: false }) }));
vi.mock("./profile-form", () => ({ useProfile: () => ({ data: { username: "sari", hideStreak: fixtures.hideStreak } }) }));
vi.mock("@/features/recovery/recovery-api", () => ({ useRecoverySummary: fixtures.recovery }));
vi.mock("@/features/karya/karya-api", () => ({ useKaryaLevel: () => ({ data: { completedAssignments: 2 } }) }));
vi.mock("@/features/karya/karya-level-profile", () => ({ KaryaLevelProfile: () => null }));

afterEach(cleanup);

describe("User profile", () => {
  it("shows the alias, current streak and server completion total", () => {
    fixtures.hideStreak = false;
    fixtures.recovery.mockReturnValue({ data: { checkinStreak: 4 } });
    renderWithQueryClient(<UserProfileWorkspace />);
    expect(screen.getByText("@sari")).toBeTruthy();
    expect(screen.getByText("4 hari")).toBeTruthy();
    expect(screen.getByText("2")).toBeTruthy();
  });

  it("honors the preference that hides active streaks", () => {
    fixtures.hideStreak = true;
    renderWithQueryClient(<UserProfileWorkspace />);
    expect(screen.getByText("Disembunyikan")).toBeTruthy();
    expect(screen.queryByText("4 hari")).toBeNull();
    expect(fixtures.recovery).toHaveBeenLastCalledWith("user-1", false);
  });
});
