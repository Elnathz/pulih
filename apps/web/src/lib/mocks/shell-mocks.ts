/**
 * Demo fixtures for shell screens whose backend endpoints do not exist yet
 * (WBS 2.10 dashboard aggregation, TDD 6.2). Every value here is labelled as a
 * synthetic preview in the UI; never present one as live data (AGENTS 0.6).
 */
export interface DemoDashboardPreview {
  checkinStreak: number;
  confirmedNoStreak: number;
  selfReportNotice: string;
  nextActionLabel: string;
  sampleBudgetIdr: string;
  isDemoMock: true;
}

export interface StaticJedaStep {
  id: string;
  title: string;
  instruction: string;
  durationHint: string;
}

export const MOCK_DASHBOARD_PREVIEW = {
  data: {
    checkinStreak: 0,
    confirmedNoStreak: 0,
    selfReportNotice: "Belum ada catatan check-in (pratinjau shell sintetis).",
    nextActionLabel: "Mulai check-in harian setelah modul Nyala tersedia (WBS 2.4)",
    sampleBudgetIdr: "0",
    isDemoMock: true,
  } satisfies DemoDashboardPreview,
};

/**
 * Static API-independent Jeda fallback steps so public urgent support always
 * works even if the API is unreachable (TDD 7, AGENTS 8.2).
 */
export const STATIC_JEDA_STEPS: readonly StaticJedaStep[] = [
  {
    id: "jeda-napas",
    title: "1. Tunda 10 menit dan atur napas",
    instruction:
      "Tarik napas perlahan selama 4 detik, tahan 4 detik, lalu hembuskan 6 detik. Ulangi 5 kali sambil menjauhkan layar transaksi.",
    durationHint: "Sekitar 2 menit",
  },
  {
    id: "jeda-jauhkan-akses",
    title: "2. Putus akses pemicu sementara",
    instruction:
      "Tutup tab browser atau aplikasi pemicu, matikan notifikasi, dan pindahkan ponsel ke luar jangkauan tangan selama beberapa menit.",
    durationHint: "Sekitar 1 menit",
  },
  {
    id: "jeda-alih-aktivitas",
    title: "3. Lakukan aktivitas fisik singkat",
    instruction:
      "Minum segelas air, cuci muka, atau berjalan di ruangan lain sebelum mengambil keputusan apa pun.",
    durationHint: "5 sampai 10 menit",
  },
] as const;
