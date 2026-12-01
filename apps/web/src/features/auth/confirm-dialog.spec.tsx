import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ConfirmDialog } from "./confirm-dialog";

afterEach(() => {
  cleanup();
});

function renderDialog(onOpenChange = vi.fn(), onConfirm = vi.fn()) {
  render(
    <ConfirmDialog
      open
      onOpenChange={onOpenChange}
      title="Cabut persetujuan?"
      description="Berhenti membagikan data ke depan."
      confirmLabel="Cabut persetujuan"
      destructive
      onConfirm={onConfirm}
    />,
  );
  return { onOpenChange, onConfirm };
}

describe("ConfirmDialog", () => {
  it("exposes an accessible name from its title", () => {
    renderDialog();
    expect(
      screen.getByRole("dialog", { name: "Cabut persetujuan?" }),
    ).toBeTruthy();
  });

  it("gives the close control a text label", () => {
    renderDialog();
    expect(screen.getByRole("button", { name: "Tutup" })).toBeTruthy();
  });

  it("closes on Escape", () => {
    const { onOpenChange } = renderDialog();
    fireEvent.keyDown(screen.getByRole("dialog"), { key: "Escape" });
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it("runs the confirm action then closes", () => {
    const { onOpenChange, onConfirm } = renderDialog();
    fireEvent.click(screen.getByRole("button", { name: "Cabut persetujuan" }));
    expect(onConfirm).toHaveBeenCalledTimes(1);
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });
});