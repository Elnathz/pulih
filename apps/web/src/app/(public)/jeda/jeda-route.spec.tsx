import { cleanup, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import JedaPage from "./page";
import { isProtectedPath } from "@/middleware";
import { renderWithQueryClient } from "@/test/render";

afterEach(() => {
  cleanup();
});

describe("/jeda public route", () => {
  it("stays publicly accessible outside protected middleware prefixes", () => {
    expect(isProtectedPath("/jeda")).toBe(false);
  });

  it("renders a primary h1 and immediate official help links", () => {
    renderWithQueryClient(<JedaPage />);

    expect(
      screen.getByRole("heading", { level: 1, name: "Jeda Sejenak" }),
    ).toBeTruthy();
    expect(
      screen.getByRole("link", { name: "Buka Rujukan Resmi" }),
    ).toBeTruthy();
  });
});
