import type { components } from "@pulih/contracts";

/**
 * Karya types come from the generated OpenAPI schema so the UI cannot drift
 * from `apps/api/src/modules/karya/karya.dto.ts` (TDD 6.2, WBS 4.5).
 */
export type KaryaJob = components["schemas"]["KaryaJobItemDto"];
export type KaryaSkill = components["schemas"]["SkillItemDto"];
export type UserSkill = components["schemas"]["UserSkillItemDto"];
export type UserSkillSource = UserSkill["source"];
export type UpsertUserSkillInput = components["schemas"]["UpsertUserSkillDto"];
export type JobSkillMatch = components["schemas"]["JobSkillMatchDto"];
export type KaryaJobDeliverableType = KaryaJob["deliverableType"];
export type KaryaJobStatus = KaryaJob["status"];
export type PartnerStatus = components["schemas"]["PartnerSummaryDto"]["status"];
export type PartnerProfile = components["schemas"]["PartnerProfileDto"];
export type CreatePartnerJobInput = components["schemas"]["CreatePartnerJobDto"];
export type UpdatePartnerJobInput = components["schemas"]["UpdatePartnerJobDto"];
export type KaryaReasonCode = components["schemas"]["ClosePartnerJobDto"]["reasonCode"];
export type KaryaAssignment = components["schemas"]["KaryaAssignmentItemDto"];
export type KaryaAssignmentStatus = KaryaAssignment["status"];
export type KaryaAssignmentEvent = components["schemas"]["JobStatusEventDto"];
export type KaryaSubmission = components["schemas"]["JobSubmissionDto"];
export type KaryaSubmissionFile = components["schemas"]["JobSubmissionFileDto"];
export type KaryaReview = components["schemas"]["JobReviewDto"];
export type KaryaReviewDecision = KaryaReview["decision"];
export type KaryaPayment = components["schemas"]["JobPaymentSummaryDto"];
export type KaryaPaymentStatus = KaryaPayment["status"];
export type KaryaDispute = components["schemas"]["JobDisputeItemDto"];
export type KaryaDisputeStatus = KaryaDispute["status"];

/** Hard limits mirrored from `CreatePartnerJobDto`; the API still enforces them. */
export const JOB_LIMITS = {
  titleMin: 5,
  titleMax: 160,
  descriptionMin: 10,
  descriptionMax: 2000,
  instructionsMin: 10,
  instructionsMax: 4000,
  acceptanceCriteriaMin: 10,
  acceptanceCriteriaMax: 2000,
  estimatedMinutesMin: 5,
  estimatedMinutesMax: 10080,
  rewardMaxDigits: 12,
  quotaMin: 1,
  quotaMax: 1000,
  revisionLimitMax: 5,
  paymentCommitmentMin: 5,
  paymentCommitmentMax: 1000,
  skillMax: 5,
} as const;

export const JOB_PAGE_SIZE = 20;

export const SELF_DECLARED_SKILL_LEVELS: ReadonlyArray<{
  level: 1 | 2;
  label: string;
}> = [
  { level: 1, label: "Level 1 — Dasar" },
  { level: 2, label: "Level 2 — Menengah" },
];

export const USER_SKILL_SOURCE_LABELS: Readonly<Record<UserSkillSource, string>> =
  {
    SELF_DECLARED: "Pengakuan awal",
    VERIFIED_WORK: "Terverifikasi dari Karya",
    ADMIN_VERIFIED: "Terverifikasi admin",
  };

/** Non-blocking match summary shown on job cards and details (`D-036`). */
export function formatSkillMatchLabel(
  match: JobSkillMatch,
  variant: "card" | "detail",
): string {
  if (match.eligible) {
    return `Keterampilan cocok (${match.matchedCount}/${match.totalRequired})`;
  }
  const suffix = variant === "card" ? "tetap bisa diambil" : "info non-blokir";
  return `Cocok ${match.matchedCount} dari ${match.totalRequired} keterampilan · ${suffix}`;
}

export const DELIVERABLE_TYPES: ReadonlyArray<{
  value: KaryaJobDeliverableType;
  label: string;
}> = [
  { value: "TEXT", label: "Teks" },
  { value: "FILE", label: "Berkas" },
  { value: "TEXT_AND_FILE", label: "Teks dan berkas" },
  { value: "VIDEO", label: "Video (MP4)" },
];

const DELIVERABLE_LABELS = new Map<KaryaJobDeliverableType, string>(
  DELIVERABLE_TYPES.map((item) => [item.value, item.label]),
);

const JOB_STATUS_LABELS: Readonly<Record<KaryaJobStatus, string>> = {
  DRAFT: "Draf",
  REVIEW: "Menunggu tinjauan",
  OPEN: "Terbuka",
  CLOSED: "Ditutup",
  CANCELLED: "Dibatalkan",
};

const PARTNER_STATUS_LABELS: Readonly<Record<PartnerStatus, string>> = {
  PENDING: "Menunggu verifikasi",
  VERIFIED: "Terverifikasi",
  SUSPENDED: "Ditangguhkan",
};

/** Admin review feedback and partner close reasons share this code list. */
const REASON_LABELS: Readonly<Record<string, string>> = {
  PARTNER_VERIFIED: "Mitra diverifikasi",
  PARTNER_SUSPENDED: "Mitra ditangguhkan",
  FUNDING_VERIFIED: "Pendanaan terverifikasi",
  FUNDING_MISSING: "Pendanaan belum jelas",
  TERMS_INCOMPLETE: "Ketentuan pekerjaan belum lengkap",
  DEADLINE_INVALID: "Tenggat tidak valid",
  POLICY_VIOLATION: "Melanggar ketentuan",
  PARTNER_CLOSED: "Ditutup oleh mitra",
  OTHER: "Alasan lain dari tim Karya",
};

export function deliverableLabel(type: KaryaJobDeliverableType): string {
  return DELIVERABLE_LABELS.get(type) ?? type;
}

export function jobStatusLabel(status: KaryaJobStatus): string {
  return JOB_STATUS_LABELS[status] ?? status;
}

export function partnerStatusLabel(status: PartnerStatus): string {
  return PARTNER_STATUS_LABELS[status] ?? status;
}

export function reasonLabel(code: string | null): string | null {
  if (!code) return null;
  return REASON_LABELS[code] ?? code;
}

/**
 * Renders an integer IDR string (from the API, never a JS float) as `Rp 20.000`
 * by grouping digits, so big rewards stay exact (AGENTS 7.4).
 */
export function formatIdr(value: string): string {
  const digits = value.replace(/\D/g, "");
  if (!digits) return "Rp -";
  return `Rp ${digits.replace(/\B(?=(\d{3})+(?!\d))/g, ".")}`;
}

/** `± 90 menit` under an hour, else `± 2 jam` / `± 1,5 jam`. */
export function formatDuration(minutes: number): string {
  if (minutes < 60) return `± ${minutes} menit`;
  const hours = minutes / 60;
  const rounded = Number.isInteger(hours) ? hours : Math.round(hours * 10) / 10;
  return `± ${String(rounded).replace(".", ",")} jam`;
}

/** `10 Desember 2026, 14.05 WIB`, deterministic on server and client. */
export { formatDateTimeId as formatDeadline } from "@/lib/format";

/** The API decides `isClaimable`; this only explains why a job is not open. */
export function claimBlockedReason(job: KaryaJob, now = Date.now()): string | null {
  if (job.ownedByViewer) {
    return "Ini pekerjaan dari akun mitramu sendiri.";
  }
  if (job.status !== "OPEN") {
    return "Pekerjaan ini belum tayang atau sudah ditutup.";
  }
  if (job.remainingSlots <= 0) {
    return "Kuota pekerjaan ini sudah penuh.";
  }
  if (new Date(job.deadlineAt).getTime() <= now) {
    return "Tenggat pekerjaan ini sudah lewat.";
  }
  if (!job.isClaimable) {
    return "Pekerjaan ini sedang tidak bisa diambil.";
  }
  return null;
}

const ASSIGNMENT_STATUS_LABELS: Readonly<Record<KaryaAssignmentStatus, string>> = {
  ASSIGNED: "Siap dikerjakan",
  IN_PROGRESS: "Dikerjakan",
  SUBMITTED: "Menunggu tinjauan",
  UNDER_REVIEW: "Sedang ditinjau",
  REVISION_REQUESTED: "Perlu revisi",
  APPROVED: "Disetujui",
  AWAITING_PAYMENT: "Menunggu pembayaran",
  PROOF_SUBMITTED: "Bukti bayar dikirim",
  PAID: "Sudah dibayar",
  DISPUTED: "Sengketa",
  EXPIRED: "Kedaluwarsa",
  CANCELLED: "Dibatalkan",
};

/** Assignment flow order, used for filters and status summaries. */
export const ASSIGNMENT_STATUSES: readonly KaryaAssignmentStatus[] = [
  "ASSIGNED",
  "IN_PROGRESS",
  "SUBMITTED",
  "UNDER_REVIEW",
  "REVISION_REQUESTED",
  "APPROVED",
  "AWAITING_PAYMENT",
  "PROOF_SUBMITTED",
  "PAID",
  "DISPUTED",
  "EXPIRED",
  "CANCELLED",
];

const PAYMENT_STATUS_LABELS: Readonly<Record<KaryaPaymentStatus, string>> = {
  AWAITING: "Menunggu bukti bayar",
  PROOF_SUBMITTED: "Menunggu konfirmasi pekerja",
  CONFIRMED: "Dikonfirmasi pekerja",
  DISPUTED: "Dalam sengketa",
};

const DISPUTE_STATUS_LABELS: Readonly<Record<KaryaDisputeStatus, string>> = {
  OPEN: "Terbuka",
  RESOLVED: "Selesai",
};

const REVIEW_DECISION_LABELS: Readonly<Record<KaryaReviewDecision, string>> = {
  APPROVE: "Disetujui",
  REVISE: "Diminta revisi",
  REJECT: "Ditolak",
};

export function assignmentStatusLabel(status: KaryaAssignmentStatus): string {
  return ASSIGNMENT_STATUS_LABELS[status] ?? status;
}

export function paymentStatusLabel(status: KaryaPaymentStatus): string {
  return PAYMENT_STATUS_LABELS[status] ?? status;
}

export function disputeStatusLabel(status: KaryaDisputeStatus): string {
  return DISPUTE_STATUS_LABELS[status] ?? status;
}

export function reviewDecisionLabel(decision: KaryaReviewDecision): string {
  return REVIEW_DECISION_LABELS[decision] ?? decision;
}

/** Hard limits mirrored from `karya-rules.ts`; the API still enforces them (`D-029`). */
export const SUBMISSION_MAX_BYTES = 10_485_760;
export const PAYMENT_PROOF_MAX_BYTES = 5_242_880;
export const SUBMISSION_MAX_FILES = 5;
export const SUBMISSION_MIMES: readonly string[] = [
  "application/pdf",
  "image/png",
  "image/jpeg",
  "text/plain",
  "text/csv",
];
export const VIDEO_SUBMISSION_MIME = "video/mp4";
export const PAYMENT_PROOF_MIMES: readonly string[] = [
  "application/pdf",
  "image/png",
  "image/jpeg",
];

const SUBMITTABLE_STATUSES: readonly KaryaAssignmentStatus[] = [
  "ASSIGNED",
  "IN_PROGRESS",
  "REVISION_REQUESTED",
];
const DISPUTABLE_STATUSES: readonly KaryaAssignmentStatus[] = [
  "SUBMITTED",
  "UNDER_REVIEW",
  "REVISION_REQUESTED",
  "AWAITING_PAYMENT",
  "PROOF_SUBMITTED",
];

/** Newest submission first, matching the API order (`version desc`). */
export function latestSubmission(
  assignment: KaryaAssignment,
): KaryaSubmission | null {
  return assignment.submissions?.[0] ?? null;
}

export function canStartAssignment(assignment: KaryaAssignment): boolean {
  return assignment.status === "ASSIGNED";
}

export function canSubmitAssignment(assignment: KaryaAssignment): boolean {
  return SUBMITTABLE_STATUSES.includes(assignment.status);
}

/** A partner may review only the latest submission, and only once. */
export function canReviewAssignment(assignment: KaryaAssignment): boolean {
  if (assignment.status !== "SUBMITTED" && assignment.status !== "UNDER_REVIEW") {
    return false;
  }
  const latest = latestSubmission(assignment);
  return Boolean(latest) && !latest?.review;
}

/**
 * `REVISE` needs leftover revisions and must happen before the deadline; the
 * API returns `422` regardless, this only prevents a pointless click.
 */
export function canRequestRevision(
  assignment: KaryaAssignment,
  now = Date.now(),
): boolean {
  const latest = latestSubmission(assignment);
  if (!latest || latest.review) return false;
  if (assignment.revisionsUsed >= assignment.revisionLimitSnapshot) return false;
  return new Date(assignment.deadlineSnapshot).getTime() > now;
}

export function canDisputeAssignment(assignment: KaryaAssignment): boolean {
  if (!DISPUTABLE_STATUSES.includes(assignment.status)) return false;
  return !(assignment.disputes ?? []).some((item) => item.status === "OPEN");
}

export function canSubmitPaymentProof(assignment: KaryaAssignment): boolean {
  return (
    assignment.status === "AWAITING_PAYMENT" &&
    assignment.payment?.status === "AWAITING"
  );
}

export function canConfirmPayment(assignment: KaryaAssignment): boolean {
  return (
    assignment.status === "PROOF_SUBMITTED" &&
    assignment.payment?.status === "PROOF_SUBMITTED"
  );
}

export function partnerOrganizationName(partner: { displayName: string; demoOnly?: boolean }): string {
  return partner.demoOnly === false ? partner.displayName : partner.displayName.replace(/\s+\(Sandbox\)$/i, "");
}
