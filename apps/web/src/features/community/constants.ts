import type { components } from "@pulih/contracts";

/**
 * Community types come from the generated OpenAPI schema so the UI cannot drift
 * from `apps/api/src/modules/community/community.dto.ts` (TDD 6.2, WBS 3.3.1).
 */
export type CommunityStatus = components["schemas"]["CommunityStatusDto"];
export type CommunityPost = components["schemas"]["PostItemDto"];
export type CommunityComment = components["schemas"]["CommentItemDto"];
export type CommunityBlock = components["schemas"]["BlockItemDto"];
export type CommunityPostCategory = CommunityPost["category"];
export type CommunityPostStatus = CommunityPost["status"];
export type ReportReasonCode =
  components["schemas"]["CreateReportDto"]["reasonCode"];
export type CreatePostPayload = components["schemas"]["CreatePostDto"];
export type UpdatePostPayload = components["schemas"]["UpdatePostDto"];
export type CreateCommentPayload = components["schemas"]["CreateCommentDto"];
export type CreateReportPayload = components["schemas"]["CreateReportDto"];

/** PRD F02 FR-02.1 hard limits; the API enforces the same numbers. */
export const POST_MAX_LENGTH = 1000;
export const COMMENT_MAX_LENGTH = 500;
export const REPORT_NOTE_MAX_LENGTH = 500;

export const POST_CATEGORIES: ReadonlyArray<{
  value: CommunityPostCategory;
  label: string;
  description: string;
}> = [
  {
    value: "JOURNEY",
    label: "Perjalanan",
    description: "Cerita proses pemulihan yang sedang kamu jalani.",
  },
  {
    value: "SUPPORT",
    label: "Dukungan",
    description: "Minta dukungan atau temani orang lain yang sedang berat.",
  },
  {
    value: "MILESTONE",
    label: "Pencapaian",
    description: "Tonggak yang berhasil kamu lewati, sekecil apa pun.",
  },
  {
    value: "PRODUCTIVITY",
    label: "Produktivitas",
    description: "Cara kamu mengisi waktu dan kembali produktif.",
  },
];

export const REPORT_REASONS: ReadonlyArray<{
  value: ReportReasonCode;
  label: string;
}> = [
  { value: "PROMO_GAMBLING", label: "Promosi judi" },
  { value: "EXTERNAL_LINK_OR_CONTACT", label: "Tautan atau kontak eksternal" },
  { value: "HARASSMENT", label: "Pelecehan" },
  { value: "SELF_HARM_CONCERN", label: "Kekhawatiran menyakiti diri" },
  { value: "SPAM", label: "Spam" },
  { value: "OTHER", label: "Lainnya" },
];

const CATEGORY_LABELS = new Map<CommunityPostCategory, string>(
  POST_CATEGORIES.map((item) => [item.value, item.label]),
);

const REPORT_LABELS = new Map<ReportReasonCode, string>(
  REPORT_REASONS.map((item) => [item.value, item.label]),
);

/**
 * Moderation reason codes the API can attach to a rejected or removed post.
 * Kept as a local map because the enum mixes post reports with moderator-only
 * codes that never reach the author.
 */
const MODERATION_LABELS: Readonly<Record<string, string>> = {
  APPROVED_SAFE: "Dinilai aman oleh moderator",
  PROMO_GAMBLING: "Mengandung promosi judi",
  EXTERNAL_LINK_OR_CONTACT: "Memuat tautan atau kontak eksternal",
  HARASSMENT: "Mengandung pelecehan",
  SELF_HARM_CONCERN: "Perlu pendampingan karena menyangkut keselamatan diri",
  SPAM: "Tergolong spam",
  NEEDS_MORE_CONTEXT: "Belum cukup konteks untuk ditinjau",
  POLICY_VIOLATION: "Melanggar ketentuan komunitas",
  NO_VIOLATION: "Tidak ditemukan pelanggaran",
  APPEAL_ACCEPTED: "Banding diterima",
  MODERATOR_ON_DUTY: "Ditangani moderator",
  NO_MODERATOR_AVAILABLE: "Belum ada moderator yang tersedia",
  OTHER: "Alasan lain dari tim moderasi",
};

const POST_STATUS_LABELS: Readonly<Record<CommunityPostStatus, string>> = {
  PENDING: "Menunggu tinjauan",
  APPROVED: "Tayang",
  REJECTED: "Tidak diloloskan",
  REMOVED: "Dihapus",
};

const POST_STATUS_DESCRIPTIONS: Readonly<Record<CommunityPostStatus, string>> =
  {
    PENDING:
      "Moderator akan meninjau sebelum kiriman ini tampil di feed. Kamu tetap bisa menyunting atau menghapusnya.",
    APPROVED: "Kiriman ini sudah tayang di Ruang Cerita.",
    REJECTED:
      "Kiriman ini tidak lolos tinjauan. Kamu bisa menyunting lalu mengirim ulang.",
    REMOVED: "Kiriman ini sudah dihapus dan tidak tampil lagi di feed.",
  };

export function categoryLabel(category: CommunityPostCategory): string {
  return CATEGORY_LABELS.get(category) ?? category;
}

export function reportReasonLabel(code: string): string {
  return REPORT_LABELS.get(code as ReportReasonCode) ?? code;
}

export function moderationReasonLabel(code: string | null): string | null {
  if (!code) return null;
  return MODERATION_LABELS[code] ?? code;
}

export function postStatusLabel(status: CommunityPostStatus): string {
  return POST_STATUS_LABELS[status] ?? status;
}

export function postStatusDescription(status: CommunityPostStatus): string {
  return POST_STATUS_DESCRIPTIONS[status] ?? "";
}

/**
 * Why writing is currently closed, or `null` when it is open. The API enforces
 * the same rules; this only decides what the composer shows (PRD FR-02.2).
 */
export function writeBlockReason(status: CommunityStatus | undefined): string | null {
  if (!status) return null;
  if (status.suspendedUntil) {
    const until = new Date(status.suspendedUntil);
    if (!Number.isNaN(until.getTime()) && until.getTime() > Date.now()) {
      return `Akunmu dibatasi dari menulis di Ruang Cerita sampai ${formatDateTimeId(
        status.suspendedUntil,
      )}. Kamu masih bisa membaca semua kiriman.`;
    }
  }
  if (!status.writeEnabled) {
    return "Ruang Cerita sedang dalam mode baca-saja karena moderator belum siap. Kamu masih bisa membaca kiriman yang sudah tayang.";
  }
  return null;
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

/** `4 Desember 2026, 14.05 WIB`, deterministic on server and client. */
export function formatDateTimeId(value: string): string {
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return value;
  return dateTimeFormatter.format(parsed);
}

/** Short relative label: `baru saja`, `12 menit lalu`, or the absolute date. */
export function formatRelativeId(value: string, now = Date.now()): string {
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return value;
  const diffMs = now - parsed.getTime();
  if (diffMs < 0) return formatDateTimeId(value);
  const minutes = Math.floor(diffMs / 60_000);
  if (minutes < 1) return "baru saja";
  if (minutes < 60) return `${minutes} menit lalu`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} jam lalu`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days} hari lalu`;
  return formatDateTimeId(value);
}

/** One-level reply tree. Orphan replies (parent outside the loaded page) stay roots. */
export interface CommentNode {
  comment: CommunityComment;
  replies: CommunityComment[];
}

export function buildCommentTree(
  comments: readonly CommunityComment[],
): CommentNode[] {
  const nodes = new Map<string, CommentNode>();
  for (const comment of comments) {
    nodes.set(comment.id, { comment, replies: [] });
  }
  const roots: CommentNode[] = [];
  for (const comment of comments) {
    const node = nodes.get(comment.id);
    if (!node) continue;
    const parent = comment.parentId ? nodes.get(comment.parentId) : undefined;
    if (parent) {
      parent.replies.push(comment);
    } else {
      roots.push(node);
    }
  }
  return roots;
}
