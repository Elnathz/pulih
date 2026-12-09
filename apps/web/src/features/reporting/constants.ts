import type { components } from "@pulih/contracts";

/**
 * F08 reporting types come from the generated OpenAPI schema so the panels
 * cannot drift from `apps/api/src/modules/reporting/reporting.dto.ts`
 * (TDD 6.2, `D-035`). Local aliases stand in until `packages/contracts`
 * exports them; swap these for the shared aliases when they land.
 */
export type CreateGamblingReportRequest = components["schemas"]["CreateGamblingReportDto"];
export type GamblingReportCategory = CreateGamblingReportRequest["category"];
export type GamblingReportDetail =
  components["schemas"]["GamblingReportDetailDto"];
/**
 * Creation response only: it is the sole payload that carries
 * `guestTrackingToken`, and only on the first successful call.
 */
export type CreateGamblingReportResult =
  components["schemas"]["CreateGamblingReportResultDto"];
export type GamblingReportStatus = GamblingReportDetail["status"];
export type GamblingReportSummary =
  components["schemas"]["GamblingReportSummaryItemDto"];
export type ModerationGamblingReport =
  components["schemas"]["ModerationGamblingReportItemDto"];
export type TransitionGamblingReportRequest =
  components["schemas"]["TransitionGamblingReportDto"];
export type ReportEvidenceInput =
  components["schemas"]["ReportEvidenceInputDto"];
export type ReportSignedUpload = components["schemas"]["ReportSignedUploadDto"];
export type ReportSignedDownload =
  components["schemas"]["ReportSignedDownloadDto"];
export type GamblingReportChannel = NonNullable<
  TransitionGamblingReportRequest["forwardingChannel"]
>;

/** API caps `limit` at 50 with 20 as the default (TDD 6.2). */
export const REPORT_PAGE_SIZE = 20;
export const REPORT_QUEUE_PAGE_SIZE = 20;
export const MAX_LIST_LIMIT = 50;

/** Evidence limits mirrored from the API DTO; the API still decides access. */
export const REPORT_EVIDENCE_MAX_BYTES = 5_242_880;
export const REPORT_EVIDENCE_MAX_ITEMS = 3;
export const REPORT_EVIDENCE_MIMES: readonly string[] = [
  "application/pdf",
  "image/jpeg",
  "image/png",
];
const REPORT_EVIDENCE_FORMAT_HINT = "PDF, JPEG, atau PNG";

/** Minimum length the API accepts for `target` (3) and `platform` (2). */
export const TARGET_MIN_LENGTH = 3;
export const TARGET_MAX_LENGTH = 500;
export const PLATFORM_MIN_LENGTH = 2;
export const PLATFORM_MAX_LENGTH = 80;
export const DESCRIPTION_MAX_LENGTH = 2000;
export const OFFICIAL_REFERENCE_MAX_LENGTH = 200;
export const TRANSITION_NOTE_MAX_LENGTH = 500;

/**
 * UX-only pre-check before spending an upload. The API re-validates MIME, size,
 * and the stored object itself; this never decides access.
 */
export function reportEvidenceValidationError(file: File): string | null {
  if (!REPORT_EVIDENCE_MIMES.includes(file.type.toLowerCase())) {
    return `Jenis berkas tidak didukung. Pakai ${REPORT_EVIDENCE_FORMAT_HINT}.`;
  }
  if (file.size < 1) {
    return "Berkas kosong, pilih berkas lain.";
  }
  if (file.size > REPORT_EVIDENCE_MAX_BYTES) {
    return `Berkas melebihi batas ${Math.round(
      REPORT_EVIDENCE_MAX_BYTES / 1_048_576,
    )} MiB.`;
  }
  return null;
}

export const REPORT_CATEGORIES: ReadonlyArray<{
  id: GamblingReportCategory;
  label: string;
  hint: string;
}> = [
  {
    id: "SITE_URL",
    label: "Situs atau tautan",
    hint: "Alamat situs yang menawarkan judi.",
  },
  {
    id: "SOCIAL_ACCOUNT",
    label: "Akun media sosial",
    hint: "Akun yang mempromosikan judi.",
  },
  {
    id: "PROMO_CONTENT",
    label: "Konten promosi",
    hint: "Unggahan atau pesan yang mengajak berjudi.",
  },
  {
    id: "BANK_OR_EWALLET_ACCOUNT",
    label: "Rekening atau e-wallet",
    hint: "Nomor rekening yang dipakai untuk setoran.",
  },
];

export const REPORT_STATUS_LABELS: Readonly<Record<GamblingReportStatus, string>> = {
  SUBMITTED: "Terkirim",
  UNDER_REVIEW: "Sedang ditinjau",
  NEEDS_INFO: "Butuh keterangan tambahan",
  READY_TO_REPORT: "Siap diteruskan",
  FORWARDED: "Sudah diteruskan",
  EXTERNAL_UPDATE: "Ada kabar dari kanal resmi",
  REJECTED: "Tidak dilanjutkan",
};

export const REPORT_STATUS_ORDER: readonly GamblingReportStatus[] = [
  "SUBMITTED",
  "UNDER_REVIEW",
  "NEEDS_INFO",
  "READY_TO_REPORT",
  "FORWARDED",
  "EXTERNAL_UPDATE",
  "REJECTED",
];

/**
 * Valid transitions per status mirrored from `reporting-rules.ts`
 * (`ALLOWED_TRANSITIONS`) so the moderator dialog cannot submit a guaranteed 422.
 */
export const ALLOWED_REPORT_TRANSITIONS: Readonly<
  Record<GamblingReportStatus, readonly GamblingReportStatus[]>
> = {
  SUBMITTED: ["UNDER_REVIEW", "NEEDS_INFO", "REJECTED"],
  UNDER_REVIEW: ["NEEDS_INFO", "READY_TO_REPORT", "REJECTED"],
  NEEDS_INFO: ["UNDER_REVIEW", "READY_TO_REPORT", "REJECTED"],
  READY_TO_REPORT: ["FORWARDED", "REJECTED"],
  FORWARDED: ["EXTERNAL_UPDATE"],
  EXTERNAL_UPDATE: [],
  REJECTED: [],
};

export const FORWARDING_CHANNELS: ReadonlyArray<{
  code: GamblingReportChannel;
  label: string;
}> = [
  { code: "ADUAN_KONTEN", label: "Aduan Konten (Komdigi)" },
  { code: "CEK_REKENING", label: "CekRekening (Komdigi)" },
  { code: "SELF_REPORTED_OFFICIAL", label: "Dilaporkan langsung ke kanal resmi" },
];

/** Targets shown as plain text; the server already defanged the value. */
export const NON_CLICK_NOTICE =
  "Tautan dan rekening ditampilkan sebagai teks biasa supaya tidak bisa diklik.";

export const GUEST_TOKEN_STORAGE_KEY = "pulih.report.guest-token";
/** Last report a guest submitted, so the status page can prefill the id. */
export const LAST_REPORT_ID_STORAGE_KEY = "pulih.report.last-id";
