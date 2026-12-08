import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { EmptyState } from "./empty-state";
import { ErrorState } from "./error-state";
import { HelpCta } from "./help-cta";
import { LoadingState } from "./loading-state";

afterEach(() => {
  cleanup();
});

describe("shared UI state components", () => {
  it("renders accessible loading status", () => {
    render(<LoadingState label="Memuat ringkasan" />);
    const status = screen.getByRole("status");
    expect(status.getAttribute("aria-label")).toBe("Memuat ringkasan");
  });

  it("renders empty state text without relying on color alone", () => {
    render(
      <EmptyState
        title="Belum ada tugas"
        description="Daftar pekerjaan Karya yang tersedia akan tampil di sini."
      />,
    );
    expect(screen.getByText("Belum ada tugas")).toBeTruthy();
    expect(
      screen.getByText(
        "Daftar pekerjaan Karya yang tersedia akan tampil di sini.",
      ),
    ).toBeTruthy();
  });

  it("renders error alert and calls retry callback", () => {
    const onRetry = vi.fn();
    render(<ErrorState requestId="req-123" onRetry={onRetry} />);
    expect(screen.getByRole("alert")).toBeTruthy();
    expect(screen.getByText("Kode rujukan: req-123")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Coba lagi" }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it("renders HelpCta pointing to /jeda", () => {
    render(<HelpCta label="Butuh Jeda sekarang" />);
    const link = screen.getByRole("link", { name: "Butuh Jeda sekarang" });
    expect(link.getAttribute("href")).toBe("/jeda");
  });
});
