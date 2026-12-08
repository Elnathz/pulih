import { describe, expect, it } from "vitest";
import {
  decisionOptionsFor,
  defaultReasonFor,
  dismissalAllowed,
  excerpt,
  formatRemainingHours,
  isSanctionActive,
  reasonLabel,
  type SanctionItem,
} from "./constants";

function makeSanction(partial: Partial<SanctionItem> = {}): SanctionItem {
  return {
    id: "s1",
    userId: "u1",
    username: "samaran",
    action: "SUSPEND",
    reasonCode: "SPAM",
    issuedBy: "m1",
    revokedBy: null,
    startsAt: "2026-12-01T00:00:00.000Z",
    endsAt: "2026-12-02T00:00:00.000Z",
    revokedAt: null,
    createdAt: "2026-12-01T00:00:00.000Z",
    ...partial,
  };
}

describe("moderation constants", () => {
  it("offers only transitions the API accepts for each status", () => {
    expect(decisionOptionsFor("PENDING").map((option) => option.value)).toEqual([
      "APPROVE",
      "HOLD",
      "REJECT",
    ]);
    expect(decisionOptionsFor("APPROVED").map((option) => option.value)).toEqual([
      "REMOVE",
    ]);
    expect(decisionOptionsFor("REJECTED")).toEqual([]);
    expect(decisionOptionsFor("REMOVED")).toEqual([]);
  });

  it("picks a reason that matches the decision", () => {
    expect(defaultReasonFor("APPROVE")).toBe("APPROVED_SAFE");
    expect(defaultReasonFor("HOLD")).toBe("NEEDS_MORE_CONTEXT");
    expect(defaultReasonFor("REJECT")).toBe("POLICY_VIOLATION");
    expect(defaultReasonFor("REMOVE")).toBe("POLICY_VIOLATION");
  });

  it("only allows dismissing an OPEN report", () => {
    expect(dismissalAllowed("OPEN")).toBe(true);
    expect(dismissalAllowed("RESOLVED")).toBe(false);
    expect(dismissalAllowed("DISMISSED")).toBe(false);
  });

  it("treats a sanction as active only inside its window", () => {
    const now = new Date("2026-12-01T12:00:00.000Z").getTime();
    expect(isSanctionActive(makeSanction(), now)).toBe(true);
    expect(
      isSanctionActive(makeSanction({ revokedAt: "2026-12-01T06:00:00.000Z" }), now),
    ).toBe(false);
    expect(
      isSanctionActive(makeSanction({ endsAt: "2026-12-01T06:00:00.000Z" }), now),
    ).toBe(false);
    expect(isSanctionActive(makeSanction({ endsAt: null }), now)).toBe(true);
  });

  it("describes the remaining suspend window in Indonesian", () => {
    const now = new Date("2026-12-01T00:00:00.000Z").getTime();
    expect(formatRemainingHours(null, now)).toBe("tanpa batas");
    expect(formatRemainingHours("2026-12-01T03:00:00.000Z", now)).toBe("3 jam lagi");
    expect(formatRemainingHours("2026-12-03T02:00:00.000Z", now)).toBe(
      "2 hari 2 jam lagi",
    );
    expect(formatRemainingHours("2026-11-30T00:00:00.000Z", now)).toBe(
      "sudah berakhir",
    );
  });

  it("falls back to the raw code for an unknown reason", () => {
    expect(reasonLabel("SPAM")).toBe("Spam");
    expect(reasonLabel(null)).toBe("—");
    expect(reasonLabel("SOMETHING_NEW")).toBe("SOMETHING_NEW");
  });

  it("collapses and caps long bodies", () => {
    expect(excerpt("  satu\n\ndua  ")).toBe("satu dua");
    expect(excerpt("abcdef", 3)).toBe("abc…");
  });
});
