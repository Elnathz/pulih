import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { ConsentPanel, toConsentRequest } from "./consent-panel";

afterEach(() => {
  cleanup();
});

const SCREENING = "Menyimpan hasil skrining";
const UUID = "3f1a7c2e-5b4d-4e8a-9c1f-2d6b0a7e5c31";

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

/**
 * Locks today's intended behaviour: no payload can be built until the approved
 * document version exists. When CONSENT_VERSIONS is filled in, this test must
 * change deliberately rather than by accident.
 */
describe("toConsentRequest", () => {
  const PURPOSE = "screening" as const;

  it("returns null while the approved version is undecided", () => {
    expect(
      toConsentRequest(PURPOSE, {
        granted: true,
        consentId: UUID,
        version: null,
      }),
    ).toBeNull();
  });

  it("still returns null for a revoke with no recorded version", () => {
    expect(
      toConsentRequest(PURPOSE, {
        granted: false,
        consentId: UUID,
        version: null,
      }),
    ).toBeNull();
  });

  it("builds the payload once a version is known", () => {
    expect(
      toConsentRequest(PURPOSE, {
        granted: true,
        consentId: UUID,
        version: "v1",
      }),
    ).toEqual({
      purpose: "screening",
      version: "v1",
      granted: true,
      consentId: UUID,
    });
  });
});