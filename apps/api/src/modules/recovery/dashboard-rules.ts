import type {
  CheckinTrigger,
  GamblingStatus,
} from '../../generated/prisma/enums.js';
import type {
  DashboardActionDto,
  DashboardTriggerPatternDto,
  DashboardWindowDays,
  TriggerCountDto,
} from './dashboard.dto.js';

export const TRIGGER_PATTERN_MIN_REQUIRED = 7;

export const DASHBOARD_DISCLAIMER =
  'Ringkasan dashboard dihitung dari laporan mandiri (self-report) yang kamu catat, bukan diagnosis medis dan bukan prediksi risiko klinis.';

export interface TriggerPatternInputRow {
  localDate: Date;
  triggers: readonly CheckinTrigger[];
}

export function buildTriggerPattern(
  rows: readonly TriggerPatternInputRow[],
  windowDays: DashboardWindowDays,
): DashboardTriggerPatternDto {
  const triggerRows = rows.filter((row) => row.triggers.length > 0);
  const sampleSize = triggerRows.length;

  let latestTimestamp: number | null = null;
  for (const row of triggerRows) {
    const time = row.localDate.getTime();
    if (latestTimestamp === null || time > latestTimestamp) {
      latestTimestamp = time;
    }
  }

  const updatedAt =
    latestTimestamp === null ? null : new Date(latestTimestamp).toISOString();

  if (sampleSize < TRIGGER_PATTERN_MIN_REQUIRED) {
    return {
      sufficientData: false,
      minRequired: TRIGGER_PATTERN_MIN_REQUIRED,
      sampleSize,
      windowDays,
      topTriggers: [],
      source: 'SELF_REPORT_CHECKINS',
      updatedAt,
    };
  }

  const counts = new Map<CheckinTrigger, number>();
  for (const row of triggerRows) {
    for (const trigger of row.triggers) {
      counts.set(trigger, (counts.get(trigger) ?? 0) + 1);
    }
  }

  const topTriggers: TriggerCountDto[] = [...counts.entries()]
    .sort((left, right) => {
      if (right[1] !== left[1]) return right[1] - left[1];
      return left[0].localeCompare(right[0]);
    })
    .map(([trigger, count]) => ({ trigger, count }));

  return {
    sufficientData: true,
    minRequired: TRIGGER_PATTERN_MIN_REQUIRED,
    sampleSize,
    windowDays,
    topTriggers,
    source: 'SELF_REPORT_CHECKINS',
    updatedAt,
  };
}

export interface DashboardActionInput {
  todayStatus: GamblingStatus | null;
  recentRelapseDate: string | null;
  generatedAt: string;
}

export function buildDashboardActions(
  input: DashboardActionInput,
): DashboardActionDto[] {
  const actions: DashboardActionDto[] = [
    {
      code: 'IMMEDIATE_HELP',
      priority: 1,
      title: 'Bantuan segera dan rujukan resmi',
      description:
        'Jika dorongan terasa berat atau kamu butuh dukungan sekarang, buka panduan Jeda atau kanal rujukan resmi.',
      route: '/bantuan',
      dismissible: true,
      reasonCode: 'ALWAYS_AVAILABLE_SUPPORT',
      reasonLabel: 'Akses dukungan selalu tersedia di urutan pertama.',
      source: 'SYSTEM_SUPPORT',
      updatedAt: input.generatedAt,
    },
  ];

  if (input.todayStatus === null) {
    actions.push({
      code: 'DAILY_CHECKIN',
      priority: 2,
      title: 'Isi check-in harian Nyala (opsional)',
      description:
        'Catat kondisi dan pemicumu hari ini agar ringkasan pemulihan tetap akurat sesuai laporanmu.',
      route: '/check-in',
      dismissible: true,
      reasonCode: 'TODAY_CHECKIN_EMPTY',
      reasonLabel: 'Belum ada catatan check-in untuk tanggal lokal hari ini.',
      source: 'RECOVERY_CHECKINS',
      updatedAt: input.generatedAt,
    });
  }

  if (input.recentRelapseDate !== null) {
    actions.push({
      code: 'RELAPSE_REFLECTION',
      priority: 3,
      title: 'Tinjau pemicu dan siapkan langkah Jeda',
      description:
        'Kamu mencatat sempat berjudi dalam 7 hari terakhir. Pencapaianmu tidak dicabut; kamu bisa meninjau pemicu lewat Jeda untuk langkah berikutnya.',
      route: '/jeda',
      dismissible: true,
      reasonCode: 'RECENT_GAMBLING_REPORTED',
      reasonLabel: `Ada catatan status berjudi pada ${input.recentRelapseDate} dalam 7 hari terakhir.`,
      source: 'RECOVERY_CHECKINS',
      updatedAt: input.generatedAt,
    });
  }

  return actions;
}
