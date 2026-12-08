import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { SessionExpiredSlot } from "./session-expired-slot";

const searchParams = new URLSearchParams();

vi.mock("next/navigation", () => ({
  useSearchParams: () => searchParams,
}));

afterEach(() => {
  cleanup();
  searchParams.delete("sesi");
});

describe("SessionExpiredSlot", () => {
  it("shows the expiry notice only for sesi=kedaluwarsa", () => {
    searchParams.set("sesi", "kedaluwarsa");
    render(<SessionExpiredSlot />);
    expect(screen.getByText("Sesi berakhir")).toBeTruthy();
  });

  it("renders nothing for other query values", () => {
    searchParams.set("sesi", "lain");
    const { container } = render(<SessionExpiredSlot />);
    expect(container.textContent).toBe("");
  });
});