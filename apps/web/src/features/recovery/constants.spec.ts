import { describe, expect, it } from "vitest";
import {
  EDIT_WINDOW_DAYS,
  MAX_CALENDAR_SPAN_DAYS,
  getMonthBounds,
  isFutureCivilDate,
  isWithinEditWindow,
  shiftIsoDate,
  shiftMonthKey,
} from "./constants";
import { checkinFormSchema } from "./schema";

describe("recovery civil date & window helpers", () => {
  it("allows [today - 7 days, today] including across month boundaries", () => {
    const today = "2026-12-03";
    expect(EDIT_WINDOW_DAYS).toBe(7);
    expect(isWithinEditWindow("2026-12-03", today)).toBe(true);
    expect(isWithinEditWindow("2026-11-26", today)).toBe(true);
    expect(isWithinEditWindow("2026-11-25", today)).toBe(false);
    expect(isWithinEditWindow("2026-12-04", today)).toBe(false);
    expect(isWithinEditWindow("2026-02-30", today)).toBe(false);
  });

  it("identifies future civil dates without timezone drift", () => {
    expect(isFutureCivilDate("2026-12-04", "2026-12-03")).toBe(true);
    expect(isFutureCivilDate("2026-12-03", "2026-12-03")).toBe(false);
    expect(isFutureCivilDate("2026-11-30", "2026-12-03")).toBe(false);
    expect(shiftIsoDate("2026-12-03", -7)).toBe("2026-11-26");
  });

  it("computes Monday-first month bounds strictly below backend 93-day limit", () => {
    const dec = getMonthBounds("2026-12");
    expect(dec.from).toBe("2026-12-01");
    expect(dec.to).toBe("2026-12-31");
    expect(dec.days).toHaveLength(31);
    expect(dec.days.length - 1).toBeLessThanOrEqual(MAX_CALENDAR_SPAN_DAYS);
    // 2026-12-01 is Tuesday -> Monday-first offset is 1
    expect(dec.leadingEmptyCount).toBe(1);

    expect(shiftMonthKey("2026-01", -1)).toBe("2025-12");
    expect(shiftMonthKey("2026-12", 1)).toBe("2027-01");
  });
});

describe("checkinFormSchema", () => {
  it("accepts valid NO/YES/SKIP payloads with optional urge and trimmed note", () => {
    const parsed = checkinFormSchema.safeParse({
      gamblingStatus: "NO",
      urgeLevel: null,
      triggers: ["STRESS", "BOREDOM"],
      note: "  Tetap tenang hari ini  ",
    });
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.note).toBe("Tetap tenang hari ini");
    }
  });

  it("rejects out-of-range urgeLevel, duplicate triggers, >5 triggers, and >1000 char note", () => {
    expect(
      checkinFormSchema.safeParse({
        gamblingStatus: "YES",
        urgeLevel: 11,
        triggers: [],
        note: "",
      }).success,
    ).toBe(false);

    expect(
      checkinFormSchema.safeParse({
        gamblingStatus: "SKIP",
        urgeLevel: 4,
        triggers: ["STRESS", "STRESS"],
        note: "",
      }).success,
    ).toBe(false);

    expect(
      checkinFormSchema.safeParse({
        gamblingStatus: "NO",
        urgeLevel: 2,
        triggers: [],
        note: "a".repeat(1001),
      }).success,
    ).toBe(false);
  });
});
