import type { components } from "@pulih/contracts";

/**
 * Admin panel types come from the generated OpenAPI schema so the UI cannot
 * drift from `apps/api/src/modules/karya/karya.dto.ts` and the education
 * editorial DTOs (TDD 6.2, WBS 3.4.2).
 */
export type PartnerProfile = components["schemas"]["PartnerProfileDto"];
export type PartnerStatus = PartnerProfile["status"];
export type PartnerDecision = components["schemas"]["AdminPartnerDecisionDto"]["decision"];
export type KaryaJob = components["schemas"]["KaryaJobItemDto"];
export type JobStatus = KaryaJob["status"];
export type JobFundingStatus = KaryaJob["fundingStatus"];
export type AdminJobDecision =
  components["schemas"]["AdminJobDecisionDto"]["decision"];
export type KaryaReasonCode =
  components["schemas"]["AdminPartnerDecisionDto"]["reasonCode"];
export type AdminDispute = components["schemas"]["AdminDisputeItemDto"];
export type DisputeStatus = AdminDispute["status"];
export type DisputeTargetStatus =
  components["schemas"]["ResolveDisputeDto"]["targetStatus"];
export type ArticleCategory = components["schemas"]["ArticleCategoryDto"];
export type EditorialArticle =
  components["schemas"]["EditorialArticleSummaryDto"];
export type EditorialArticleDetail =
  components["schemas"]["EditorialArticleWithHistoryDto"];
export type ArticleStatus = EditorialArticle["status"];
export type ArticleKind = EditorialArticle["kind"];
export type ArticleSource = components["schemas"]["ArticleSourceDto"];

export const ADMIN_PAGE_SIZE = 20;
export const ARTICLE_BODY_MAX_LENGTH = 20000;
export const ARTICLE_SUMMARY_MAX_LENGTH = 400;
export const ARTICLE_TITLE_MAX_LENGTH = 160;
export const ARTICLE_REASON_MAX_LENGTH = 300;
export const JOB_NOTE_MAX_LENGTH = 500;
export const DISPUTE_RESOLUTION_MIN_LENGTH = 10;
export const DISPUTE_RESOLUTION_MAX_LENGTH = 2000;

export const PARTNER_STATUS_LABELS: Readonly<Record<string, string>> = {
  PENDING: "Menunggu verifikasi",
  VERIFIED: "Terverifikasi",
  SUSPENDED: "Disuspend",
};

export const JOB_STATUS_LABELS: Readonly<Record<string, string>> = {
  DRAFT: "Draf",
  REVIEW: "Menunggu tinjauan",
  OPEN: "Dibuka",
  CLOSED: "Ditutup",
  CANCELLED: "Dibatalkan",
};

export const FUNDING_STATUS_LABELS: Readonly<Record<string, string>> = {
  UNFUNDED: "Belum ada pendanaan",
  SANDBOX_FUNDED: "Tanpa pembayaran nyata",
  CONFIRMED: "Pendanaan terkonfirmasi",
};

export const DISPUTE_STATUS_LABELS: Readonly<Record<string, string>> = {
  OPEN: "Terbuka",
  RESOLVED: "Selesai",
};

/** Assignment status (`KaryaAssignmentItemDto["status"]`), used in dispute rows. */
export const ASSIGNMENT_STATUS_LABELS: Readonly<Record<string, string>> = {
  ASSIGNED: "Ditugaskan",
  IN_PROGRESS: "Dikerjakan",
  SUBMITTED: "Hasil dikirim",
  UNDER_REVIEW: "Ditinjau mitra",
  REVISION_REQUESTED: "Perlu revisi",
  APPROVED: "Disetujui",
  AWAITING_PAYMENT: "Menunggu pembayaran",
  PROOF_SUBMITTED: "Bukti bayar dikirim",
  PAID: "Sudah dibayar",
  DISPUTED: "Dalam sengketa",
  EXPIRED: "Kedaluwarsa",
  CANCELLED: "Dibatalkan",
};

export const ARTICLE_STATUS_LABELS: Readonly<Record<string, string>> = {
  DRAFT: "Draf",
  PENDING_REVIEW: "Menunggu tinjauan",
  REVISION_REQUIRED: "Perlu revisi",
  REJECTED: "Ditolak",
  PUBLISHED: "Tayang",
  ARCHIVED: "Diarsipkan",
};

export const ARTICLE_KIND_LABELS: Readonly<Record<string, string>> = {
  INTERNAL: "Internal",
  EXTERNAL: "Eksternal",
};

export const KARYA_REASONS: ReadonlyArray<{
  value: KaryaReasonCode;
  label: string;
}> = [
  { value: "PARTNER_VERIFIED", label: "Mitra terverifikasi" },
  { value: "PARTNER_SUSPENDED", label: "Mitra disuspend" },
  { value: "FUNDING_VERIFIED", label: "Pendanaan terverifikasi" },
  { value: "FUNDING_MISSING", label: "Pendanaan belum ada" },
  { value: "TERMS_INCOMPLETE", label: "Ketentuan belum lengkap" },
  { value: "DEADLINE_INVALID", label: "Tenggat tidak valid" },
  { value: "POLICY_VIOLATION", label: "Melanggar ketentuan" },
  { value: "PARTNER_CLOSED", label: "Ditutup mitra" },
  { value: "OTHER", label: "Lainnya" },
];

const KARYA_REASON_LABELS = new Map<string, string>(
  KARYA_REASONS.map((item) => [item.value, item.label]),
);

export function karyaReasonLabel(code: string | null | undefined): string {
  if (!code) return "—";
  return KARYA_REASON_LABELS.get(code) ?? code;
}

export function partnerStatusLabel(status: string): string {
  return PARTNER_STATUS_LABELS[status] ?? status;
}

export function jobStatusLabel(status: string): string {
  return JOB_STATUS_LABELS[status] ?? status;
}

export function fundingStatusLabel(status: string): string {
  return FUNDING_STATUS_LABELS[status] ?? status;
}

export function disputeStatusLabel(status: string): string {
  return DISPUTE_STATUS_LABELS[status] ?? status;
}

export function assignmentStatusLabel(status: string): string {
  return ASSIGNMENT_STATUS_LABELS[status] ?? status;
}

export function articleStatusLabel(status: string): string {
  return ARTICLE_STATUS_LABELS[status] ?? status;
}

export function articleKindLabel(kind: string): string {
  return ARTICLE_KIND_LABELS[kind] ?? kind;
}

export const PARTNER_STATUS_OPTIONS: ReadonlyArray<{
  value: string;
  label: string;
}> = [
  { value: "", label: "Semua status" },
  { value: "PENDING", label: "Menunggu verifikasi" },
  { value: "VERIFIED", label: "Terverifikasi" },
  { value: "SUSPENDED", label: "Disuspend" },
];

export const JOB_STATUS_OPTIONS: ReadonlyArray<{ value: string; label: string }> = [
  { value: "REVIEW", label: "Menunggu tinjauan" },
  { value: "DRAFT", label: "Draf" },
  { value: "OPEN", label: "Dibuka" },
  { value: "CLOSED", label: "Ditutup" },
  { value: "CANCELLED", label: "Dibatalkan" },
];

export const DISPUTE_STATUS_OPTIONS: ReadonlyArray<{
  value: string;
  label: string;
}> = [
  { value: "OPEN", label: "Terbuka" },
  { value: "RESOLVED", label: "Selesai" },
];

export const ARTICLE_STATUS_OPTIONS: ReadonlyArray<{
  value: string;
  label: string;
}> = [
  { value: "", label: "Semua status" },
  { value: "DRAFT", label: "Draf" },
  { value: "PENDING_REVIEW", label: "Menunggu tinjauan" },
  { value: "REVISION_REQUIRED", label: "Perlu revisi" },
  { value: "REJECTED", label: "Ditolak" },
  { value: "PUBLISHED", label: "Tayang" },
  { value: "ARCHIVED", label: "Diarsipkan" },
];

export const FUNDING_OPTIONS: ReadonlyArray<{
  value: JobFundingStatus;
  label: string;
}> = [
  { value: "SANDBOX_FUNDED", label: "Tanpa pembayaran nyata" },
  { value: "CONFIRMED", label: "Pendanaan terkonfirmasi" },
];

export const DISPUTE_TARGET_OPTIONS: ReadonlyArray<{
  value: DisputeTargetStatus;
  label: string;
}> = [
  { value: "PREVIOUS", label: "Kembalikan ke status sebelumnya" },
  { value: "AWAITING_PAYMENT", label: "Lanjut ke menunggu pembayaran" },
  { value: "CANCELLED", label: "Batalkan penugasan" },
];

/** Only a DRAFT or REVISION_REQUIRED article can be edited or resubmitted. */
export function articleEditable(status: string): boolean {
  return status === "DRAFT" || status === "REVISION_REQUIRED";
}

/** A moderator/editor cannot publish guidance that still needs clinical review. */
export function articlePublishable(article: {
  status: string;
  requiresClinicalReview: boolean;
  sources: readonly unknown[];
}): boolean {
  return (
    article.status === "PENDING_REVIEW" &&
    !article.requiresClinicalReview &&
    article.sources.length > 0
  );
}

/** Slugs the API accepts: lowercase alphanumeric words joined by single dashes. */
export function isValidSlug(value: string): boolean {
  return /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value);
}

/** The API rejects `<`, `>` and bare URLs in article text. */
export function articleTextHasUnsupportedMarkup(value: string): boolean {
  return /[<>]|(?:https?:\/\/|www\.|\]\s*\(|\]\s*:\s*)/i.test(value);
}

/** Plain-text preview with a hard cap so a long body cannot blow up a row. */
export function excerpt(value: string | null | undefined, max = 240): string {
  if (!value) return "";
  const collapsed = value.replace(/\s+/g, " ").trim();
  return collapsed.length <= max ? collapsed : `${collapsed.slice(0, max)}…`;
}