import { describe, expect, it } from "vitest";
import { MAX_FREQUENCY, calculateLoss } from "./calculator";

describe("calculateLoss", () => {
  it("projects Rp50.000 fifteen times a month (PRD F01, T01)", () => {
    const result = calculateLoss({ amountIdr: "50000", frequency: "15" });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.monthlyIdr).toBe(BigInt(750000));
    expect(result.yearlyIdr).toBe(BigInt(9000000));
  });

  it("treats zero frequency as zero loss", () => {
    const result = calculateLoss({ amountIdr: "50000", frequency: "0" });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.monthlyIdr).toBe(BigInt(0));
    expect(result.yearlyIdr).toBe(BigInt(0));
  });

  it("accepts the maximum frequency", () => {
    const result = calculateLoss({
      amountIdr: "1000",
      frequency: String(MAX_FREQUENCY),
    });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.monthlyIdr).toBe(BigInt(31000));
  });

  it("rejects a negative amount", () => {
    const result = calculateLoss({ amountIdr: "-50000", frequency: "15" });
    expect(result).toEqual({
      ok: false,
      field: "amountIdr",
      message: expect.stringContaining("bilangan bulat"),
    });
  });

  it("rejects a fractional or formatted amount", () => {
    expect(calculateLoss({ amountIdr: "50.000", frequency: "2" }).ok).toBe(false);
    expect(calculateLoss({ amountIdr: "5000,5", frequency: "2" }).ok).toBe(false);
  });

  it("rejects an empty amount", () => {
    const result = calculateLoss({ amountIdr: "  ", frequency: "3" });
    expect(result).toEqual({
      ok: false,
      field: "amountIdr",
      message: expect.any(String),
    });
  });

  it("rejects frequency above the maximum", () => {
    const result = calculateLoss({
      amountIdr: "1000",
      frequency: String(MAX_FREQUENCY + 1),
    });
    expect(result).toEqual({
      ok: false,
      field: "frequency",
      message: expect.stringContaining(String(MAX_FREQUENCY)),
    });
  });

  it("rejects a negative frequency", () => {
    const result = calculateLoss({ amountIdr: "1000", frequency: "-1" });
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.field).toBe("frequency");
  });

  it("rejects an empty frequency", () => {
    const result = calculateLoss({ amountIdr: "1000", frequency: "" });
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.field).toBe("frequency");
  });
});
