export interface LegalSection {
  id: string;
  heading: string;
  paragraphs?: readonly string[];
  bullets?: readonly string[];
  orderedItems?: readonly {
    title: string;
    details: readonly string[];
  }[];
  note?: string;
}

export interface LegalDocumentContent {
  slug: "ketentuan" | "privasi";
  title: string;
  version: string;
  effectiveDate: string;
  statusNote: string;
  intro: string;
  siblingHref: "/ketentuan" | "/privasi";
  siblingLabel: string;
  sections: readonly LegalSection[];
}

export const LEGAL_CONTACT_EMAIL = "senyumbersamapulih@gmail.com";

/**
 * Mirrors `docs/legal/terms-v1.md` (v2026-11-30-v1).
 * Stored inside `apps/web/src` because `docs/` is excluded from Docker builds
 * in `.dockerignore` (PR #16).
 */
export const TERMS_DOCUMENT: LegalDocumentContent = {
  slug: "ketentuan",
  title: "Ketentuan Layanan Pulih",
  version: "2026-11-30-v1",
  effectiveDate: "6 Desember 2026",
  statusNote:
    "Aktif untuk demo dan evaluasi kompetisi TECHCOMFEST 2027 (berlaku sejak 6 Desember 2026).",
  intro:
    "Dokumen ini mengatur penggunaan demo Pulih. Setelah memverifikasi email, kamu dapat membuka Ketentuan Layanan dan Kebijakan Privasi sebelum memberikan persetujuan untuk masing-masing dokumen saat menyiapkan akun.",
  siblingHref: "/privasi",
  siblingLabel: "Baca Kebijakan Privasi",
  sections: [
    {
      id: "ruang-lingkup",
      heading: "1. Ruang lingkup dan status demo kompetisi",
      paragraphs: [
        "Pulih adalah aplikasi web pendamping bagi orang dewasa di Indonesia yang ingin mengurangi atau berhenti dari kebiasaan judi online. Pulih mengembangkan edukasi, Jeda, check-in Nyala, buku catatan keuangan manual, komunitas termoderasi, rujukan resmi, dan Karya. Ketentuan per fitur di bawah berlaku jika fitur tersebut tersedia pada demo.",
        "Pulih pada tahap ini disiapkan untuk demo kompetisi TECHCOMFEST 2027. Gunakan nama samaran dan data sintetis untuk mencoba fitur. Untuk verifikasi akun dan pemulihan akses, gunakan alamat email yang bisa kamu akses. Jangan masukkan identitas resmi, kondisi kesehatan nyata, nomor rekening, data keuangan pribadi, atau bukti pembayaran nyata ke dalam demo.",
      ],
    },
    {
      id: "batas-layanan",
      heading: "2. Batas layanan (bukan layanan medis atau hukum)",
      paragraphs: [
        "Pulih bukan layanan medis, bukan alat diagnosis, bukan layanan terapi psikologis, dan bukan pengganti dokter, psikolog, psikiater, atau tenaga kesehatan profesional.",
      ],
      bullets: [
        "Jeda memakai panduan bantu diri non-klinis dasar berbasis aturan deterministik dengan penanda eksplisit belum ditinjau profesional klinis (D-026). Pulih tidak menggunakan AI untuk memberi diagnosis atau terapi.",
        "Fitur Skrining membantu refleksi diri. Skrining anonim diproses di perangkat pengguna dan tidak menghasilkan diagnosis medis. Tanpa instrumen dan tinjauan profesional yang disetujui, sistem hanya menampilkan refleksi tanpa skor klinis dan rujukan resmi.",
        "Dalam keadaan darurat atau krisis berat, segera hubungi layanan darurat atau kanal bantuan resmi yang tersedia di wilayahmu.",
      ],
    },
    {
      id: "kelayakan-usia",
      heading: "3. Kelayakan usia dan akun pengguna",
      bullets: [
        "Akun Pulih hanya diperuntukkan bagi orang dewasa berusia 18 tahun ke atas. Konfirmasi usia dewasa wajib diberikan saat melengkapi profil.",
        "Pengguna wajib memverifikasi alamat email dan memilih nama samaran yang unik untuk tampilan di dalam aplikasi. Jangan memakai nama lengkap asli, nomor telepon, alamat rumah, atau pengenal pribadi lain sebagai nama samaran.",
        "Kamu bertanggung jawab menjaga kerahasiaan kata sandi dan akses perangkatmu.",
        "Peran operasional seperti Mitra, Profesional, Moderator, dan Admin hanya diberikan melalui verifikasi pengelola, bukan dari pengaturan mandiri pengguna.",
      ],
    },
    {
      id: "prinsip-pemulihan",
      heading: "4. Prinsip pemulihan dan larangan mekanisme manipulatif",
      bullets: [
        "Data status bebas judi dicatat sebagai laporan mandiri pengguna (self-report), bukan verifikasi medis atau audit perilaku.",
        "Terjadinya relapse tidak akan mencabut pencapaian kumulatif, tidak menghilangkan akses ke edukasi, Jeda, atau bantuan, dan tidak menahan upah yang sah dari pekerjaan Karya.",
        "Pulih tidak menyelenggarakan papan peringkat, undian, hadiah acak, atau insentif uang tunai yang bergantung pada abstinensi.",
      ],
    },
    {
      id: "ketentuan-karya",
      heading: "5. Ketentuan Karya",
      bullets: [
        "Jika Karya tersedia di demo, tugas dan mitra sandbox diberi label sintetis. Karya hanya dapat menerima tugas nyata setelah mitra diverifikasi dan tarif, kriteria penerimaan, kuota, serta tenggatnya ditampilkan sebelum klaim.",
        "Tidak ada biaya pendaftaran, tidak ada deposit, tidak ada dompet digital, tidak ada layanan escrow, dan tidak ada saldo yang disimpan di Pulih.",
        "Pembayaran atas pekerjaan yang disetujui dilakukan langsung oleh mitra kepada pekerja melalui metode eksternal di luar platform, disertai unggahan bukti dan konfirmasi penerimaan dari pekerja. Bukti unggahan saja belum menandakan status pembayaran selesai tanpa konfirmasi yang sah.",
        "Mitra tidak memiliki akses terhadap data kesehatan, check-in, skrining, atau catatan keuangan pribadi pekerja.",
        "Demo Karya tidak melibatkan transaksi uang nyata.",
      ],
    },
    {
      id: "ketentuan-keuangan",
      heading: "6. Ketentuan buku catatan keuangan",
      bullets: [
        "Fitur Keuangan adalah buku catatan manual pribadi untuk membantu mencatat pemasukan, pengeluaran, utang, dan tujuan menabung.",
        "Pulih tidak terhubung ke rekening bank atau dompet digital mana pun, tidak menampilkan saldo bank, dan tidak memberikan nasihat investasi, pinjaman, atau konseling keuangan berizin.",
        "Impor catatan pendapatan dari Karya yang sudah terkonfirmasi bersifat opsional dan hanya dilakukan atas tindakan pengguna.",
      ],
    },
    {
      id: "aturan-komunitas",
      heading: "7. Aturan komunitas (Ruang Cerita) dan moderasi",
      paragraphs: [
        "Ruang Cerita hanya membuka fitur menulis jika moderator sudah siap meninjau kiriman sebelum tayang. Saat fitur tersedia, berlaku aturan berikut.",
      ],
      bullets: [
        "Kiriman berbentuk teks saja, tampil secara kronologis, dan melewati moderasi sebelum dipublikasikan.",
        "Dilarang membagikan tautan situs judi, promosi, iklan, tautan afiliasi, nomor kontak pribadi, ajakan grup pesan eksternal, konten SARA, pornografi, ujaran kebencian, atau konten yang melanggar hukum Indonesia.",
        "Tidak tersedia fitur pesan langsung bebas antarpengguna.",
        "Pengguna dapat melaporkan konten atau memblokir akun lain. Pengelola berhak menolak kiriman, membatasi fitur menulis, atau menangguhkan akun yang melanggar ketentuan disertai catatan audit.",
      ],
    },
    {
      id: "pelaporan-rujukan",
      heading: "8. Fitur pelaporan dan rujukan eksternal",
      bullets: [
        "Tautan ke layanan bantuan resmi atau kanal pelaporan pemerintah (seperti kanal resmi Kementerian Komunikasi dan Digital atau otoritas terkait) disediakan sebagai rujukan.",
        "Pulih tidak memproses pemblokiran situs secara otomatis dan tidak menjamin tindak lanjut dari pihak eksternal.",
      ],
    },
    {
      id: "perubahan-ketentuan",
      heading: "9. Perubahan ketentuan dan persetujuan ulang",
      paragraphs: [
        "Jika ketentuan berubah secara substansial, Pulih menerbitkan naskah dengan nomor versi baru dan menjelaskan perubahannya. Jika Pulih meminta persetujuan ulang, kamu dapat membaca versi baru sebelum memilih untuk menyetujuinya. Pulih mencatat versi dan waktu setiap persetujuan.",
      ],
    },
    {
      id: "kontak",
      heading: "10. Kontak pengelola",
      paragraphs: [
        `Pertanyaan terkait Ketentuan Layanan ini dalam cakupan demo kompetisi TECHCOMFEST 2027 dapat disampaikan ke tim pengelola Pulih melalui ${LEGAL_CONTACT_EMAIL}.`,
      ],
    },
  ],
};

/**
 * Mirrors `docs/legal/privacy-v1.md` (v2026-12-07-v2). The file name keeps the
 * `-v1` suffix from its first release; the `version` field is the source of
 * truth and the consent catalogue reads it, not the path.
 * Stored inside `apps/web/src` because `docs/` is excluded from Docker builds
 * in `.dockerignore` (PR #16).
 */
export const PRIVACY_DOCUMENT: LegalDocumentContent = {
  slug: "privasi",
  title: "Kebijakan Privasi Pulih",
  version: "2026-12-07-v2",
  effectiveDate: "6 Desember 2026",
  statusNote:
    "Aktif untuk demo dan evaluasi kompetisi TECHCOMFEST 2027 (berlaku sejak 6 Desember 2026).",
  intro:
    "Kebijakan Privasi ini menjelaskan data apa saja yang dikumpulkan Pulih, bagaimana data tersebut digunakan dan dilindungi, serta hak pengguna atas datanya.",
  siblingHref: "/ketentuan",
  siblingLabel: "Baca Ketentuan Layanan",
  sections: [
    {
      id: "status-data-sensitif",
      heading: "1. Status data sensitif dan cakupan demo kompetisi",
      paragraphs: [
        "Data dan informasi kesehatan serta data keuangan pribadi termasuk data pribadi yang bersifat spesifik menurut Undang-Undang Pelindungan Data Pribadi (UU PDP). Catatan pemulihan bisa memuat informasi kesehatan, sehingga Pulih memperlakukannya sebagai data sensitif.",
        "Pulih pada tahap ini disiapkan untuk demo kompetisi TECHCOMFEST 2027. Alamat email yang dapat kamu akses digunakan untuk verifikasi dan pemulihan akun. Gunakan nama samaran untuk profil dan data sintetis saat mencoba fitur. Jangan masukkan identitas resmi, kondisi kesehatan nyata, informasi rekening bank, atau bukti pembayaran nyata ke dalam demo.",
      ],
    },
    {
      id: "data-dikumpulkan",
      heading: "2. Data yang dikumpulkan dan tujuannya",
      paragraphs: [
        "Pulih membatasi data yang dikumpulkan sesuai kebutuhan fitur yang tersedia.",
      ],
      orderedItems: [
        {
          title: "Data autentikasi dan profil dasar",
          details: [
            "Alamat email (dikelola oleh layanan autentikasi Supabase Auth untuk pendaftaran, verifikasi email, masuk akun, dan atur ulang kata sandi). Alamat email tidak ditampilkan di ruang publik atau feed komunitas.",
            "Nama samaran, zona waktu, bahasa tampilan, dan catatan waktu konfirmasi usia dewasa (18 tahun ke atas).",
            "Jika kamu memilih masuk atau mendaftar melalui Google (opsional), Supabase Auth menerima identitas akun Google dan alamat email terverifikasi untuk membuat atau menyambungkan sesi. Pulih tidak memakai nama lengkap asli atau foto profil Google untuk profil publik, dan tetap mewajibkan pemilihan nama samaran, konfirmasi usia dewasa (18 tahun ke atas), serta persetujuan dokumen di tahap onboarding.",
          ],
        },
        {
          title: "Data persetujuan (consent) dan log audit",
          details: [
            "Catatan persetujuan per tujuan dan versi dokumen, meliputi tujuan wajib (terms dan privacy) serta tujuan opsional (screening, intervention, partner_summary, dan notifications), lengkap dengan waktu pemberian dan waktu pencabutan.",
            "Log audit untuk peristiwa penting, seperti pemberian dan pencabutan persetujuan. Log audit tidak mencatat kata sandi, token sesi, isi catatan pribadi, jawaban skrining, atau pesan privat.",
          ],
        },
        {
          title: "Data pemulihan dan keuangan privat (jika fitur tersedia dan kamu menggunakannya)",
          details: [
            "Check-in harian Nyala, pemicu, dan catatan pribadi yang dimasukkan pengguna.",
            "Catatan transaksi, utang, dan tujuan menabung manual di fitur Keuangan.",
            "Penyimpanan hasil skrining personal atau riwayat sesi Jeda hanya dilakukan bila pengguna secara eksplisit mengaktifkan persetujuan opsional yang sesuai.",
          ],
        },
        {
          title: "Skrining anonim dan akses tanpa akun",
          details: [
            "Edukasi, Jeda dasar, dan Skrining anonim dirancang untuk bisa digunakan tanpa akun saat fiturnya tersedia.",
            "Skrining anonim hanya menghitung jawaban dan hasil di peramban. Pulih tidak mengirimkannya ke server atau analitik.",
          ],
        },
      ],
    },
    {
      id: "akses-data",
      heading: "3. Siapa yang dapat melihat data kamu",
      bullets: [
        "Fitur pemulihan dan keuangan membatasi akses dari aplikasi ke pemilik akun yang sudah masuk. Pengelola tidak memiliki akses bebas ke catatan privat pengguna.",
        "Mitra Karya tidak pernah diberi akses ke data kesehatan, riwayat check-in, hasil skrining, atau catatan keuangan pengguna.",
        "Moderator hanya melihat konten komunitas, laporan, dan konteks minimal yang diperlukan untuk keputusan moderasi, dan tidak memiliki akses menyeluruh ke catatan konsultasi privat.",
        "Pulih tidak menjual data pengguna, tidak menayangkan iklan, dan tidak memasang pelacak pihak ketiga atau perekam sesi yang merekam data sensitif.",
      ],
    },
    {
      id: "keamanan-penyimpanan",
      heading: "4. Keamanan dan penyimpanan data",
      bullets: [
        "Sesi web dikelola melalui cookie terverifikasi dan verifikasi token dilakukan secara kriptografis di sisi server.",
        "API Pulih menggunakan Cache-Control: no-store pada respons privat untuk membatasi penyimpanan di cache.",
        "Tabel bisnis disimpan pada skema database privat dengan pemisahan kredensial runtime dan kredensial migrasi.",
        "Bidang sensitif seperti catatan pribadi, pengenal keuangan, hasil skrining tersimpan, dan isi pesan dirancang memakai enkripsi tingkat aplikasi di sisi server. Pulih tidak mengklaim enkripsi ujung-ke-ujung (end-to-end encryption / E2EE).",
        "Lampiran operasional (jika diaktifkan pada fitur terkait) disimpan pada penyimpanan privat dan hanya diakses melalui tautan bertanda tangan berumur pendek setelah pemeriksaan kepemilikan.",
      ],
    },
    {
      id: "penyedia-layanan",
      heading: "5. Penyedia layanan pihak ketiga yang digunakan",
      paragraphs: [
        "Pada lingkungan pengujian dan demo, Pulih menggunakan penyedia berikut untuk menyiapkan dan menjalankan layanan.",
      ],
      bullets: [
        "Supabase (autentikasi email dan basis data PostgreSQL).",
        "Brevo (pengiriman email transaksional untuk verifikasi akun dan atur ulang kata sandi melalui Supabase Auth).",
        "VPS DEPA (hosting aplikasi web Next.js, layanan API, dan reverse proxy Caddy dengan enkripsi HTTPS; lihat D-027).",
        "Cloudflare (pengelolaan DNS domain Pulih).",
        "Google (penyedia autentikasi OAuth opsional bila kamu memilih masuk atau mendaftar dengan akun Google melalui Supabase Auth).",
      ],
    },
    {
      id: "hak-pengguna",
      heading: "6. Hak pengguna dan kendali persetujuan",
      bullets: [
        "Persetujuan awal: setelah verifikasi email dan pembuatan profil, kamu dapat membuka kedua dokumen dan menyetujui masing-masing versi yang ditampilkan. Persetujuan aktif atas kedua dokumen diperlukan untuk menggunakan fitur akun. Akses publik, penyiapan profil, dan pengaturan persetujuan dikecualikan dari syarat ini.",
        "Persetujuan opsional: kamu dapat meminta pencabutan melalui kontak pengelola jika pengaturannya belum tersedia di demo. Pencabutan menghentikan pemrosesan berikutnya untuk tujuan tersebut. Pulih menyimpan catatan pemberian dan pencabutan untuk audit.",
        "Koreksi, akses, ekspor, atau penghapusan: ajukan permintaan melalui kontak pengelola. Pulih perlu memverifikasi pemilik akun sebelum menindaklanjuti permintaan. Ekspor dan penghapusan mandiri masih dalam pengembangan.",
      ],
    },
    {
      id: "penyimpanan-penghapusan",
      heading: "7. Penyimpanan dan penghapusan",
      paragraphs: [
        "Pulih memakai data sintetis akun demo untuk menjalankan dan menguji alur aplikasi kompetisi TECHCOMFEST 2027. Data skrining anonim hanya diproses di memori peramban tanpa catatan server. Data pemulihan dan keuangan personal disimpan sampai pengguna mengajukan permintaan penghapusan terverifikasi (target pembersihan maksimal 30 hari), sedangkan metadata audit dan moderasi tanpa teks sensitif disimpan paling lama 180 hari (default rekayasa pilot sintetis, TDD bagian 8.1).",
      ],
      note: "Setelah periode evaluasi dan final kompetisi TECHCOMFEST 2027 selesai, data uji sintetis pada lingkungan demo dapat dibersihkan secara berkala oleh pengelola.",
    },
    {
      id: "perubahan-kontak",
      heading: "8. Perubahan kebijakan dan kontak",
      paragraphs: [
        "Jika kebijakan ini berubah secara substansial, Pulih menerbitkan versi baru dan menjelaskan perubahannya. Jika perubahan memerlukan persetujuan, Pulih meminta persetujuan sebelum memproses data untuk tujuan tersebut.",
        `Tim Pulih mengelola data demo TECHCOMFEST 2027. Untuk pertanyaan atau permintaan terkait data uji, hubungi ${LEGAL_CONTACT_EMAIL}. Sebutkan jenis permintaan dan akun yang dimaksud. Jangan kirim kata sandi, kode verifikasi, dokumen identitas, atau catatan sensitif melalui email.`,
      ],
    },
  ],
};
