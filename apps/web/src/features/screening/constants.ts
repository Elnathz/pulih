import type { components } from "@pulih/contracts";
import type { CrisisReferralInfo } from "@/components/shared/crisis-referral-card";

export type CurrentScreeningInstrument =
  components["schemas"]["CurrentScreeningInstrumentDto"];

export type ScreeningStage = "intro" | "questions" | "summary";

export interface ReflectionOption {
  value: string;
  label: string;
  hint?: string;
  themeLabel: string;
  suggestSupport?: boolean;
}

export interface ReflectionQuestion {
  id: string;
  title: string;
  prompt: string;
  options: readonly ReflectionOption[];
}

export const STATIC_SCREENING_INSTRUMENT: CurrentScreeningInstrument = {
  mode: "REFLECTION_ONLY",
};

export const SCREENING_NON_CLINICAL_NOTICE =
  "Refleksi Kenali Diri bersifat mandiri dan non-klinis tanpa skor risiko, tanpa diagnosis, serta tidak memengaruhi hak akses ke layanan Karya atau bantuan lainnya.";

export const SCREENING_PRIVACY_GUARANTEE =
  "Mode anonim hanya menyimpan pilihanmu di memori halaman selama sesi berlangsung. Tidak ada jawaban yang dikirim ke server, URL, penyimpanan lokal browser, maupun analitik.";

export const DEFAULT_SCREENING_REFERRAL: CrisisReferralInfo = {
  title: "Rujukan bantuan resmi selalu terbuka",
  guidance:
    "Jika kamu ingin berbicara dengan layanan dukungan atau tenaga profesional yang terverifikasi, buka direktori bantuan resmi di Pulih atau kunjungi kanal Healing119.",
  helpRoute: "/bantuan",
  officialChannelLabel: "Layanan Sejiwa / Healing119 Kemenkes RI",
  officialChannelUrl: "https://healing119.id/",
  emphasized: false,
};

export const EMPHASIZED_SCREENING_REFERRAL: CrisisReferralInfo = {
  ...DEFAULT_SCREENING_REFERRAL,
  title: "Prioritaskan ruang tenang dan dukungan resmi",
  guidance:
    "Jawaban refleksimu menunjukkan beban yang cukup berat saat ini. Kamu bisa membuka Jeda sejenak atau langsung mengakses kanal bantuan resmi tanpa harus mengisi formulir apa pun.",
  emphasized: true,
};

/**
 * Original non-clinical, unweighted reflection prompts for Stage A (`REFLECTION_ONLY`).
 * Intentionally avoids copyrighted SOGS/PGSI items or numerical scoring cutoffs (`PRD FR-09.1`, `2.7.1`).
 */
export const REFLECTION_QUESTIONS: readonly ReflectionQuestion[] = [
  {
    id: "urge_pattern",
    title: "Pola dorongan dalam beberapa minggu terakhir",
    prompt:
      "Seberapa sering pikiran atau dorongan untuk membuka situs/aplikasi taruhan muncul belakangan ini?",
    options: [
      {
        value: "rare",
        label: "Jarang muncul dan mudah teralihkan",
        themeLabel: "Dorongan masih jarang dan relatif mudah dialihkan",
      },
      {
        value: "situational",
        label: "Muncul pada waktu atau situasi tertentu saja",
        themeLabel: "Dorongan muncul pada situasi pemicu tertentu",
      },
      {
        value: "frequent",
        label: "Sering muncul hampir setiap hari",
        themeLabel: "Dorongan muncul cukup sering sehingga perlu rencana jeda cepat",
        suggestSupport: true,
      },
    ],
  },
  {
    id: "financial_pressure",
    title: "Dampak ke kebutuhan keuangan harian",
    prompt:
      "Apakah pengeluaran untuk taruhan belakangan ini pernah membuat uang kebutuhan pokok, tabungan, atau tagihan terasa terdesak?",
    options: [
      {
        value: "none",
        label: "Tidak, kebutuhan pokok masih aman",
        themeLabel: "Kebutuhan pokok masih terjaga dari dampak taruhan",
      },
      {
        value: "occasional",
        label: "Sesekali mengganggu anggaran atau tabungan",
        themeLabel: "Ada tekanan anggaran sesekali yang layak dicatat di Keuangan",
      },
      {
        value: "heavy",
        label: "Terasa cukup berat dan menimbulkan tekanan utang/tagihan",
        themeLabel: "Ada tekanan keuangan atau tagihan yang membebani keseharian",
        suggestSupport: true,
      },
    ],
  },
  {
    id: "emotional_trigger",
    title: "Pemicu yang paling sering terasa",
    prompt:
      "Keadaan apa yang paling sering mendahului keinginan untuk mencoba taruhan lagi?",
    options: [
      {
        value: "money_chase",
        label: "Ingin menutup kerugian atau butuh uang cepat",
        themeLabel: "Pemicu utama berkaitan dengan tekanan uang atau menutup kerugian",
        suggestSupport: true,
      },
      {
        value: "stress_fatigue",
        label: "Stres, cemas, lelah, atau masalah pribadi",
        themeLabel: "Pemicu utama berkaitan dengan beban stres atau emosi berat",
      },
      {
        value: "bored_social",
        label: "Waktu luang, bosan, atau ajakan sekitar",
        themeLabel: "Pemicu utama berkaitan dengan waktu luang atau ajakan lingkungan",
      },
    ],
  },
  {
    id: "stop_effort",
    title: "Upaya menahan diri saat ini",
    prompt:
      "Ketika mencoba menunda atau berhenti, pengalaman mana yang paling mendekati kondisimu?",
    options: [
      {
        value: "steady",
        label: "Cukup mampu berhenti saat sudah memutuskan menunda",
        themeLabel: "Sudah memiliki pijakan awal untuk menunda dorongan",
      },
      {
        value: "mixed",
        label: "Bisa menahan beberapa hari, lalu goyah lagi saat ada pemicu",
        themeLabel: "Konsistensi menunda masih naik-turun saat pemicu muncul",
      },
      {
        value: "hard",
        label: "Sulit berhenti setelah mulai meski sebenarnya ingin berhenti",
        themeLabel: "Terasa sulit menghentikan dorongan sendiri tanpa dukungan tambahan",
        suggestSupport: true,
      },
    ],
  },
  {
    id: "daily_balance",
    title: "Dampak ke istirahat dan keseharian",
    prompt:
      "Apakah kebiasaan atau kekhawatiran soal taruhan ini memengaruhi jam tidur, pekerjaan/kuliah, atau hubungan dengan orang terdekat?",
    options: [
      {
        value: "minimal",
        label: "Belum terasa mengganggu rutinitas utama",
        themeLabel: "Rutinitas harian dan waktu istirahat masih relatif terjaga",
      },
      {
        value: "some",
        label: "Mulai menyita fokus, waktu tidur, atau ketenangan pikiran",
        themeLabel: "Fokus harian atau kualitas istirahat mulai ikut terganggu",
      },
      {
        value: "disrupted",
        label: "Cukup sering mengganggu tidur, tanggung jawab, atau relasi",
        themeLabel: "Keseharian, istirahat, atau relasi sudah terdampak nyata",
        suggestSupport: true,
      },
    ],
  },
  {
    id: "support_need",
    title: "Langkah yang terasa paling realistis saat ini",
    prompt:
      "Bentuk pendampingan atau informasi apa yang paling ingin kamu lihat setelah refleksi ini?",
    options: [
      {
        value: "pause_tool",
        label: "Panduan praktis untuk meredakan dorongan sesaat",
        themeLabel: "Memprioritaskan langkah jeda cepat saat dorongan muncul",
      },
      {
        value: "education",
        label: "Bacaan fakta dan simulasi pengeluaran agar lebih sadar",
        themeLabel: "Membutuhkan informasi faktual dan gambaran dampak biaya",
      },
      {
        value: "help_channel",
        label: "Akses rujukan bantuan profesional atau kanal resmi",
        themeLabel: "Terbuka mempertimbangkan rujukan bantuan resmi atau profesional",
        suggestSupport: true,
      },
    ],
  },
] as const;

export interface ReflectionSummaryResult {
  answeredCount: number;
  skippedCount: number;
  themes: string[];
  urgentSupportRecommended: boolean;
}

/**
 * Summarizes qualitative reflection answers strictly in memory with zero numeric scores
 * or clinical risk labels (`PRD FR-09.1`, Stage A `REFLECTION_ONLY`).
 */
export function summarizeReflection(
  answers: Readonly<Record<string, string>>,
): ReflectionSummaryResult {
  const themes: string[] = [];
  let answeredCount = 0;
  let urgentSupportRecommended = false;

  for (const question of REFLECTION_QUESTIONS) {
    const selectedValue = answers[question.id];
    if (!selectedValue) continue;
    const option = question.options.find((item) => item.value === selectedValue);
    if (!option) continue;
    answeredCount += 1;
    themes.push(option.themeLabel);
    if (option.suggestSupport) {
      urgentSupportRecommended = true;
    }
  }

  return {
    answeredCount,
    skippedCount: REFLECTION_QUESTIONS.length - answeredCount,
    themes,
    urgentSupportRecommended,
  };
}
