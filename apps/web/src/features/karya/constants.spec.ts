import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  assignmentStatusLabel,
  canConfirmPayment,
  canDisputeAssignment,
  canRequestRevision,
  canReviewAssignment,
  canStartAssignment,
  canSubmitAssignment,
  canSubmitPaymentProof,
  claimBlockedReason,
  deliverableLabel,
  disputeStatusLabel,
  formatDuration,
  formatIdr,
  jobStatusLabel,
  latestSubmission,
  partnerStatusLabel,
  paymentStatusLabel,
  reasonLabel,
  reviewDecisionLabel,
  type KaryaJob,
} from "./constants";
import { makeAssignment } from "@/test/karya-fixture";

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

  it("labels assignment, payment, dispute, and review states", () => {
    expect(assignmentStatusLabel("REVISION_REQUESTED")).toBe("Perlu revisi");
    expect(assignmentStatusLabel("PAID")).toBe("Sudah dibayar");
    expect(paymentStatusLabel("PROOF_SUBMITTED")).toBe(
      "Menunggu konfirmasi pekerja",
    );
    expect(disputeStatusLabel("RESOLVED")).toBe("Selesai");
    expect(reviewDecisionLabel("REVISE")).toBe("Diminta revisi");
  });

  it("gates assignment actions on snapshot status", () => {
    const assigned = makeAssignment();
    expect(canStartAssignment(assigned)).toBe(true);
    expect(canSubmitAssignment(assigned)).toBe(true);
    expect(canReviewAssignment(assigned)).toBe(false);

    expect(canStartAssignment(makeAssignment({ status: "IN_PROGRESS" }))).toBe(
      false,
    );
    expect(canSubmitAssignment(makeAssignment({ status: "SUBMITTED" }))).toBe(
      false,
    );
    expect(canDisputeAssignment(makeAssignment({ status: "SUBMITTED" }))).toBe(
      true,
    );
    expect(
      canDisputeAssignment(makeAssignment({ status: "ASSIGNED" })),
    ).toBe(false);
  });

  it("reads the newest submission and blocks review once it is reviewed", () => {
    const submitted = makeAssignment({
      status: "SUBMITTED",
      submissions: [
        {
          id: "sub-2",
          version: 2,
          textBody: "versi dua",
          submittedAt: "2026-12-04T00:00:00.000Z",
          files: [],
          review: null,
        },
        {
          id: "sub-1",
          version: 1,
          textBody: "versi satu",
          submittedAt: "2026-12-03T00:00:00.000Z",
          files: [],
          review: null,
        },
      ],
    });
    expect(latestSubmission(submitted)?.version).toBe(2);
    expect(canReviewAssignment(submitted)).toBe(true);

    const reviewed = makeAssignment({
      ...submitted,
      submissions: submitted.submissions!.map((item) => ({
        ...item,
        review: {
          id: "rev-1",
          reviewerId: "partner-1",
          decision: "REVISE" as const,
          reason: "Perbaiki bagian penutup.",
          createdAt: "2026-12-04T00:00:00.000Z",
        },
      })),
    });
    expect(canReviewAssignment(reviewed)).toBe(false);
  });

  it("stops revisions when the budget or deadline is spent", () => {
    const submission = {
      id: "sub-1",
      version: 1,
      textBody: "hasil",
      submittedAt: "2026-12-04T00:00:00.000Z",
      files: [],
      review: null,
    };
    const base = makeAssignment({
      status: "SUBMITTED",
      submissions: [submission],
    });
    expect(canRequestRevision(base)).toBe(true);
    expect(
      canRequestRevision(makeAssignment({ ...base, revisionsUsed: 2 })),
    ).toBe(false);
    expect(
      canRequestRevision(
        makeAssignment({ ...base, deadlineSnapshot: "2020-01-01T00:00:00.000Z" }),
      ),
    ).toBe(false);
  });

  it("gates payment proof and confirmation on payment status", () => {
    const awaiting = makeAssignment({
      status: "AWAITING_PAYMENT",
      payment: {
        id: "pay-1",
        amountIdr: "20000",
        status: "AWAITING",
        proofObjectKey: null,
        paidClaimedAt: null,
        confirmedAt: null,
        createdAt: "2026-12-04T00:00:00.000Z",
        updatedAt: "2026-12-04T00:00:00.000Z",
      },
    });
    expect(canSubmitPaymentProof(awaiting)).toBe(true);
    expect(canConfirmPayment(awaiting)).toBe(false);

    const proofSent = makeAssignment({
      ...awaiting,
      status: "PROOF_SUBMITTED",
      payment: { ...awaiting.payment!, status: "PROOF_SUBMITTED" },
    });
    expect(canConfirmPayment(proofSent)).toBe(true);
  });
});
