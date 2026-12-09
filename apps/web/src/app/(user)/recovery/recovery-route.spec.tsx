import { describe, expect, it, vi } from "vitest";
import { isProtectedPath } from "@/middleware";
import RecoveryPlanPage from "./page";

const { redirect } = vi.hoisted(() => ({
  redirect: vi.fn((path: string) => {
    // `redirect()` throws in Next, so the test double has to throw too or the
    // page would keep rendering a view that production never shows.
    throw new Error(`NEXT_REDIRECT:${path}`);
  }),
}));

vi.mock("next/navigation", () => ({ redirect }));

describe("/recovery route", () => {
  it("stays listed under protected middleware prefixes", () => {
    // The redirect still needs a session, so the prefix must not be dropped.
    expect(isProtectedPath("/recovery")).toBe(true);
  });

  it("forwards saved bookmarks to /dashboard instead of a placeholder", () => {
    expect(() => RecoveryPlanPage()).toThrowError("NEXT_REDIRECT:/dashboard");
    expect(redirect).toHaveBeenCalledWith("/dashboard");
  });
});
