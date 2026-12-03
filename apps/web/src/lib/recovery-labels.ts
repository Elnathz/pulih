import type { components } from "@pulih/contracts";

export type CheckinTriggerCode =
  components["schemas"]["TriggerCountDto"]["trigger"];
export type GamblingStatusCode = NonNullable<
  components["schemas"]["DashboardRecoveryDto"]["todayStatus"]
>;

export const CHECKIN_TRIGGER_LABELS: Record<CheckinTriggerCode, string> = {
  MONEY_STRESS: "Tekanan uang atau utang",
  STRESS: "Stres atau emosi berat",
  BOREDOM: "Bosan atau waktu luang",
  PEER_INVITATION: "Ajakan teman atau lingkungan",
  OTHER: "Lainnya",
};

export const GAMBLING_STATUS_LABELS: Record<GamblingStatusCode, string> = {
  NO: "Tidak berjudi",
  YES: "Sempat berjudi",
  SKIP: "Lewati hari ini",
};

export function formatTriggerLabel(trigger: CheckinTriggerCode): string {
  return CHECKIN_TRIGGER_LABELS[trigger] ?? trigger;
}

export function formatGamblingStatusLabel(
  status: GamblingStatusCode | null,
): string {
  if (!status) return "Belum diisi";
  return GAMBLING_STATUS_LABELS[status] ?? status;
}
