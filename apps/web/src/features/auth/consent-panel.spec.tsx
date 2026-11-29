import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { ConsentPanel } from "./consent-panel";

afterEach(() => {
  cleanup();
});

const SCREENING = "Menyimpan hasil skrining";

function switchFor(name: string) {
  return screen.getByRole("switch", { name });
}

describe("ConsentPanel", () => {
  it("starts with every consent revoked and the toggle track off", () => {
    render(<ConsentPanel />);
    const control = switchFor("Ketentuan Layanan");
    expect(control.getAttribute("aria-checked")).toBe("false");
    expect(control.querySelector('[data-state="off"]')).toBeTruthy();
  });

  it("flips aria-checked and the track state when granted", () => {
    render(<ConsentPanel />);
    // "Menyimpan hasil skrining" is optional, so granting needs no dialog.
    fireEvent.click(switchFor(SCREENING));

    const updated = switchFor(SCREENING);
    expect(updated.getAttribute("aria-checked")).toBe("true");
    // Regression guard: the visual state must live on the track, not the button.
    expect(updated.querySelector('[data-state="on"]')).toBeTruthy();
  });

  it("asks for confirmation before revoking a granted consent", () => {
    render(<ConsentPanel />);
    fireEvent.click(switchFor(SCREENING));
    fireEvent.click(switchFor(SCREENING));

    expect(screen.getByRole("dialog")).toBeTruthy();
    expect(screen.getByText("Cabut persetujuan?")).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Cabut persetujuan" }));
    expect(switchFor(SCREENING).getAttribute("aria-checked")).toBe("false");
  });
});