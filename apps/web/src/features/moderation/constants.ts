import type { components } from "@pulih/contracts";

/**
 * Moderation Center types come from the generated OpenAPI schema so the panel
 * cannot drift from `apps/api/src/modules/moderation/moderation.dto.ts`
 * (TDD 6.2, WBS 3.4.1).
 */
export type ModerationQueueItem =
  components["schemas"]["ModerationQueueItemDto"];
export type ModerationQueueScope = ModerationQueueItem["scope"];
export type ModerationDecision =
  components["schemas"]["ModerationDecisionDto"]["decision"];
export type ModerationTargetType =
  components["schemas"]["ModerationDecisionDto"]["targetType"];
export type ModerationReasonCode =
  components["schemas"]["ModerationDecisionDto"]["reasonCode"];
export type SanctionItem = components["schemas"]["SanctionItemDto"];
export type SanctionAction = SanctionItem["action"];
export type CommunityWriteFlag = components["schemas"]["CommunityWriteFlagDto"];
export type ModerationAuditItem =
  components["schemas"]["ModerationAuditItemDto"];
export type ContentStatus = "PENDING" | "APPROVED" | "REJECTED" | "REMOVED";
export type ReportStatus = "OPEN" | "RESOLVED" | "DISMISSED";

/** Queue page size; the API accepts 1–50 with 20 as the default. */
export const QUEUE_PAGE_SIZE = 20;
export const AUDIT_PAGE_SIZE = 20;
export const SANCTION_PAGE_SIZE = 20;

/** `SUSPEND` needs an end date; the API caps it at 720 hours (30 days). */
export const SUSPEND_MAX_HOURS = 720;
export const SANCTION_NOTE_MAX_LENGTH = 500;
export const DECISION_NOTE_MAX_LENGTH = 500;
export const RESOLUTION_MIN_LENGTH = 10;
export const RESOLUTION_MAX_LENGTH = 2000;

export const QUEUE_SCOPES: ReadonlyArray<{
  id: ModerationQueueScope;
  label: string;
  description: string;
}> = [
  {
    id: "POST",
    label: "Kiriman",
    description: "Kiriman Ruang Cerita yang menunggu keputusan.",
  },
  {
    id: "COMMENT",
    label: "Komentar",
    description: "Komentar yang menunggu keputusan atau menempel pada kiriman bermasalah.",
  },
  {
    id: "REPORT",
    label: "Laporan",
    description: "Laporan pembaca. Identitas pelapor tidak pernah ditampilkan.",
  },
];

/**
 * Status filters per scope. The API rejects a status that does not belong to
 * the scope (`BadRequestException`), so the option list has to match.
 */
export const QUEUE_STATUS_OPTIONS: Readonly<
  Record<ModerationQueueScope, ReadonlyArray<{ value: string; label: string }>>
> = {
  POST: [
    { value: "PENDING", label: "Menunggu tinjauan" },
    { value: "APPROVED", label: "Tayang" },
    { value: "REJECTED", label: "Tidak diloloskan" },
    { value: "REMOVED", label: "Dihapus" },
  ],
  COMMENT: [
    { value: "PENDING", label: "Menunggu tinjauan" },
    { value: "APPROVED", label: "Tayang" },
    { value: "REJECTED", label: "Tidak diloloskan" },
    { value: "REMOVED", label: "Dihapus" },
  ],
  REPORT: [
    { value: "OPEN", label: "Terbuka" },
    { value: "RESOLVED", label: "Selesai" },
    { value: "DISMISSED", label: "Diabaikan" },
  ],
};

export const CONTENT_STATUS_LABELS: Readonly<Record<string, string>> = {
  PENDING: "Menunggu tinjauan",
  APPROVED: "Tayang",
  REJECTED: "Tidak diloloskan",
  REMOVED: "Dihapus",
  OPEN: "Terbuka",
  RESOLVED: "Selesai",
  DISMISSED: "Diabaikan",
};

export const CATEGORY_LABELS: Readonly<Record<string, string>> = {
  JOURNEY: "Perjalanan",
  SUPPORT: "Dukungan",
  MILESTONE: "Pencapaian",
  PRODUCTIVITY: "Produktivitas",
};

/**
 * Moderator-facing reason codes. The list mirrors `moderationReasonCodes` in
 * `moderation.dto.ts`; `APPROVED_SAFE` and `NO_VIOLATION` are the two safe
 * outcomes, the rest are violations a moderator has to name explicitly.
 */
export const MODERATION_REASONS: ReadonlyArray<{
  value: ModerationReasonCode;
  label: string;
}> = [
  { value: "APPROVED_SAFE", label: "Aman, tidak melanggar ketentuan" },
  { value: "PROMO_GAMBLING", label: "Promosi judi" },
  { value: "EXTERNAL_LINK_OR_CONTACT", label: "Tautan atau kontak eksternal" },
  { value: "HARASSMENT", label: "Pelecehan" },
  { value: "SELF_HARM_CONCERN", label: "Kekhawatiran menyakiti diri" },
  { value: "SPAM", label: "Spam" },
  { value: "NEEDS_MORE_CONTEXT", label: "Butuh konteks tambahan" },
  { value: "POLICY_VIOLATION", label: "Melanggar ketentuan komunitas" },
  { value: "NO_VIOLATION", label: "Tidak ditemukan pelanggaran" },
  { value: "APPEAL_ACCEPTED", label: "Banding diterima" },
  { value: "MODERATOR_ON_DUTY", label: "Moderator berjaga" },
  { value: "NO_MODERATOR_AVAILABLE", label: "Belum ada moderator" },
  { value: "OTHER", label: "Lainnya" },
];

const REASON_LABELS = new Map<string, string>(
  MODERATION_REASONS.map((item) => [item.value, item.label]),
);

export const REPORT_REASON_LABELS: Readonly<Record<string, string>> = {
  PROMO_GAMBLING: "Promosi judi",
  EXTERNAL_LINK_OR_CONTACT: "Tautan atau kontak eksternal",
  HARASSMENT: "Pelecehan",
  SELF_HARM_CONCERN: "Kekhawatiran menyakiti diri",
  SPAM: "Spam",
  OTHER: "Lainnya",
};

export const DECISION_OPTIONS: ReadonlyArray<{
  value: ModerationDecision;
  label: string;
  description: string;
  destructive?: boolean;
}> = [
  {
    value: "APPROVE",
    label: "Setujui dan tayangkan",
    description: "Kiriman tampil di feed. Hanya berlaku untuk status menunggu tinjauan.",
  },
  {
    value: "HOLD",
    label: "Tahan dulu",
    description: "Tetap menunggu tinjauan, tidak tayang. Berguna saat butuh konteks tambahan.",
  },
  {
    value: "REJECT",
    label: "Tolak",
    description: "Penulis melihat status tidak diloloskan dan alasannya, lalu bisa menyunting ulang.",
    destructive: true,
  },
  {
    value: "REMOVE",
    label: "Hapus dari feed",
    description: "Untuk konten yang sudah tayang. Laporan terbuka pada konten ini ikut diselesaikan.",
    destructive: true,
  },
];

/**
 * Which decisions the API accepts for the current status
 * (`nextContentStatus` in `moderation.service.ts`). Offering an impossible
 * decision would only produce a 409.
 */
export function decisionOptionsFor(
  status: string,
): ReadonlyArray<(typeof DECISION_OPTIONS)[number]> {
  switch (status) {
    case "PENDING":
      return DECISION_OPTIONS.filter((option) =>
        ["APPROVE", "HOLD", "REJECT"].includes(option.value),
      );
    case "APPROVED":
      return DECISION_OPTIONS.filter((option) => option.value === "REMOVE");
    default:
      return [];
  }
}

/** Safe default reason per decision so a moderator never submits a mismatch. */
export function defaultReasonFor(decision: ModerationDecision): ModerationReasonCode {
  if (decision === "APPROVE") return "APPROVED_SAFE";
  if (decision === "HOLD") return "NEEDS_MORE_CONTEXT";
  return "POLICY_VIOLATION";
}

/**
 * A report can be dismissed only while it is still `OPEN`; the API answers
 * `409` otherwise (`dismissReport` in `moderation.service.ts`).
 */
export function dismissalAllowed(status: string | null | undefined): boolean {
  return status === "OPEN";
}

export function reasonLabel(code: string | null | undefined): string {
  if (!code) return "—";
  return REASON_LABELS.get(code) ?? REPORT_REASON_LABELS[code] ?? code;
}

export function contentStatusLabel(status: string | null | undefined): string {
  if (!status) return "—";
  return CONTENT_STATUS_LABELS[status] ?? status;
}

export function categoryLabel(category: string | null | undefined): string {
  if (!category) return "—";
  return CATEGORY_LABELS[category] ?? category;
}

export function scopeLabel(scope: ModerationQueueScope): string {
  return QUEUE_SCOPES.find((item) => item.id === scope)?.label ?? scope;
}

export const SANCTION_ACTION_LABELS: Readonly<Record<string, string>> = {
  WARN: "Peringatan",
  SUSPEND: "Suspend",
};

export function sanctionActionLabel(action: string): string {
  return SANCTION_ACTION_LABELS[action] ?? action;
}

/** Active when not revoked and the window still covers now. */
export function isSanctionActive(sanction: SanctionItem, now = Date.now()): boolean {
  if (sanction.revokedAt) return false;
  const start = new Date(sanction.startsAt).getTime();
  if (Number.isNaN(start) || start > now) return false;
  if (!sanction.endsAt) return true;
  const end = new Date(sanction.endsAt).getTime();
  return !Number.isNaN(end) && end > now;
}

export const AUDIT_ENTITY_TYPES: ReadonlyArray<{ value: string; label: string }> = [
  { value: "", label: "Semua" },
  { value: "post", label: "Kiriman" },
  { value: "comment", label: "Komentar" },
  { value: "content_report", label: "Laporan" },
  { value: "sanction", label: "Sanksi" },
  { value: "feature_flag", label: "Feature flag" },
];

export const AUDIT_ACTION_LABELS: Readonly<Record<string, string>> = {
  MODERATION_APPROVE: "Kiriman disetujui",
  MODERATION_HOLD: "Konten ditahan",
  MODERATION_REJECT: "Konten ditolak",
  MODERATION_REMOVE: "Konten dihapus",
  CONTENT_REPORT_DISMISSED: "Laporan diabaikan",
  SANCTION_WARN_ISSUED: "Peringatan diterbitkan",
  SANCTION_SUSPEND_ISSUED: "Suspend diterbitkan",
  SANCTION_REVOKED: "Sanksi dicabut",
  COMMUNITY_WRITE_FLAG_UPDATED: "Kill switch diubah",
};

export function auditActionLabel(action: string): string {
  return AUDIT_ACTION_LABELS[action] ?? action;
}

/** Shared `4 Desember 2026, 14.05` formatter, pinned to Asia/Jakarta. */
export { formatDateTimeId } from "@/lib/format";

/** Remaining suspend window as `3 hari 4 jam`, or `—` when unbounded. */
export function formatRemainingHours(endsAt: string | null, now = Date.now()): string {
  if (!endsAt) return "tanpa batas";
  const end = new Date(endsAt).getTime();
  if (Number.isNaN(end)) return "—";
  const remainingMs = end - now;
  if (remainingMs <= 0) return "sudah berakhir";
  const hours = Math.ceil(remainingMs / 3_600_000);
  if (hours < 24) return `${hours} jam lagi`;
  const days = Math.floor(hours / 24);
  const rest = hours % 24;
  return rest === 0 ? `${days} hari lagi` : `${days} hari ${rest} jam lagi`;
}

/** Plain-text preview with a hard cap so a long body cannot blow up a row. */
export function excerpt(value: string | null | undefined, max = 280): string {
  if (!value) return "";
  const collapsed = value.replace(/\s+/g, " ").trim();
  return collapsed.length <= max ? collapsed : `${collapsed.slice(0, max)}…`;
}
