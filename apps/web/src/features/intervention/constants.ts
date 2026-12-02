import type { components } from "@pulih/contracts";
import { isProtectedPath } from "@/lib/protected-routes";

export type InterventionTemplate =
  components["schemas"]["InterventionTemplateDto"];
export type InterventionStep = components["schemas"]["InterventionStepDto"];
export type InterventionSupportOption =
  components["schemas"]["InterventionSupportOptionDto"];
export type CrisisReferral = components["schemas"]["CrisisReferralDto"];
export type InterventionSession =
  components["schemas"]["InterventionSessionDto"];
export type CreateInterventionSessionPayload =
  components["schemas"]["CreateInterventionSessionDto"];
export type InterventionTrigger = InterventionTemplate["triggerCode"];

export interface InterventionTemplateWithSource extends InterventionTemplate {
  isFallback: boolean;
}

export interface TriggerOptionMeta {
  code: InterventionTrigger;
  label: string;
  description: string;
}

export const DEFAULT_HIGH_DISTRESS_THRESHOLD = 8;

export const INTERVENTION_DISCLAIMER =
  "Panduan Jeda bersifat bantu diri non-klinis dengan aturan tetap, bukan diagnosis, bukan terapi, dan tidak menjamin kondisi aman.";

export const OFFICIAL_HELP_SOURCE_URL =
  "https://www.who.int/news-room/fact-sheets/detail/gambling";

export const INTERVENTION_TRIGGER_OPTIONS: readonly TriggerOptionMeta[] = [
  {
    code: "MONEY_STRESS",
    label: "Tekanan uang atau utang",
    description:
      "Saat tagihan terasa mendesak atau muncul keinginan menutup kekalahan.",
  },
  {
    code: "STRESS",
    label: "Stres atau emosi berat",
    description:
      "Saat cemas, lelah, marah, sedih, atau merasa kewalahan menghadapi hari.",
  },
  {
    code: "BOREDOM",
    label: "Bosan atau waktu luang",
    description:
      "Saat tidak ada aktivitas dan dorongan membuka situs/aplikasi muncul.",
  },
  {
    code: "PEER_INVITATION",
    label: "Ajakan teman atau lingkungan",
    description:
      "Saat menerima pesan ajakan, promo, atau berada di obrolan seputar taruhan.",
  },
  {
    code: "OTHER",
    label: "Pemicu lainnya",
    description:
      "Situasi lain ketika kamu ingin berhenti sejenak dan memberi jarak aman.",
  },
] as const;

export function getTriggerMeta(code: InterventionTrigger): TriggerOptionMeta {
  return (
    INTERVENTION_TRIGGER_OPTIONS.find((item) => item.code === code) ??
    INTERVENTION_TRIGGER_OPTIONS[INTERVENTION_TRIGGER_OPTIONS.length - 1]
  );
}

export function buildStaticCrisisReferral(emphasized: boolean): CrisisReferral {
  return {
    title: emphasized
      ? "Dorongan atau tekanan terasa berat saat ini"
      : "Rujukan bantuan resmi selalu tersedia",
    guidance: emphasized
      ? "Kamu tidak harus menghadapinya sendiri. Hubungi layanan konseling atau kanal darurat resmi sekarang jika merasa kewalahan atau tidak aman."
      : "Jika dorongan sulit dikendalikan atau tekanan terasa berat, kamu bisa langsung membuka kanal bantuan dan rujukan profesional resmi.",
    helpRoute: "/bantuan",
    officialChannelLabel: "Layanan Sejiwa / Healing119 Kemenkes RI",
    officialChannelUrl: "https://healing119.id/",
    emphasized,
  };
}

export function computeHighDistress(options: {
  beforeLevel: number | null;
  afterLevel: number | null;
  threshold?: number;
}): boolean {
  const limit = options.threshold ?? DEFAULT_HIGH_DISTRESS_THRESHOLD;
  const effectiveLevel = options.afterLevel ?? options.beforeLevel;
  return effectiveLevel !== null && effectiveLevel >= limit;
}

export function optionRequiresLogin(route: string): boolean {
  return isProtectedPath(route);
}

interface StaticTemplateSeed {
  id: string;
  triggerCode: InterventionTrigger;
  title: string;
  steps: InterventionStep[];
  supportOptions: InterventionSupportOption[];
}

const STATIC_TEMPLATE_SEEDS: Record<InterventionTrigger, StaticTemplateSeed> = {
  MONEY_STRESS: {
    id: "6b0f1b60-2c4d-4d8e-9f11-000000000001",
    triggerCode: "MONEY_STRESS",
    title: "Jeda saat tekanan uang atau utang",
    steps: [
      {
        stepId: "money-pause",
        title: "Tunda keputusan keuangan sejenak",
        description:
          "Letakkan ponsel sejenak. Tarik napas perlahan (4 detik masuk, tahan 4 detik, hembuskan 6 detik) sebelum membuka aplikasi pembayaran atau situs apa pun.",
        optional: true,
      },
      {
        stepId: "money-reality",
        title: "Ingat bahwa taruhan tidak menutup utang",
        description:
          "Mencoba mengejar kekalahan justru memperbesar beban tagihan. Fokus pada uang yang masih aman hari ini.",
        optional: true,
      },
      {
        stepId: "money-list",
        title: "Catat satu kebutuhan pokok hari ini",
        description:
          "Tulis satu kebutuhan mendesak atau tagihan nyata yang bisa ditangani bertahap tanpa spekulasi.",
        optional: true,
      },
    ],
    supportOptions: [
      {
        code: "SELF_FINANCE_PLAN",
        label: "Susun catatan keuangan manual saat kondisi sudah tenang",
        route: "/keuangan",
      },
      {
        code: "OFFICIAL_HELP",
        label: "Lihat daftar kanal bantuan resmi",
        route: "/bantuan",
      },
    ],
  },
  STRESS: {
    id: "6b0f1b60-2c4d-4d8e-9f11-000000000002",
    triggerCode: "STRESS",
    title: "Jeda saat stres atau emosi berat",
    steps: [
      {
        stepId: "stress-breathe",
        title: "Atur napas perlahan",
        description:
          "Tarik napas 4 hitungan, tahan 4 hitungan, lalu hembuskan perlahan 6 hitungan sebanyak 3 kali.",
        optional: true,
      },
      {
        stepId: "stress-ground",
        title: "Alihkan perhatian ke sekitar",
        description:
          "Sebutkan 3 benda yang terlihat di ruangan dan rasakan pijakan kaki di lantai untuk menurunkan ketegangan.",
        optional: true,
      },
      {
        stepId: "stress-step-away",
        title: "Jauhkan perangkat sejenak",
        description:
          "Minum air putih atau keluar ruangan beberapa menit sampai dorongan mulai mereda.",
        optional: true,
      },
    ],
    supportOptions: [
      {
        code: "TRUSTED_CONTACT",
        label: "Hubungi teman atau keluarga tepercaya",
        route: "/bantuan",
      },
      {
        code: "OFFICIAL_HELP",
        label: "Akses layanan konseling dan rujukan resmi",
        route: "/bantuan",
      },
    ],
  },
  BOREDOM: {
    id: "6b0f1b60-2c4d-4d8e-9f11-000000000003",
    triggerCode: "BOREDOM",
    title: "Jeda saat bosan atau waktu luang",
    steps: [
      {
        stepId: "boredom-switch",
        title: "Ganti posisi dan ruangan",
        description:
          "Berdiri dari tempat duduk, peregangan singkat, atau berjalan sebentar di ruangan lain.",
        optional: true,
      },
      {
        stepId: "boredom-mute",
        title: "Tutup tab dan matikan notifikasi pemicu",
        description:
          "Tutup browser atau media sosial yang menampilkan iklan maupun promosi permainan.",
        optional: true,
      },
      {
        stepId: "boredom-task",
        title: "Pilih satu aktivitas singkat pengganti",
        description:
          "Kerjakan hal ringan yang jelas hasilnya, seperti merapikan meja, membaca materi edukasi, atau menyiapkan rencana esok.",
        optional: true,
      },
    ],
    supportOptions: [
      {
        code: "READ_EDUCATION",
        label: "Baca materi edukasi Kenali Judol",
        route: "/edukasi",
      },
      {
        code: "OFFICIAL_HELP",
        label: "Lihat daftar kanal bantuan resmi",
        route: "/bantuan",
      },
    ],
  },
  PEER_INVITATION: {
    id: "6b0f1b60-2c4d-4d8e-9f11-000000000004",
    triggerCode: "PEER_INVITATION",
    title: "Jeda saat ada ajakan teman atau lingkungan",
    steps: [
      {
        stepId: "peer-delay",
        title: "Jangan balas segera",
        description:
          "Beri jeda sebelum membalas pesan atau ajakan. Kamu tidak wajib langsung menjawab.",
        optional: true,
      },
      {
        stepId: "peer-script",
        title: "Pakai jawaban singkat untuk menolak",
        description:
          "Gunakan kalimat sederhana seperti: Maaf, aku sedang tidak ikut dulu hari ini.",
        optional: true,
      },
      {
        stepId: "peer-leave",
        title: "Keluar dari percakapan pemicu",
        description:
          "Senyapkan sementara obrolan yang membicarakan taruhan dan pindah ke aktivitas lain.",
        optional: true,
      },
    ],
    supportOptions: [
      {
        code: "COMMUNITY_READ",
        label: "Baca pengalaman pemulihan di Ruang Cerita",
        route: "/cerita",
      },
      {
        code: "OFFICIAL_HELP",
        label: "Lihat daftar kanal bantuan resmi",
        route: "/bantuan",
      },
    ],
  },
  OTHER: {
    id: "6b0f1b60-2c4d-4d8e-9f11-000000000005",
    triggerCode: "OTHER",
    title: "Jeda umum saat dorongan muncul",
    steps: [
      {
        stepId: "other-stop",
        title: "Berhenti sejenak dari layar",
        description:
          "Tutup aplikasi yang memicu dorongan dan letakkan ponsel di luar jangkauan tangan selama beberapa menit.",
        optional: true,
      },
      {
        stepId: "other-breathe",
        title: "Tarik napas pelan dan amati dorongan",
        description:
          "Dorongan biasanya naik lalu turun seperti gelombang jika tidak segera diikuti.",
        optional: true,
      },
      {
        stepId: "other-support",
        title: "Pilih langkah bantuan terdekat",
        description:
          "Hubungi orang tepercaya atau buka daftar layanan bantuan resmi jika dorongan terasa berat.",
        optional: true,
      },
    ],
    supportOptions: [
      {
        code: "READ_EDUCATION",
        label: "Baca panduan Kenali Judol",
        route: "/edukasi",
      },
      {
        code: "OFFICIAL_HELP",
        label: "Lihat daftar kanal bantuan resmi",
        route: "/bantuan",
      },
    ],
  },
};

export function getStaticFallbackTemplate(
  triggerCode: InterventionTrigger,
  urgeLevel: number | null,
): InterventionTemplateWithSource {
  const seed = STATIC_TEMPLATE_SEEDS[triggerCode] ?? STATIC_TEMPLATE_SEEDS.OTHER;
  const highDistress = computeHighDistress({
    beforeLevel: urgeLevel,
    afterLevel: null,
    threshold: DEFAULT_HIGH_DISTRESS_THRESHOLD,
  });

  return {
    id: seed.id,
    triggerCode: seed.triggerCode,
    version: 1,
    title: seed.title,
    steps: seed.steps,
    supportOptions: seed.supportOptions,
    highDistressThreshold: DEFAULT_HIGH_DISTRESS_THRESHOLD,
    highDistress,
    showKaryaOption: false,
    guidanceScope: "NON_CLINICAL_SELF_HELP",
    clinicalReviewed: false,
    reviewedAt: null,
    sourceUrl: OFFICIAL_HELP_SOURCE_URL,
    disclaimer: INTERVENTION_DISCLAIMER,
    crisisReferral: buildStaticCrisisReferral(highDistress),
    isFallback: true,
  };
}
