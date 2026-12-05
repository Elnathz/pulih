import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  fromWibInput,
  jobFormSchema,
  toCreatePayload,
  toUpdatePayload,
  toWibInput,
  type JobFormValues,
} from "./partner-schema";

// Freeze only `Date`: the form schema rejects deadlines in the past, so a fixed
// 2027 fixture must not drift into "past" as real time advances.
beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2026-12-05T08:00:00.000Z"));
});

afterEach(() => {
  vi.useRealTimers();
});

const VALID: JobFormValues = {
  title: "Tulis ringkasan artikel",
  description: "Ringkas satu artikel menjadi lima paragraf.",
  instructions: "Gunakan bahasa Indonesia baku dan sertakan sumber.",
  deliverableType: "TEXT",
  acceptanceCriteria: "Lima paragraf, tidak ada tautan judi, ejaan benar.",
  estimatedMinutes: 90,
  rewardIdr: "20000",
  quota: 3,
  deadlineAt: "2027-01-10T17:00",
  revisionLimit: 2,
  paymentCommitment: "Dibayar penuh lewat transfer setelah disetujui.",
  demoOnly: true,
  skillRequirements: [{ skillCode: "WRITING", minLevel: 2 }],
};

describe("partner job schema", () => {
  it("accepts a complete draft", () => {
    expect(jobFormSchema.safeParse(VALID).success).toBe(true);
  });

  it("rejects short titles and non-numeric fees", () => {
    expect(jobFormSchema.safeParse({ ...VALID, title: "abc" }).success).toBe(false);
    expect(
      jobFormSchema.safeParse({ ...VALID, rewardIdr: "20.000" }).success,
    ).toBe(false);
    expect(
      jobFormSchema.safeParse({ ...VALID, rewardIdr: "1234567890123" }).success,
    ).toBe(false);
  });

  it("rejects a deadline in the past", () => {
    expect(
      jobFormSchema.safeParse({ ...VALID, deadlineAt: "2020-01-01T10:00" }).success,
    ).toBe(false);
  });

  it("caps skill requirements at five", () => {
    const six = Array.from({ length: 6 }, (_, index) => ({
      skillCode: `SK${index}`,
      minLevel: 1,
    }));
    expect(
      jobFormSchema.safeParse({ ...VALID, skillRequirements: six }).success,
    ).toBe(false);
  });

  it("maps the WIB datetime-local input to an RFC3339 instant", () => {
    const payload = toCreatePayload(VALID);
    expect(payload.deadlineAt).toBe("2027-01-10T17:00:00+07:00");
    expect(payload.skillRequirements).toEqual([
      { skillCode: "WRITING", minLevel: 2 },
    ]);
  });

  it("sends revision on PATCH and leaves demoOnly out", () => {
    const payload = toUpdatePayload(VALID, 4);
    expect(payload.revision).toBe(4);
    expect("demoOnly" in payload).toBe(false);
    expect(payload.title).toBe(VALID.title);
  });

  it("keeps an empty skill list on PATCH so clearing skills persists", () => {
    const payload = toUpdatePayload({ ...VALID, skillRequirements: [] }, 4);
    expect(payload.skillRequirements).toEqual([]);
  });

  it("round-trips an instant through the WIB helper", () => {
    expect(toWibInput("2027-01-10T10:00:00.000Z")).toBe("2027-01-10T17:00");
    expect(fromWibInput("2027-01-10T17:00")).toBe("2027-01-10T17:00:00+07:00");
  });
});
