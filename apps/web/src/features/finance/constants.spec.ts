import { describe, expect, it } from "vitest";
import {
  isNonNegativeIdrInput,
  isPositiveIdrInput,
  normalizeIdrInput,
  resolveFinancePeriod,
  todayIsoDate,
  toIdrPayload,
} from "./constants";

describe("finance IDR integer-string helpers", () => {
  it("normalises separators and leading zeros, rejecting non-digits", () => {
    expect(normalizeIdrInput("1.250.000")).toBe("1250000");
    expect(normalizeIdrInput("250000")).toBe("250000");
    expect(normalizeIdrInput("000500")).toBe("500");
    expect(normalizeIdrInput("0")).toBe("0");
    expect(normalizeIdrInput("")).toBe("");
  });

  it("rejects decimals, commas, and mis-grouped input instead of reshaping them", () => {
    expect(normalizeIdrInput("2500.50")).toBe("");
    expect(normalizeIdrInput("1,250,000")).toBe("");
    expect(normalizeIdrInput("12.34")).toBe("");
    expect(normalizeIdrInput("Rp 250 000")).toBe("");
  });

  it("accepts only strictly positive integers, never floats or zero", () => {
    expect(isPositiveIdrInput("250000")).toBe(true);
    expect(isPositiveIdrInput("0")).toBe(false);
    expect(isPositiveIdrInput("2500.50")).toBe(false);
    expect(isPositiveIdrInput("abc")).toBe(false);
  });

  it("treats zero as non-negative but not positive", () => {
    expect(isNonNegativeIdrInput("0")).toBe(true);
    expect(isNonNegativeIdrInput("12")).toBe(true);
    expect(isPositiveIdrInput("0")).toBe(false);
  });

  it("returns the canonical payload or null for invalid input", () => {
    expect(toIdrPayload("1.250.000")).toBe("1250000");
    expect(toIdrPayload("0", false)).toBeNull();
    expect(toIdrPayload("0", true)).toBe("0");
    expect(toIdrPayload("not money")).toBeNull();
  });
});

describe("finance period resolution", () => {
  it("defaults the current month to first day..today", () => {
    expect(resolveFinancePeriod("BULAN_INI", "2026-12-06")).toEqual({
      from: "2026-12-01",
      to: "2026-12-06",
    });
  });

  it("covers the whole previous calendar month", () => {
    expect(resolveFinancePeriod("BULAN_LALU", "2026-12-06")).toEqual({
      from: "2026-11-01",
      to: "2026-11-30",
    });
  });

  it("handles year boundaries for the previous month", () => {
    expect(resolveFinancePeriod("BULAN_LALU", "2026-01-10")).toEqual({
      from: "2025-12-01",
      to: "2025-12-31",
    });
  });

  it("formats the local calendar date without timezone drift", () => {
    expect(todayIsoDate(new Date(2026, 11, 6))).toBe("2026-12-06");
  });
});
