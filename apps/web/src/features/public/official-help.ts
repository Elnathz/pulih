export interface OfficialHelpChannel {
  id: string;
  name: string;
  institution: string;
  category:
    | "Dukungan psikologis"
    | "Pelaporan konten"
    | "Keamanan rekening"
    | "Literasi keuangan";
  summary: string;
  url: string;
  ctaLabel: string;
}

export interface PublicFaqItem {
  id: string;
  question: string;
  answer: string;
}

/**
 * Verified Indonesian official channels already vetted in the repository
 * (`apps/api/prisma/seed-dev-education.mjs`, `D-026`, `PRD FR-06.1`).
 */
export const OFFICIAL_HELP_CHANNELS: readonly OfficialHelpChannel[] = [
  {
    id: "healing119",
    name: "Healing119",
    institution: "Kementerian Kesehatan RI",
    category: "Dukungan psikologis",
    summary:
      "Layanan informasi dan dukungan kesehatan jiwa resmi. Akses dan jam operasional mengikuti ketentuan resmi penyelenggara.",
    url: "https://healing119.id/",
    ctaLabel: "Kunjungi healing119.id",
  },
  {
    id: "aduankonten",
    name: "AduanKonten",
    institution: "Kementerian Komunikasi dan Digital RI",
    category: "Pelaporan konten",
    summary:
      "Kanal resmi pemerintah untuk melaporkan situs, tautan, atau promosi judi online agar ditindaklanjuti otoritas berwenang.",
    url: "https://aduankonten.id/",
    ctaLabel: "Laporkan di aduankonten.id",
  },
  {
    id: "cekrekening",
    name: "CekRekening",
    institution: "Kementerian Komunikasi dan Digital RI",
    category: "Keamanan rekening",
    summary:
      "Kanal resmi untuk memeriksa maupun melaporkan rekening yang terindikasi penipuan atau aktivitas ilegal.",
    url: "https://cekrekening.id/",
    ctaLabel: "Cek di cekrekening.id",
  },
  {
    id: "sikapiuangmu",
    name: "Sikapi Uangmu",
    institution: "Otoritas Jasa Keuangan (OJK)",
    category: "Literasi keuangan",
    summary:
      "Portal edukasi pengelolaan keuangan dan kewaspadaan layanan keuangan ilegal dari OJK.",
    url: "https://sikapiuangmu.ojk.go.id/",
    ctaLabel: "Baca di sikapiuangmu.ojk.go.id",
  },
] as const;

export const PUBLIC_FAQ_ITEMS: readonly PublicFaqItem[] = [
  {
    id: "gratis-tanpa-login",
    question: "Apakah Pulih gratis dan bisa diakses tanpa membuat akun?",
    answer:
      "Ya. Edukasi Kenali Judol, panduan cepat Jeda, refleksi anonim Kenali Diri, dan direktori Bantuan Resmi terbuka gratis tanpa login. Akun hanya diperlukan untuk fitur pribadi seperti check-in Nyala, Dashboard, Ruang Cerita, Keuangan, dan Karya.",
  },
  {
    id: "privasi-skrining",
    question: "Apakah jawaban refleksi anonim dan catatan pribadi saya aman?",
    answer:
      "Saat Anda memakai Kenali Diri sebagai tamu, jawaban refleksi hanya diproses sementara di memori peramban Anda dan tidak dikirim ke server atau disimpan ke penyimpanan lokal. Untuk pengguna masuk, data dipisahkan per akun dengan izin persetujuan yang jelas.",
  },
  {
    id: "bukan-layanan-medis",
    question: "Apakah Pulih menggantikan dokter, psikolog, atau layanan terapi?",
    answer:
      "Tidak. Pulih adalah pendamping pemulihan non-klinis dan digital wellbeing. Pulih tidak memberikan diagnosis medis, resep, ataupun terapi klinis. Untuk dukungan profesional, gunakan kanal resmi di halaman Bantuan Resmi.",
  },
  {
    id: "saat-relaps",
    question: "Apa yang terjadi jika saya mengalami kekambuhan (relaps)?",
    answer:
      "Tidak ada hukuman atau pencabutan akses. Pencapaian yang sudah terbuka tetap tersimpan, dan fitur Jeda serta Bantuan Resmi tetap terbuka penuh untuk membantu Anda kembali menata langkah.",
  },
  {
    id: "karya-bukan-dompet",
    question: "Apakah Karya atau Keuangan di Pulih berfungsi seperti dompet digital?",
    answer:
      "Bukan. Pulih bukan dompet digital, bukan rekening penampungan (escrow), dan tidak memungut biaya pendaftaran atau deposit apa pun. Catatan keuangan bersifat manual sebagai alat bantu perencanaan.",
  },
] as const;
