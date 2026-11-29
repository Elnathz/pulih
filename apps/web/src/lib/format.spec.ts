import { describe, expect, it } from "vitest";
import { formatDateId, formatIdr } from "./format";

describe("format utilities", () => {
  it("formats IDR strings and bigints without floating point math", () => {
    expect(formatIdr("20000")).toContain("20.000");
    expect(formatIdr(BigInt(0))).toContain("0");
    expect(formatIdr("5250000")).toContain("5.250.000");
  });

  it("formats YYYY-MM-DD dates in Indonesian locale", () => {
    expect(formatDateId("2026-11-29")).toContain("2026");
    expect(formatDateId("not-a-date")).toBe("not-a-date");
  });
});
