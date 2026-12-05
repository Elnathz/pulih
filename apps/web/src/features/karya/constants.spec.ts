import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  claimBlockedReason,
  deliverableLabel,
  formatDuration,
  formatIdr,
  jobStatusLabel,
  partnerStatusLabel,
  reasonLabel,
  type KaryaJob,
} from "./constants";

/**
 * Freeze only `Date` so deadline checks stay deterministic past 31 Dec 2026.
 * Timers are left real so `waitFor` (component specs) keeps working.
 */
beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2026-12-05T08:00:00.000Z"));
});

afterEach(() => {
  vi.useRealTimers();
});


function makeJob(partial: Partial<KaryaJob> = {}): KaryaJob {
  return {
    id: "22222222-2222-4222-8222-222222222222",
    partnerId: "33333333-3333-4333-8333-333333333333",
    partner: {
      id: "33333333-3333-4333-8333-333333333333",
      displayName: "Mitra Uji",
      demoOnly: true,
      status: "VERIFIED",
      verifiedAt: "2026-12-01T00:00:00.000Z",
    },
    title: "Tulis ringkasan artikel",
    description: "Deskripsi pekerjaan contoh.",
    instructions: "Ikuti instruksi ini.",
    deliverableType: "TEXT",
    acceptanceCriteria: "Kriteria contoh.",
    estimatedMinutes: 90,
    rewardIdr: "20000",
    quota: 3,
    claimedCount: 1,
    remainingSlots: 2,
    deadlineAt: "2026-12-31T00:00:00.000Z",
    revisionLimit: 2,
    paymentCommitment: "Dibayar penuh setelah kiriman disetujui.",
    fundingStatus: "SANDBOX_FUNDED",
    fundingLabel: "Dana sandbox",
    status: "OPEN",
    demoOnly: true,
    isClaimable: true,
    nonEscrowNotice: "Bukan escrow.",
    revision: 0,
    reviewReasonCode: null,
    reviewNote: null,
    skills: [],
    createdAt: "2026-12-01T00:00:00.000Z",
    updatedAt: "2026-12-01T00:00:00.000Z",
    ...partial,
  };
}

describe("karya constants", () => {
  it("groups integer IDR digits without going through a float", () => {
    expect(formatIdr("20000")).toBe("Rp 20.000");
    expect(formatIdr("999999999999")).toBe("Rp 999.999.999.999");
    expect(formatIdr("0")).toBe("Rp 0");
    expect(formatIdr("")).toBe("Rp -");
  });

  it("formats durations in minutes and hours", () => {
    expect(formatDuration(45)).toBe("± 45 menit");
    expect(formatDuration(120)).toBe("± 2 jam");
    expect(formatDuration(90)).toBe("± 1,5 jam");
  });

  it("maps enums to Indonesian labels with a raw fallback", () => {
    expect(deliverableLabel("TEXT_AND_FILE")).toBe("Teks dan berkas");
    expect(jobStatusLabel("DRAFT")).toBe("Draf");
    expect(partnerStatusLabel("PENDING")).toBe("Menunggu verifikasi");
    expect(reasonLabel("FUNDING_MISSING")).toBe("Pendanaan belum jelas");
    expect(reasonLabel(null)).toBeNull();
  });

  it("explains why a claim is blocked", () => {
    expect(claimBlockedReason(makeJob())).toBeNull();
    expect(claimBlockedReason(makeJob({ status: "DRAFT" }))).toMatch(/belum tayang/);
    expect(claimBlockedReason(makeJob({ remainingSlots: 0 }))).toMatch(/penuh/);
    expect(
      claimBlockedReason(makeJob({ deadlineAt: "2020-01-01T00:00:00.000Z" })),
    ).toMatch(/lewat/);
    expect(claimBlockedReason(makeJob({ isClaimable: false }))).toMatch(
      /sedang tidak bisa diambil/,
    );
  });
});
