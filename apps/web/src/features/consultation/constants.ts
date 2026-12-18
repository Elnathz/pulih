import type { components } from "@pulih/contracts";

export type ProfessionalItem = components["schemas"]["ProfessionalItemDto"];
export type AvailabilitySlotItem =
  components["schemas"]["AvailabilitySlotItemDto"];
export type AppointmentItem = components["schemas"]["AppointmentItemDto"];
export type CreateAppointmentInput =
  components["schemas"]["CreateAppointmentDto"];
export type CancelAppointmentInput =
  components["schemas"]["CancelAppointmentDto"];
export type RescheduleAppointmentInput =
  components["schemas"]["RescheduleAppointmentDto"];
export type CreateAvailabilitySlotInput =
  components["schemas"]["CreateAvailabilitySlotDto"];

export type ProfessionalCategory = ProfessionalItem["category"];
export type AvailabilitySlotKind = AvailabilitySlotItem["kind"];
export type AppointmentStatus = AppointmentItem["status"];

export const APPOINTMENT_NOTE_MAX_LENGTH = 500;
export const CANCEL_REASON_MAX_LENGTH = 250;
export const SLOT_MIN_MINUTES = 15;
export const SLOT_MAX_MINUTES = 180;

const RAW_HTML_PATTERN = /[<>]/;

export const SANDBOX_FALLBACK_NOTICE =
  "Mode Sandbox Terlabel: jadwal ini adalah simulasi teknis untuk demo TECHCOMFEST 2027, bukan sesi terapi atau layanan medis nyata. Untuk bantuan segera, hubungi layanan resmi Healing119 di halaman Bantuan.";

export const NON_CLINICAL_FALLBACK_NOTICE =
  "Pulih bukan layanan medis, tidak memberikan diagnosis klinis, dan tidak memproses pembayaran sesi konsultasi.";

export function professionalCategoryLabel(
  category: ProfessionalCategory,
): string {
  const labels: Record<ProfessionalCategory, string> = {
    PSYCHOLOGIST: "Psikolog",
    COUNSELOR: "Konselor",
    FINANCIAL_ADVISOR: "Pendamping Keuangan",
  };
  return labels[category];
}

export function slotKindLabel(kind: AvailabilitySlotKind): string {
  return kind === "FREE_INTRO"
    ? "Sesi perkenalan gratis"
    : "Sesi pendampingan berbayar";
}

const PORTRAIT_BY_ID: Record<string, string> = {
  "f0600001-0000-4000-8000-000000000001": "/illustrations/konsultasi-portrait-kebiasaan.webp",
  "f0600001-0000-4000-8000-000000000002": "/illustrations/konsultasi-portrait-keuangan.webp",
  "f0600001-0000-4000-8000-000000000003": "/illustrations/konsultasi-portrait-keluarga.webp",
  "f1390002-0000-4000-8000-000000000001": "/illustrations/konsultasi-portrait-rutinitas.webp",
};

export function consultationPortraitSrc(
  prof: Pick<ProfessionalItem, "id" | "category" | "demoOnly">,
): string | null {
  if (!prof.demoOnly) return null;
  if (PORTRAIT_BY_ID[prof.id]) return PORTRAIT_BY_ID[prof.id];
  if (prof.category === "FINANCIAL_ADVISOR") {
    return "/illustrations/konsultasi-portrait-keuangan.webp";
  }
  if (prof.category === "PSYCHOLOGIST") {
    return "/illustrations/konsultasi-portrait-kebiasaan.webp";
  }
  return "/illustrations/konsultasi-portrait-rutinitas.webp";
}

export function slotDurationMinutes(startsAt: string, endsAt: string): number | null {
  const diff = Date.parse(endsAt) - Date.parse(startsAt);
  if (!Number.isFinite(diff) || diff <= 0) return null;
  return Math.round(diff / 60_000);
}

export function appointmentStatusLabel(status: AppointmentStatus): string {
  const labels: Record<AppointmentStatus, string> = {
    REQUESTED: "Menunggu konfirmasi",
    CONFIRMED: "Terkonfirmasi",
    COMPLETED: "Selesai",
    REJECTED: "Ditolak",
    CANCELLED: "Dibatalkan",
    NO_SHOW: "Tidak hadir",
    EXPIRED: "Kedaluwarsa",
  };
  return labels[status];
}

export function canCancelAppointment(status: AppointmentStatus): boolean {
  return status === "REQUESTED" || status === "CONFIRMED";
}

export function canRescheduleAppointment(status: AppointmentStatus): boolean {
  return status === "REQUESTED" || status === "CONFIRMED";
}

export function canConfirmAppointment(status: AppointmentStatus): boolean {
  return status === "REQUESTED";
}

export function canCompleteAppointment(status: AppointmentStatus): boolean {
  return status === "CONFIRMED";
}

export function validateConsultationText(
  raw: string,
  maxLength: number,
  label: string,
): string | null {
  const cleaned = raw.normalize("NFKC").trim();
  if (cleaned.length === 0) return null;
  if (cleaned.length > maxLength) {
    return `${label} maksimal ${maxLength} karakter.`;
  }
  if (RAW_HTML_PATTERN.test(cleaned)) {
    return `${label} tidak boleh mengandung karakter < atau >.`;
  }
  return null;
}
