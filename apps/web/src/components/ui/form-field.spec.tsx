import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { describedBy, FormField } from "./form-field";

afterEach(() => {
  cleanup();
});

describe("describedBy", () => {
  it("joins defined ids in order", () => {
    expect(describedBy("a", undefined, "b")).toBe("a b");
  });

  it("returns undefined when nothing is defined", () => {
    expect(describedBy(undefined, undefined)).toBeUndefined();
    expect(describedBy()).toBeUndefined();
  });
});

describe("FormField", () => {
  it("keeps the hint id when an error is present as well", () => {
    render(
      <FormField
        id="email"
        label="Email"
        hint="Pakai email aktif."
        error="Format email belum benar"
      >
        <input
          id="email"
          aria-invalid
          aria-describedby={describedBy("email-hint", "email-error")}
        />
      </FormField>,
    );

    const input = screen.getByLabelText("Email");
    const described = input.getAttribute("aria-describedby") ?? "";
    expect(described.split(" ")).toEqual(
      expect.arrayContaining(["email-hint", "email-error"]),
    );
    expect(screen.getByText("Pakai email aktif.").id).toBe("email-hint");
    expect(screen.getByText("Format email belum benar").id).toBe("email-error");
  });

  it("links the label to the control", () => {
    render(
      <FormField id="pseudonym" label="Nama samaran">
        <input id="pseudonym" />
      </FormField>,
    );

    expect(screen.getByLabelText("Nama samaran")).toBeTruthy();
  });
});