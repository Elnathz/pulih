import type { components } from "@pulih/contracts";

export type DashboardData = components["schemas"]["DashboardDto"];
export type DashboardWindowDays = DashboardData["windowDays"];
export type DashboardAction = components["schemas"]["DashboardActionDto"];
export type DashboardActionSource = DashboardAction["source"];
export type DashboardActionCode = DashboardAction["code"];
export type DashboardTriggerPattern =
  components["schemas"]["DashboardTriggerPatternDto"];
export type DashboardRecovery = components["schemas"]["DashboardRecoveryDto"];
export type DashboardJeda = components["schemas"]["DashboardJedaDto"];
export type DashboardKarya = components["schemas"]["DashboardKaryaDto"];
export type DashboardFinance = components["schemas"]["DashboardFinanceDto"];
export type DashboardConsultation =
  components["schemas"]["DashboardConsultationDto"];

export const WINDOW_DAY_OPTIONS: readonly DashboardWindowDays[] = [
  7, 30, 60, 90,
] as const;

export const DEFAULT_DASHBOARD_WINDOW_DAYS: DashboardWindowDays = 30;

export const ACTION_SOURCE_LABELS: Record<DashboardActionSource, string> = {
  SYSTEM_SUPPORT: "Bantuan resmi",
  RECOVERY_CHECKINS: "Nyala",
  FINANCE: "Keuangan",
  KARYA: "Karya",
  CONSULTATION: "Konsultasi",
};

export function getActionCtaLabel(code: DashboardActionCode): string {
  switch (code) {
    case "IMMEDIATE_HELP":
      return "Buka bantuan resmi";
    case "DAILY_CHECKIN":
      return "Isi check-in hari ini";
    case "RELAPSE_REFLECTION":
      return "Buka Jeda Sejenak";
    case "FINANCE_PLAN":
      return "Buka Keuangan";
    case "ACTIVE_KARYA":
      return "Lihat Karya";
    case "SCHEDULED_HELP":
      return "Lihat jadwal bantuan";
  }
}
