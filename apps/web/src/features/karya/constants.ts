import type { components } from "@pulih/contracts";

/**
 * Karya types come from the generated OpenAPI schema so the UI cannot drift
 * from `apps/api/src/modules/karya/karya.dto.ts` (TDD 6.2, WBS 4.5).
 */
export type KaryaJob = components["schemas"]["KaryaJobItemDto"];
export type KaryaSkill = components["schemas"]["SkillItemDto"];
export type KaryaJobDeliverableType = KaryaJob["deliverableType"];
export type KaryaJobStatus = KaryaJob["status"];
export type PartnerStatus = components["schemas"]["PartnerSummaryDto"]["status"];
export type PartnerProfile = components["schemas"]["PartnerProfileDto"];
export type CreatePartnerJobInput = components["schemas"]["CreatePartnerJobDto"];
export type UpdatePartnerJobInput = components["schemas"]["UpdatePartnerJobDto"];
export type KaryaReasonCode = components["schemas"]["ClosePartnerJobDto"]["reasonCode"];
export type KaryaAssignment = components["schemas"]["KaryaAssignmentItemDto"];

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

export const DELIVERABLE_TYPES: ReadonlyArray<{
  value: KaryaJobDeliverableType;
  label: string;
}> = [
  { value: "TEXT", label: "Teks" },
  { value: "FILE", label: "Berkas" },
  { value: "TEXT_AND_FILE", label: "Teks dan berkas" },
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

const dateTimeFormatter = new Intl.DateTimeFormat("id-ID", {
  day: "numeric",
  month: "long",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  // Pinned so server and client render the same string (no hydration drift).
  timeZone: "Asia/Jakarta",
});

/** `10 Desember 2026, 14.05 WIB`, deterministic on server and client. */
export function formatDeadline(value: string): string {
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return value;
  return dateTimeFormatter.format(parsed);
}

/** The API decides `isClaimable`; this only explains why a job is not open. */
export function claimBlockedReason(job: KaryaJob, now = Date.now()): string | null {
  if (job.status !== "OPEN") {
    return "Pekerjaan ini belum tayang atau sudah ditutup.";
  }
  if (job.remainingSlots <= 0) {
    return "Kuota pekerjaan ini sudah penuh.";
  }
  if (new Date(job.deadlineAt).getTime() <= now) {
    return "Tenggat pekerjaan ini sudah lewat.";
  }
  return null;
}
