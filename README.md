# Pulih

> Masa depan bukan taruhan.

Pulih mendampingi orang dewasa di Indonesia yang ingin mengurangi atau berhenti berjudi online. Dalam satu tempat, pengguna bisa mengambil jeda saat dorongan muncul, mengenali pola kebiasaan, merapikan catatan keuangan, dan mencoba kembali kegiatan produktif lewat Karya.

Karya tim **Tiga Mahasiswa Melawan Bandar** untuk **TECHCOMFEST 2027**, kategori Web Application, Subtema 3 *Smart Lifestyle & Digital Wellbeing*. Pulih mendukung tujuan SDG 3 (kesehatan dan kesejahteraan), SDG 8 (pekerjaan layak), dan SDG 16 (akses ke jalur pelaporan resmi).

| Tautan penjurian | Akses |
| --- | --- |
| Web produksi | [Buka Pulih](https://mulaipulih.my.id) |
| Pemeriksaan API | [Lihat status layanan](https://api.mulaipulih.my.id/api/v1/health) |
| Kode sumber | [Elnathz/pulih di GitHub](https://github.com/Elnathz/pulih) |
| Video demo Google Drive | Tautan belum tersedia. Isi dengan tautan Google Drive yang bisa ditonton juri sebelum pengumpulan. |
| Koleksi Postman | [pulih.postman_collection.json](docs/api/pulih.postman_collection.json) |
| Spesifikasi OpenAPI | [openapi.json](docs/api/openapi.json) |

<p>
  <img src="apps/web/public/illustrations/app-screen.png" alt="Beranda Pulih di ponsel, menampilkan riwayat Nyala dan ringkasan catatan dengan data demo sintetis" width="245">
  <img src="apps/web/public/illustrations/app-screen-2.jpg" alt="Lanjutan Beranda Pulih di ponsel, menampilkan langkah hari ini, rujukan resmi, dan pratinjau Karya" width="245">
</p>

## Kenapa Pulih dibuat

Pemblokiran situs mengurangi akses, tetapi dorongan berjudi bisa muncul lagi saat orang sedang tertekan. Rasa malu setelah kambuh membuat sebagian orang enggan mencari bantuan. Utang dan kehilangan penghasilan bisa memperkuat dorongan untuk berjudi lagi demi “balik modal”. Nasihat untuk berhenti saja belum memberi orang langkah yang bisa diambil pada saat itu. [WHO](https://www.who.int/news-room/fact-sheets/detail/gambling), [analisis PPATK](https://www.ppatk.go.id/publikasi/read/287/analisis-strategis---dampak-sosial-judi-online.html), [NICE NG248](https://www.nice.org.uk/guidance/NG248/chapter/recommendations).

Kami menyebut pendekatan ini **Recovery-to-Opportunity**. Dari beranda, orang dapat membuka Jeda dan menemukan rujukan darurat dalam paling banyak dua tindakan, tanpa akun. Setelah siap, mereka bisa mencatat kebiasaan harian, menata arus kas dan cicilan secara privat, lalu berlatih mengambil pekerjaan mikro yang sah. Kambuh tidak menghapus pencapaian kumulatif, akses bantuan, atau peluang dan upah Karya yang sudah menjadi hak pengguna.

Pulih memberi panduan bantu diri dan rujukan resmi. Diagnosis, terapi, dan penanganan medis berada pada tenaga berwenang. Pembayaran Karya dilakukan langsung di luar aplikasi. Pulih tidak menyediakan dompet, escrow, atau permainan untung-untungan.

## Untuk siapa Pulih dibuat

Pengguna utama Pulih adalah orang dewasa (18+) di Indonesia yang ingin mengurangi atau berhenti berjudi online. Pengunjung anonim bisa mengambil jeda dan berefleksi. Pengguna terdaftar bisa mencatat kebiasaan dan menata keuangan dari hari ke hari.

| Peran | Yang bisa dilakukan |
| --- | --- |
| Tamu (`Guest`) | Membaca edukasi, memakai Jeda dan Kenali Diri, membuka rujukan, serta melapor tanpa akun. |
| Pengguna (`User`) | Mencatat Nyala dan keuangan, ikut Ruang Cerita, serta mengambil dan mengerjakan tugas Karya sesuai ketentuan. |
| Mitra (`Partner`) | Mengajukan verifikasi, menawarkan tugas dengan tarif dan kriteria jelas, meninjau hasil, dan mencatat pembayaran langsung. |
| Pendamping (`Professional`) | Mengelola profil direktori dan jadwal. Direktori dapat memuat psikolog, konselor, atau perencana keuangan sesuai jenis dukungannya. Profil dan jadwal demo bertanda simulasi. |
| Admin (`Admin`) | Meninjau verifikasi mitra dan penerbitan artikel, menyelesaikan sengketa, serta menangani antrean Pusat Moderasi. |

## Lima pilar Pulih

### 1. Kesadaran dan edukasi

**F01 Kenali Judol** (`/edukasi`, `/kalkulator`). Pengguna bisa mencari artikel berdasarkan topik dan memperkirakan dampak pengeluaran judi terhadap anggarannya. Kalkulator memakai angka yang diisi sendiri. Artikel melalui pemeriksaan dua admin yang berbeda sebelum terbit agar sumber dan isi bisa diperiksa.

**F09 Kenali Diri** (`/skrining`). Pertanyaan refleksi bisa dijawab secara anonim. Jawaban hanya berada di memori peramban selama halaman terbuka dan tidak dikirim atau disimpan. Pulih menampilkan bahan refleksi dan rujukan resmi. Mode `REFLECTION_ONLY` tetap berlaku sampai instrumen berskor mendapat tinjauan tertulis dari tenaga berwenang.

### 2. Pemulihan perilaku

**F11 Jeda** (`/jeda`). Saat dorongan muncul, pengguna bisa memilih pemicu dan tingkat dorongannya, berlatih napas, lalu mencoba langkah bantu diri yang sesuai. Jeda memakai panduan tetap tanpa AI dan punya pilihan yang tetap bisa dibuka saat API gagal. Rujukan krisis muncul saat pengguna melaporkan tekanan berat.

**F03 Nyala** (`/check-in`). Satu catatan per tanggal lokal mengikuti zona waktu pengguna. Kalender bulanan menampilkan riwayat catatan. Pulih memisahkan rentetan mengisi catatan dari rentetan bebas judi yang dilaporkan sendiri. Pengguna bisa menyembunyikan angka rentetan lewat mode tenang (`hideStreak`), dan pencapaian kumulatif tetap tersimpan saat kambuh. Saat catatan diperbarui dari dua tempat, versi `revision` mencegah perubahan terbaru tertimpa.

**F10 Beranda** (`/dashboard`). Beranda merangkum Nyala, Keuangan, Karya, Konsultasi, bantuan, dan langkah hari ini. Pola pemicu baru muncul setelah paling sedikit tujuh catatan. Ringkasan diambil dari keadaan data yang sama (`RepeatableRead`), dan saran langkah harian mengikuti aturan yang bisa ditelusuri.

### 3. Pemulihan ekonomi dan peluang produktif

**F05 Keuangan** (`/keuangan`). Buku catatan privat ini mendukung pemasukan, pengeluaran, utang, target dana, dan Payday Checklist untuk hari gajian. Jumlah rupiah disimpan sebagai bilangan bulat (`BigInt`) agar presisi. Koreksi membatalkan catatan lama dan menyimpan penggantinya dalam satu transaksi. Catatan utang sensitif dienkripsi. Angsuran mengurangi pokok sekali saja, dengan bunga dan biaya dicatat terpisah. Upah Karya yang sudah diterima dapat diimpor sekali atas pilihan pengguna. Pembayaran simulasi tidak bisa diimpor.

**F04 Karya** (`/karya`, `/karya/saya`, `/partner`). Mitra menerbitkan tugas dengan tarif, kuota, tenggat, dan kriteria hasil yang jelas. Logo mitra dan sampul tugas diunggah lewat penyimpanan privat. Satu slot terakhir hanya bisa diambil satu orang (`FOR UPDATE`). Tarif dan tenggat penugasan disalin saat klaim. Mitra dapat menutup atau mengajukan tenggat baru untuk lowongan yang lewat, sedangkan penugasan sebelumnya mengikuti kesepakatan awal. Pemilik tidak dapat mengambil tugasnya sendiri. Hasil kerja dapat berupa teks, dokumen, gambar, atau video MP4 yang disimpan privat. Mitra bisa meninjau hasil dan meminta revisi sesuai batas, sedangkan admin menangani sengketa. Mitra mengirim bukti pembayaran langsung dan pekerja mengonfirmasi bahwa upah sudah diterima. Rilis lomba memakai pekerjaan dan pembayaran sintetis berlabel Sandbox. [Aturan Karya](docs/design/karya-validation-sop.md).

**F12 Manfaat bertahap** (`/profil`). Pengguna mencatat keterampilan dari katalog berkategori dan melihat keterampilan yang diakui lewat pekerjaan selesai. Tingkat Karya mengikuti jumlah hari check-in kumulatif, tanpa memakai jawaban tentang berjudi dan tanpa penalti bila rentetan putus. Katalog dapat dilihat sebelum mencapai tingkat pertama. Mitra tidak melihat catatan kesehatan atau keuangan pengguna.

### 4. Dukungan komunitas dan pendamping

**F02 Ruang Cerita dan F07 Recovery Circles** (`/cerita`). Ada ruang umum dan empat ruang bertema pemulihan, keluarga, keuangan, dan produktivitas. Kiriman teks tampil sesuai urutan waktu setelah ditinjau. Sistem menyaring tautan, kontak, dan promosi. Pengguna bisa memberi dukungan, menyimpan kiriman, memblokir, dan melapor. Admin bisa menutup penulisan sementara lewat `community_write_enabled` ketika moderasi tidak tersedia.

**F06 Konsultasi dan rujukan** (`/bantuan`, `/konsultasi`, `/konsultasi/[id]`, `/professional`). Halaman Bantuan mengarahkan pengguna ke layanan resmi sesuai kebutuhan. Direktori memperlihatkan profil pendamping dan membedakan Sesi Perkenalan Gratis dari Sesi Pendampingan Berbayar. Pendamping mengelola slot dan janji temu di ruang Pendamping. Pengguna dapat mengajukan, menjadwalkan ulang, atau membatalkan janji sesuai statusnya. Alur pemesanan demo memakai profil serta slot sintetis berlabel simulasi. Pembayaran sesi pendampingan berada di luar aplikasi. [Healing119](https://healing119.id/), [Sikapi Uangmu](https://sikapiuangmu.ojk.go.id/), [AduanKonten](https://aduankonten.id/), [CekRekening](https://cekrekening.id/).

**F13 Chat Karya** (`/karya/saya?tab=chat`, `/karya/saya/[id]/diskusi`, `/partner/chat/[id]`). Pekerja dan mitra bisa membahas penugasan yang sama lewat tampilan percakapan yang seragam. Ikon jam, satu centang, dan dua centang menunjukkan pesan sedang dikirim, terkirim, dan dibaca. Selama ruang aktif, pengirim bisa menyunting atau menarik pesan miliknya dan mengirim foto JPEG atau PNG secara privat. Isi pesan dienkripsi dengan AES-256-GCM. Socket.IO mengirim pembaruan setelah transaksi tersimpan, lewat antrean yang dicatat bersama pesan. Setelah pembayaran dikonfirmasi, ruang pindah ke Riwayat dan hanya bisa dibaca. Pulih tidak menyediakan pesan langsung bebas antar-pengguna.

### 5. Perlindungan digital dan tata kelola

**F08 Lapor Judol** (`/lapor`, `/laporan-saya`). Tamu bisa melaporkan dugaan aktivitas judi dan, bila memilih pelacakan, mendapat token yang tampil sekali. Token dikirim via `X-Report-Token` saat mengecek status. Pengguna terdaftar bisa melihat riwayat dan menyertakan bukti privat. Alamat yang dilaporkan diubah agar tidak dapat diklik dan dicocokkan untuk mendeteksi duplikat lewat HMAC-SHA256. Pulih mengarahkan pelapor ke kanal resmi dan hanya mencatat status eksternal yang terkonfirmasi. [AduanKonten](https://aduankonten.id/), [CekRekening](https://cekrekening.id/).

**F00 Akun, privasi, persetujuan, dan notifikasi** (`/pengaturan`, `/notifikasi`). Pengguna mendaftar dengan email atau masuk dengan Google. Setelah masuk, Pulih mengarahkan pengguna ke ruang kerja sesuai perannya. Persetujuan disimpan per versi, akses diperiksa berdasarkan peran dan kepemilikan, dan tindakan penting dicatat untuk audit. Notifikasi memakai teks netral agar isi catatan, pesan, dan angka keuangan tidak muncul di judul. Permintaan salinan data atau penghapusan akun mengikuti jalur kontak privasi Pulih. [Kebijakan Privasi](docs/legal/privacy-v1.md).

**F14 Pusat Moderasi** (`/admin`, `/admin/moderasi`). Antrean komunitas mendahulukan kiriman atau laporan paling lama dan menyediakan 13 kode alasan. Laporan judi punya antrean serta alasan tersendiri. Keputusan dan sanksi dicatat untuk audit. Admin tidak dapat memoderasi kontennya sendiri. Akses moderasi berada pada peran `ADMIN` sesuai keputusan D-041. [Log keputusan](docs/decisions.md).

## Dasar riset, regulasi, dan rujukan resmi

| Acuan | Pengaruhnya pada Pulih |
| --- | --- |
| R1–R2. Dampak judi | Risiko terhadap penghidupan, relasi, dan akses bantuan menjadi alasan menghubungkan pemulihan kebiasaan dengan dukungan ekonomi. [WHO](https://www.who.int/news-room/fact-sheets/detail/gambling), [PPATK](https://www.ppatk.go.id/publikasi/read/287/analisis-strategis---dampak-sosial-judi-online.html). |
| R3–R5. Dukungan digital saat dibutuhkan | Protokol uji kelayakan di Indonesia, uji acak intervensi mandiri, dan studi kelayakan *GamblingLess* memberi konteks untuk Jeda yang singkat dan mudah dibuka saat dorongan muncul. [F1000Research](https://doi.org/10.12688/f1000research.151009.2), [JAMA Network Open](https://doi.org/10.1001/jamanetworkopen.2024.17282), [JMIR](https://doi.org/10.2196/25786). |
| R6. Penguatan perilaku | Studi kasus *Contingency Management* membantu membentuk gagasan tentang penguatan langkah produktif. Di Pulih, upah berasal dari hasil kerja yang diterima. [Psychiatry Research Case Reports](https://doi.org/10.1016/j.psycr.2024.100227). |
| R7. Rentetan yang terputus | Penelitian tentang keputusan setelah rentetan terputus mendasari pemisahan rentetan aktif dan pencapaian kumulatif, serta pilihan menyembunyikan angka. [Journal of Consumer Research](https://doi.org/10.1093/jcr/ucac029). |
| R8. Pembanding produk | Materi edukasi publik menjadi pembanding. Pulih menambahkan langkah saat dorongan muncul dan alat untuk menata kebiasaan serta ekonomi. [Judi Pasti Rugi](https://judipastirugi.com/). |
| R9–R11. Akses bantuan, pelaporan, dan refleksi | NICE membahas stigma dan akses bantuan. Validasi SOGS Indonesia menjadi bahan telaah instrumen, sedangkan Kenali Diri tetap tanpa skor. Pulih menyediakan rujukan langsung ke kanal yang sesuai. [NICE NG248](https://www.nice.org.uk/guidance/NG248/chapter/recommendations), [Healing119](https://healing119.id/), [AduanKonten](https://aduankonten.id/), [CekRekening](https://cekrekening.id/), [validasi SOGS Indonesia](https://pmc.ncbi.nlm.nih.gov/articles/PMC12223672/). |
| R12–R13. Privasi dan aturan lomba | Pelindungan data diterapkan lewat skema privat `pulih_private`, persetujuan berversi, dan enkripsi di aplikasi. Aturan lomba mendasari penggunaan aset tim dan penyajian bukti demo. [SDG 3](https://sdgs.un.org/goals/goal3), [UU PDP No. 27/2022](https://peraturan.bpk.go.id/Details/229798/uu-no-27-tahun-2022), [Rulebook Umum](docs/Rulebook-General.md), [Rulebook Web Application](docs/Rulebook-WebApp.md). |
| R14–R15. Batas layanan profesional | Regulasi kesehatan dan psikologi menjadi dasar batas layanan bantu diri serta kebutuhan verifikasi pendamping sebelum membuka layanan nyata. [UU Kesehatan No. 17/2023](https://jdih.kemkes.go.id/documents/law-of-the-republic-of-indonesia-number-17-of-2023), [Permenkes No. 13/2025](https://jdih.kemkes.go.id/documents/peraturan-menteri-kesehatan-nomor-13-tahun-2025), [UU Psikologi No. 23/2022](https://peraturan.bpk.go.id/Details/218816/uu-no-23-tahun-2022). |

Acuan tersebut membentuk pilihan desain. Efektivitas klinis Pulih sendiri belum diuji. Daftar sumber lengkap ada di [PRD §9](docs/PRD.md#9-referensi).

## Cara juri mencoba Pulih

### 1. Mulai tanpa akun

Buka [Pulih](https://mulaipulih.my.id), lalu coba [Jeda](https://mulaipulih.my.id/jeda), [Edukasi](https://mulaipulih.my.id/edukasi), [Kenali Diri](https://mulaipulih.my.id/skrining), atau [Bantuan](https://mulaipulih.my.id/bantuan).

Selama rilis masih dalam peninjauan, [Kalkulator](https://dev.mulaipulih.my.id/kalkulator) dan [Lapor Judol](https://dev.mulaipulih.my.id/lapor) bisa dicoba di lingkungan uji. Untuk melihat alur pelaporan, buka formulirnya tanpa mengirim laporan uji ke lingkungan publik.

### 2. Buat akun sendiri di produksi

Mulai dari [Daftar](https://mulaipulih.my.id/register) atau pilih **Lanjutkan dengan Google** di [Masuk](https://mulaipulih.my.id/login). Proses mulai daftar singkat. Waktu sampai masuk bergantung pada konfirmasi email atau Google. Konfirmasi usia 18+ serta persetujuan Ketentuan dan Privasi saat menyiapkan akun. Dari Beranda, coba catat Nyala, telusuri tugas Karya dan ruang diskusinya, atau isi pemasukan dan Payday Checklist dengan data contoh buatan sendiri. Lihat Ruang Cerita dan direktori Konsultasi untuk jalur dukungan.

### 3. Coba alur lintas peran di lingkungan uji

| Akun demo | Peran | Halaman awal | Skenario |
| --- | --- | --- | --- |
| `uat.budi@pulih-uat.example.com` | Pengguna | `/dashboard` | Riwayat Nyala dan Keuangan, lalu lanjutkan penugasan Karya. |
| `uat.sari@pulih-uat.example.com` | Pengguna | `/dashboard` | Bandingkan tampilan pengguna baru dan batas akses antar-akun. |
| `uat.mitra@pulih-uat.example.com` | Mitra | `/partner` | Tinjau hasil kerja, minta revisi, dan catat pembayaran simulasi. |
| `uat.professional@pulih-uat.example.com` | Pendamping | `/professional` | Kelola slot dan janji temu simulasi. |
| `uat.admin1@pulih-uat.example.com` | Admin | `/admin/moderasi` | Tinjau kiriman dan laporan, atau ajukan artikel dari `/admin`. |
| `uat.admin2@pulih-uat.example.com` | Admin | `/admin` | Jalankan pemeriksaan dengan admin kedua. |

Penyiapan akun dijalankan dari komputer penguji dan hanya boleh terhubung ke Supabase `pulih-development` milik tim. Gunakan database pengembangan yang sudah dimigrasi dan punya peran dasar. Penguji yang punya akses dapat memasukkan `DEMO_ACCOUNT_PASSWORD` (minimal 12 karakter), `SUPABASE_SERVICE_ROLE_KEY`, dan pengaturan persetujuan di konfigurasi API lokal yang diabaikan Git. Kata sandi lingkungan bersama disampaikan lewat kanal privat tim demi menjaga data dan hasil uji. Akun yang sudah ada mempertahankan kata sandinya saat penyiapan diulang.

```powershell
$env:ALLOW_DEV_DEMO_SEED = '1'
try {
    pnpm --filter @pulih/api db:seed:dev-demo
} finally {
    Remove-Item Env:ALLOW_DEV_DEMO_SEED
}
```

Panduan ini mencakup skenario lintas peran yang juga dapat diikuti dari video demo setelah tautannya tersedia. [Panduan UAT dan aset demo](docs/design/uat-scenarios-and-demo-pack.md), [pengaturan lingkungan](docs/SETUP.md).

## Dokumentasi API

API memakai awalan `/api/v1`. Hasil sukses dikirim sebagai `{ data, meta }` dengan `meta` bila diperlukan. Galat memiliki `code`, `message`, dan `requestId`. Daftar yang mendukung paginasi mengembalikan kursor halaman berikutnya. Operasi simpan tertentu butuh `Idempotency-Key` agar pengulangan permintaan yang sama tidak menggandakan hasil. Respons data privat memakai `Cache-Control: no-store` dan pembaruan Chat Karya memakai Socket.IO di `/socket.io`.

1. Buka Postman, klik **Import**, pilih [koleksi Pulih](docs/api/pulih.postman_collection.json), lalu klik **Import** jika diminta. [OpenAPI](docs/api/openapi.json) juga bisa diimpor untuk menelusuri definisinya.
2. Buka **Variables** pada koleksi. `baseUrl` sudah mengarah ke `http://localhost:3001/api/v1`. Untuk lingkungan uji gunakan `https://api-dev.mulaipulih.my.id/api/v1`. Untuk produksi gunakan `https://api.mulaipulih.my.id/api/v1` dan mulai dari permintaan baca seperti `GET /health`.
3. Klik **Send** pada `GET /health`. Untuk permintaan yang memerlukan akun, isi `accessToken` di lingkungan pribadi Postman dengan token Supabase dari sesi pada lingkungan yang sama. Isi parameter dan nilai tubuh permintaan sesuai contoh pada skema. Koleksi menyediakan `{{$guid}}` untuk permintaan dengan `Idempotency-Key`. Saat mengulang permintaan yang sama, gunakan kembali nilai kunci pertama secara eksplisit. Untuk cek laporan sebagai tamu, aktifkan `X-Report-Token` dan biarkan `Authorization` nonaktif.

Swagger interaktif tersedia di [localhost:3001/docs](http://localhost:3001/docs) saat API lokal berjalan. Jalankan `pnpm --filter @pulih/api docs:generate` untuk memperbarui kedua berkas dari definisi API yang sama.

| Grup | Awalan setelah `/api/v1` | Isi |
| --- | --- | --- |
| Status layanan | `/health` | Pemeriksaan apakah API menjawab. |
| Akun dan persetujuan | `/me` | Profil dan versi persetujuan. |
| Edukasi | `/education`, `/admin/articles` | Artikel publik dan pemeriksaan editorial. |
| Nyala, Beranda, Jeda, Kenali Diri | `/recovery`, `/dashboard`, `/interventions`, `/screening` | Catatan harian, ringkasan, panduan, dan mode refleksi. |
| Keuangan | `/finance` | Transaksi, utang, target dana, dan Payday Checklist. |
| Karya | `/karya`, `/partner`, `/admin`, `/uploads` | Katalog, penugasan, peninjauan, dan berkas privat. |
| Ruang Cerita | `/community` | Kiriman, komentar, dukungan, blokir, dan Circles. |
| Konsultasi | `/professionals`, `/professional`, `/appointments` | Direktori, slot, dan janji temu. |
| Chat dan notifikasi | `/conversations`, `/notifications` | Pesan penugasan, status baca, dan notifikasi. |
| Laporan dan moderasi | `/reports`, `/moderation` | Laporan judi, antrean moderasi, keputusan, dan sanksi. |

## Arsitektur, keamanan, dan pengujian

- `apps/web` menjalankan Next.js 16.4.6 dengan App Router, Tailwind, shadcn/ui, TanStack Query, React Hook Form, dan Zod.
- `apps/api` menjalankan REST dan Socket.IO di NestJS 12. Prisma 7 memetakan 59 model tabel ke PostgreSQL/Supabase di skema `pulih_private`. Folder Prisma memuat 28 migrasi.
- `packages/contracts` menyimpan tipe yang dipakai bersama dan dibentuk dari OpenAPI. `infra`, `compose.prod.yml`, dan `.github/workflows` memuat konfigurasi untuk membangun, menerbitkan, dan menjalankan aplikasi.
- `pulih_runtime` diberi izin seperlunya dan tidak punya hak `DELETE` pada tabel inti, finansial, dan audit. Data sensitif yang ditetapkan dienkripsi di aplikasi dengan AES-256-GCM dan konteks rekamannya (AAD). Berkas privat hanya bisa diakses lewat tautan bertanda tangan yang berumur pendek setelah izin diperiksa.
- GitHub Actions menjalankan pemeriksaan serta membangun image ke GitHub Container Registry (GHCR). VPS DEPA menjalankan image Docker dan Caddy menangani HTTPS. [Desain teknis](docs/TDD.md), [panduan operasi](docs/release/wbs-7-7-production-runbook.md).

### Jalankan lokal

Gunakan Git, Node.js `26.12.0`, pnpm `12.23.0`, dan akses ke lingkungan Supabase pengembangan yang sudah disiapkan. Dari PowerShell:

```powershell
git clone https://github.com/Elnathz/pulih.git
cd pulih
pnpm install --frozen-lockfile
Copy-Item apps/api/.env.example apps/api/.env
Copy-Item apps/web/.env.example apps/web/.env.local
```

Perintah salin di atas untuk pemasangan baru. Isi kedua berkas lokal mengikuti [panduan Supabase](docs/SETUP.md). Jalankan `pnpm dev`, lalu buka [web lokal](http://localhost:3000) dan [status API lokal](http://localhost:3001/api/v1/health).

| Perintah | Kegunaan |
| --- | --- |
| `pnpm lint` | Periksa aturan penulisan kode di semua paket. |
| `pnpm typecheck` | Periksa tipe TypeScript. |
| `pnpm test` | Jalankan tes unit dan komponen Vitest. |
| `pnpm test:e2e` | Uji alur HTTP API dari permintaan sampai respons. |
| `pnpm --filter @pulih/web test:e2e` | Uji web memakai Playwright Chromium. Atur `PLAYWRIGHT_BASE_URL` bila menguji web lokal. |
| `pnpm build` | Bangun paket kontrak, API, dan web. |
| `pnpm --filter @pulih/api contracts:check` | Cek kesesuaian tipe bersama dengan OpenAPI. |
| `pnpm --filter @pulih/api docs:generate` | Perbarui OpenAPI dan koleksi Postman. |
| `pnpm --filter @pulih/api db:status` | Lihat status migrasi pada database pengembangan. |
| `pnpm --filter @pulih/api db:migrate` | Terapkan migrasi pada database pengembangan yang dituju. |
| `pnpm --filter @pulih/api db:seed` | Siapkan peran dasar sebelum memuat contoh demo. |

Pemeriksaan khusus memakai database pengembangan dan data sintetis. `WBS61_SECURITY_DB_TEST=1` menguji izin database. `WBS61_CONCURRENCY_TEST=1` menguji operasi yang dapat berjalan bersamaan, seperti check-in dan pembayaran utang. `node apps/api/scripts/load-test-p0.mjs` mengukur beban pada target uji yang ditetapkan. [Panduan pengaturan](docs/SETUP.md), [laporan uji beban](docs/performance/wbs-6-5-load-test-report.md).

### Indeks dokumen

- **Produk dan aturan lomba** [PRD](docs/PRD.md), [TDD](docs/TDD.md), [log keputusan](docs/decisions.md), [panduan kerja tim](AGENTS.md), [Rulebook Umum](docs/Rulebook-General.md), [Rulebook Web Application](docs/Rulebook-WebApp.md).
- **Desain dan demo** [brief UI/UX](docs/UI-UX-Brief.md), [inventaris aset](docs/design/ASSETS.md), [token desain](docs/design/tokens.md), [keadaan galat](docs/design/error-and-not-found-states.md), [tinjauan salinan dan rujukan](docs/design/copy-and-referral-review.md), [batas fitur lanjutan](docs/design/p1-design-and-gate-notes.md), [aturan Karya](docs/design/karya-validation-sop.md), [panduan UAT](docs/design/uat-scenarios-and-demo-pack.md), [naskah video](docs/release/wbs-7-4-video-demo-pack.md), [subtitle Indonesia](docs/release/wbs-7-4-subtitles-id.srt).
- **Privasi dan ketentuan** [Kebijakan Privasi](docs/legal/privacy-v1.md), [Ketentuan Penggunaan](docs/legal/terms-v1.md).
- **Penyiapan dan hasil pemeriksaan** [pengaturan lokal dan CI/CD](docs/SETUP.md), [laporan Playwright](docs/release/wbs-6-2-e2e-report.md), [triase UAT dan rilis](docs/release/wbs-6-3-uat-triage-and-release-checklist.md), [backup, pemulihan, dan pantauan](docs/release/wbs-6-4-backup-rollback-monitoring.md), [uji beban](docs/performance/wbs-6-5-load-test-report.md), [kesiapan produksi](docs/release/wbs-7-1-production-readiness.md), [pemeriksaan produksi](docs/release/wbs-7-3-production-smoke.md), [uji panduan juri](docs/release/wbs-7-6-readme-walkthrough.md), [panduan operasi produksi](docs/release/wbs-7-7-production-runbook.md).
- **Serah terima dan catatan kerja** [Farros](docs/handoff/farros.md), [Iqbal](docs/handoff/iqbal.md), [Satria](docs/handoff/satria.md), [rencana](docs/superpowers/plans/), [rancangan](docs/superpowers/specs/).

## Tim Tiga Mahasiswa Melawan Bandar

- **Farros Rifantiarno Ramadhani**, Project Lead & Backend Engineer. Menangani arsitektur, PostgreSQL dan Prisma, keamanan `pulih_private`, REST dan Socket.IO di NestJS, enkripsi, OpenAPI, serta tes backend dan konkurensi. [@Elnathz](https://github.com/Elnathz).
- **Muhammad Iqbal Junialdi**, Frontend Engineer. Menangani Next.js App Router, tampilan responsif dan aksesibilitas, integrasi API dengan TanStack Query dan realtime, visualisasi, serta pengujian komponen dan Playwright. [@norelac](https://github.com/norelac).
- **Satria Hutama**, UI/UX Designer & DevOps Engineer. Menangani riset pengguna, identitas visual dan sistem desain Figma, ilustrasi serta lisensi aset, VPS DEPA, Docker, Caddy HTTPS, CI/CD, dan pemantauan. [@Jo9looo](https://github.com/Jo9looo).
