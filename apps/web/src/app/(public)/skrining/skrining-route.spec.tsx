import { cleanup, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { isProtectedPath } from "@/middleware";
import { renderWithQueryClient } from "@/test/render";
import SkriningPage from "./page";

afterEach(() => {
  vi.unstubAllGlobals();
  cleanup();
});

describe("/skrining public route", () => {
  it("stays publicly accessible outside protected middleware prefixes", () => {
    expect(isProtectedPath("/skrining")).toBe(false);
  });

  it("renders Kenali Diri heading and official referral links without login", () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(
        async () =>
          new Response(
            JSON.stringify({ data: { mode: "REFLECTION_ONLY" } }),
            { status: 200, headers: { "Content-Type": "application/json" } },
          ),
      ),
    );

    renderWithQueryClient(<SkriningPage />);

    expect(
      screen.getByRole("heading", { level: 1, name: "Kenali Diri" }),
    ).toBeTruthy();
    expect(
      screen.getByRole("link", { name: "Buka Rujukan Resmi" }),
    ).toBeTruthy();
  });
});
