import { describe, expect, it, vi } from "vitest";
import type { Path } from "react-hook-form";
import { applyFieldErrors } from "./field-errors";

type Form = { email: string; password: string };
const ALLOWED: readonly Path<Form>[] = ["email", "password"];

function fakeSetError() {
  return vi.fn();
}

describe("applyFieldErrors", () => {
  it("applies a message to a known field", () => {
    const setError = fakeSetError();
    const count = applyFieldErrors<Form>(
      setError,
      [{ field: "email", message: "Sudah dipakai" }],
      ALLOWED,
    );

    expect(count).toBe(1);
    expect(setError).toHaveBeenCalledWith("email", {
      type: "server",
      message: "Sudah dipakai",
    });
  });

  it("drops fields outside the allowlist so foreign names cannot enter state", () => {
    const setError = fakeSetError();
    const count = applyFieldErrors<Form>(
      setError,
      [{ field: "isAdmin", message: "should be forbidden" }],
      ALLOWED,
    );

    expect(count).toBe(0);
    expect(setError).not.toHaveBeenCalled();
  });

  it("ignores empty input and blank messages", () => {
    const setError = fakeSetError();

    expect(applyFieldErrors<Form>(setError, undefined, ALLOWED)).toBe(0);
    expect(applyFieldErrors<Form>(setError, [], ALLOWED)).toBe(0);
    expect(
      applyFieldErrors<Form>(
        setError,
        [{ field: "email", message: "   " }],
        ALLOWED,
      ),
    ).toBe(0);
    expect(setError).not.toHaveBeenCalled();
  });

  it("lets the last entry win when a field is reported twice", () => {
    const setError = fakeSetError();
    applyFieldErrors<Form>(
      setError,
      [
        { field: "password", message: "Terlalu pendek" },
        { field: "password", message: "Wajib diisi" },
      ],
      ALLOWED,
    );

    expect(setError).toHaveBeenLastCalledWith("password", {
      type: "server",
      message: "Wajib diisi",
    });
  });

  it("drops oversized messages instead of rendering server noise", () => {
    const setError = fakeSetError();
    const count = applyFieldErrors<Form>(
      setError,
      [{ field: "email", message: "x".repeat(201) }],
      ALLOWED,
    );

    expect(count).toBe(0);
    expect(setError).not.toHaveBeenCalled();
  });

  it("maps declared aliases onto allowed form fields and rejects unallowed alias targets", () => {
    const setError = fakeSetError();
    const count = applyFieldErrors<{ pseudonym: string }>(
      setError,
      [
        { field: "username", message: "Nama samaran sudah dipakai." },
        { field: "role", message: "Tidak boleh diubah." },
      ],
      ["pseudonym"],
      { username: "pseudonym", role: "email" as "pseudonym" },
    );

    expect(count).toBe(1);
    expect(setError).toHaveBeenCalledWith("pseudonym", {
      type: "server",
      message: "Nama samaran sudah dipakai.",
    });
  });
});