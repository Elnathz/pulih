import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { OAuthNoticeSlot } from "./oauth-notice-slot";

const searchParams = new URLSearchParams();

vi.mock("next/navigation", () => ({
  useSearchParams: () => searchParams,
}));

afterEach(() => {
  cleanup();
  searchParams.delete("masuk");
});

describe("OAuthNoticeSlot", () => {
  it("shows the cancellation notice for masuk=batal", () => {
    searchParams.set("masuk", "batal");
    render(<OAuthNoticeSlot />);
    expect(screen.getByText("Masuk dengan Google dibatalkan")).toBeTruthy();
  });

  it("shows the failure notice for masuk=gagal", () => {
    searchParams.set("masuk", "gagal");
    render(<OAuthNoticeSlot />);
    expect(screen.getByText("Masuk dengan Google gagal")).toBeTruthy();
  });

  it("renders nothing for other query values", () => {
    searchParams.set("masuk", "lain");
    const { container } = render(<OAuthNoticeSlot />);
    expect(container.textContent).toBe("");
  });
});
