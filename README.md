# Pulih

> Masa depan bukan taruhan.

<p align="justify" style="text-align: justify;">Pulih adalah pendamping untuk orang dewasa di Indonesia yang ingin mengurangi atau berhenti berjudi online. Kamu bisa membuka Jeda saat dorongan muncul, memakai Nyala untuk mencatat kebiasaan, dan menata uang serta mencari kegiatan produktif melalui Karya.</p>

<p align="justify" style="text-align: justify;">Pulih dibuat untuk TECHCOMFEST 2027 kategori Web Application, subtema Smart Lifestyle & Digital Wellbeing. Program ini mendukung SDG 3 (kesehatan dan kesejahteraan), SDG 8 (pekerjaan layak), dan SDG 16 (akses ke jalur pelaporan resmi).</p>

## Tim Tiga Mahasiswa Melawan Bandar

- Farros Rifantiarno Ramadhani (Project Lead & Backend Engineer). Menangani arsitektur, REST API dan Socket.IO di NestJS, PostgreSQL dan Prisma, serta keamanan dan pengujian backend. [@Elnathz](https://github.com/Elnathz).
- Muhammad Iqbal Junialdi (Frontend Engineer). Menangani Next.js App Router, UI responsif dan aksesibilitas, integrasi API dan Socket.IO, serta pengujian komponen dan Playwright. [@norelac](https://github.com/norelac).
- Satria Hutama (UI/UX Designer & DevOps Engineer). Menangani riset UX, desain Figma dan identitas visual, serta CI/CD, Docker, Caddy, dan monitoring di VPS DEPA. [@Jo9looo](https://github.com/Jo9looo).

| Tautan penjurian        | Akses                                                                  |
| ----------------------- | ---------------------------------------------------------------------- |
| Web produksi            | [Buka Pulih](https://mulaipulih.my.id)                                  |
| Akun demo juri          | [Cara masuk](#masuk-dengan-akun-demo)                                   |
| Pemeriksaan API         | [Lihat status layanan](https://api.mulaipulih.my.id/api/v1/health)      |
| Kode sumber             | [Elnathz/pulih di GitHub](https://github.com/Elnathz/pulih)             |
| Video demo Google Drive | Tautan belum tersedia.                                                 |
| Koleksi Postman         | [pulih.postman_collection.json](docs/api/pulih.postman_collection.json) |
| Spesifikasi OpenAPI     | [openapi.json](docs/api/openapi.json)                                   |

[![Halaman depan Pulih dengan ajakan mengambil jeda dan pratinjau aplikasi di ponsel](docs/design/pulih-landing-preview.jpg)](https://dev.mulaipulih.my.id/)

Tampilan halaman beranda Pulih.

<p align="center">
  <img src="docs/design/pulih-beranda-ponsel.jpg" alt="Beranda pengguna Pulih di ponsel dengan pintasan fitur dan riwayat check-in Nyala" width="320">
</p>

<p align="center">Beranda pengguna di ponsel dengan data contoh.</p>

## Kenapa Pulih dibuat

<p align="justify" style="text-align: justify;">Akses ke situs judi bisa diblokir, tetapi dorongan untuk berjudi lagi dapat muncul saat seseorang sedang tertekan. Setelah kalah, tagihan atau utang bisa membuat keinginan untuk mengejar uang yang hilang terasa makin mendesak. Rasa malu setelah kambuh juga bisa membuat orang menunda mencari bantuan. <a href="https://www.who.int/news-room/fact-sheets/detail/gambling">WHO</a>, <a href="https://www.ppatk.go.id/publikasi/read/287/analisis-strategis---dampak-sosial-judi-online.html">PPATK</a>, <a href="https://www.nice.org.uk/guidance/NG248/chapter/recommendations">NICE NG248</a>.</p>

<p align="justify" style="text-align: justify;">Jika dorongan baru saja muncul, kamu bisa langsung membuka Jeda tanpa akun. Setelah lebih siap, kamu bisa mencatat kebiasaan, menata pengeluaran, lalu mencoba tugas produktif. Tim Pulih menyebut hubungan antara pemulihan kebiasaan dan peluang kerja ini Recovery-to-Opportunity. Saat kamu kambuh, pencapaian yang sudah terkumpul tetap ada dan kamu masih bisa mencari bantuan.</p>

## Untuk siapa Pulih dibuat

<p align="justify" style="text-align: justify;">Pulih ditujukan untuk orang dewasa berusia 18 tahun ke atas di Indonesia. Kamu bisa membaca artikel, memakai Jeda, mencoba refleksi diri, dan melihat rujukan bantuan tanpa akun. Akun dibutuhkan saat kamu ingin menyimpan catatan pribadi, ikut komunitas, atau mengambil pekerjaan melalui Karya.</p>

| Peran                         | Yang bisa dilakukan                                                                                                                                                           |
| ----------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Tamu (`Guest`)              | Membaca edukasi, memakai Jeda dan Kenali Diri, membuka rujukan, serta melapor tanpa akun.                                                                                     |
| Pengguna (`User`)           | Mencatat Nyala dan keuangan, ikut Ruang Cerita, serta mengambil dan mengerjakan tugas Karya sesuai ketentuan.                                                                 |
| Mitra (`Partner`)           | Mengajukan verifikasi, menawarkan tugas dengan tarif dan kriteria jelas, meninjau hasil, dan mencatat pembayaran langsung.                                                    |
| Pendamping (`Professional`) | Mengelola profil direktori dan jadwal. Direktori dapat memuat psikolog, konselor, atau perencana keuangan sesuai jenis dukungannya. Profil dan jadwal demo bertanda simulasi. |
| Admin (`Admin`)             | Meninjau verifikasi mitra dan penerbitan artikel, menyelesaikan sengketa, serta menangani antrean Pusat Moderasi.                                                             |

## Lima pilar Pulih

### Kesadaran dan edukasi

<p align="justify" style="text-align: justify;">Kenali Judol membantu kamu memahami perilaku berjudi lewat artikel yang diperiksa sebelum terbit. Kalau kamu belum tahu berapa banyak uang yang keluar, Kalkulator bisa memperkirakan pengeluaran dari angka yang kamu masukkan. Misalnya, masukkan rata-rata uang yang dipakai setiap kali berjudi dan lihat perkiraannya untuk sebulan. Hasil itu bisa jadi titik awal saat kamu ingin mengecek pengeluaranmu sendiri.</p>

<p align="justify" style="text-align: justify;">Di Kenali Diri, kamu bisa menjawab pertanyaan sederhana tentang pola yang kamu alami. Jawaban hanya berada di peramban selama halaman terbuka. Hasilnya berupa bahan refleksi dan rujukan bantuan tanpa skor klinis.</p>

### Pemulihan perilaku

<p align="justify" style="text-align: justify;">Jeda bisa kamu buka saat muncul keinginan untuk menyetor uang atau kembali bermain. Pilih hal yang memicu dorongan dan seberapa kuat rasanya, lalu ikuti latihan napas atau langkah pengalihan fokus. Jeda bisa dipakai tanpa akun. Saat kamu melaporkan tekanan berat, halaman itu juga menampilkan rujukan dukungan resmi.</p>

<p align="justify" style="text-align: justify;">Di Nyala, kamu bisa mencatat kondisi hari ini dan melihat kembali riwayatnya lewat kalender. Ada dua rentetan yang ditampilkan secara terpisah. Yang satu menghitung hari kamu rutin mengisi catatan, dan yang lain menghitung hari bebas judi sesuai laporanmu sendiri. Jika kamu kambuh atau melewati satu hari, pencapaian dari hari-hari sebelumnya tetap ada. Angka rentetan juga bisa disembunyikan.</p>

<p align="justify" style="text-align: justify;">Beranda merangkum catatanmu dan menyarankan langkah yang bisa dicoba hari ini. Setelah ada sedikitnya tujuh catatan, Pulih dapat mulai memperlihatkan pola pemicu yang tercatat.</p>

### Pemulihan ekonomi dan peluang produktif

<p align="justify" style="text-align: justify;">Keuangan membantu kamu melihat uang masuk, uang keluar, sisa pokok utang, dan dana yang ingin dikumpulkan. Misalnya, kamu bisa mencatat cicilan dan menandai kebutuhan pokok pada daftar hari gajian. Catatan keuangan bersifat privat. Bunga dan biaya dicatat terpisah dari pokok utang agar perubahan sisa utang lebih mudah dipahami.</p>

<p align="justify" style="text-align: justify;">Di Karya, kamu bisa melihat tugas, upah, tenggat, dan hasil yang diminta sebelum memutuskan untuk mengambilnya. Hasil pekerjaan dikirim secara privat untuk diperiksa mitra. Ketika pekerjaan berbayar tersedia, mitra membayar langsung di luar Pulih dan kamu mengonfirmasi penerimaannya di aplikasi. Tugas berlabel simulasi menggunakan data contoh untuk mencoba alurnya.</p>

#### Cara membuka Tingkat Karya

<p align="justify" style="text-align: justify;">Selama totalnya masih nol sampai dua hari check-in, kamu bisa melihat katalog dan detail tugas. Kesempatan mengambil tugas terbuka setelah tiga hari check-in tercatat. Nyala menjumlahkan semua tanggal yang pernah kamu isi, termasuk hari-hari yang terpisah.</p>

| Hari check-in tercatat | Akses Karya                    | Tarif tertinggi per pekerjaan berbayar |
| ---------------------- | ------------------------------ | -------------------------------------- |
| 0 hingga 2 hari        | Lihat katalog dan detail tugas | Pengambilan tugas belum terbuka        |
| 3 hingga 49 hari       | Tingkat 1                      | Rp50.000                               |
| 50 hingga 99 hari      | Tingkat 2                      | Rp100.000                              |
| 100 hari atau lebih    | Tingkat 3                      | Rp500.000                              |

<p align="justify" style="text-align: justify;">Kalau total check-in kamu 10 hari, kamu masih berada di Tingkat 1 dan bisa mengambil pekerjaan berbayar dengan tarif hingga Rp50.000 per tugas. Batas tarif naik setelah jumlah check-in mencapai tingkat berikutnya. Kamu bisa melihat tingkat, kemajuan, dan keterampilan yang tercatat di Profil. Pekerjaan simulasi bisa dicoba mulai Tingkat 1 tanpa upah sungguhan. <a href="https://github.com/Elnathz/pulih/blob/e08a4f6a1e2f5a1e14365b816a167f23be4749f2/docs/decisions.md#L56">Aturan Tingkat Karya</a>.</p>

### Dukungan komunitas dan pendamping

<p align="justify" style="text-align: justify;">Di Ruang Cerita, kamu bisa membaca pengalaman orang lain atau menulis ceritamu sendiri. Ada ruang umum dan empat kelompok bertema pemulihan, keluarga, keuangan, dan produktivitas. Moderator memeriksa kiriman sebelum tayang. Kamu juga bisa memberi dukungan, menyimpan kiriman, memblokir akun, atau melapor jika ada konten yang mengganggu.</p>

<p align="justify" style="text-align: justify;">Kalau ingin mencari pendamping, halaman Konsultasi menampilkan profil dan pilihan jadwal. Kamu bisa membedakan sesi perkenalan gratis dari sesi pendampingan berbayar di luar aplikasi. Profil dan jadwal demo bertanda simulasi. Halaman Bantuan juga menyediakan jalur ke layanan resmi. <a href="https://healing119.id/">Healing119</a>, <a href="https://sikapiuangmu.ojk.go.id/">Sikapi Uangmu</a>.</p>

<p align="justify" style="text-align: justify;">Saat mengerjakan tugas Karya, kamu bisa bertanya kepada mitra lewat ruang percakapan untuk tugas itu. Kamu dapat melihat status pesan atau mengirim foto secara privat. Percakapan masuk ke Riwayat setelah pembayaran dikonfirmasi.</p>

### Perlindungan digital dan tata kelola

<p align="justify" style="text-align: justify;">Lewat Lapor Judol, kamu bisa melaporkan dugaan situs atau aktivitas judi online tanpa harus membuka ulang alamat yang dilaporkan. Tamu bisa meminta kode pelacakan saat mengirim laporan. Jika masuk dengan akun, kamu bisa melihat riwayat dan melampirkan bukti secara privat. Untuk melapor langsung ke lembaga terkait, Pulih menyediakan tautan ke kanal resmi. <a href="https://aduankonten.id/">AduanKonten</a>, <a href="https://cekrekening.id/">CekRekening</a>.</p>

<p align="justify" style="text-align: justify;">Pulih membatasi akses berdasarkan peran dan kepemilikan catatan. Notifikasi memakai judul netral agar isi pesan, catatan, dan angka keuangan tidak tampil di pengingat. Admin memeriksa konten dan laporan melalui Pusat Moderasi, dengan alasan keputusan dan sanksi yang dicatat. <a href="docs/legal/privacy-v1.md">Kebijakan Privasi</a>.</p>

## Dasar riset, regulasi, dan rujukan resmi

| Acuan                                           | Pengaruhnya pada Pulih                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| ----------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| R1–R2. Dampak judi                             | Risiko terhadap penghidupan, relasi, dan akses bantuan menjadi alasan menghubungkan pemulihan kebiasaan dengan dukungan ekonomi. [WHO](https://www.who.int/news-room/fact-sheets/detail/gambling), [PPATK](https://www.ppatk.go.id/publikasi/read/287/analisis-strategis---dampak-sosial-judi-online.html).                                                                                                                                                                      |
| R3–R5. Dukungan digital saat dibutuhkan        | Protokol uji kelayakan di Indonesia, uji acak intervensi mandiri, dan studi kelayakan *GamblingLess* memberi konteks untuk Jeda yang singkat dan mudah dibuka saat dorongan muncul. [F1000Research](https://doi.org/10.12688/f1000research.151009.2), [JAMA Network Open](https://doi.org/10.1001/jamanetworkopen.2024.17282), [JMIR](https://doi.org/10.2196/25786).                                                                                                           |
| R6. Penguatan perilaku                          | Studi kasus *Contingency Management* membantu membentuk gagasan tentang penguatan langkah produktif. Di Pulih, upah berasal dari hasil kerja yang diterima. [Psychiatry Research Case Reports](https://doi.org/10.1016/j.psycr.2024.100227).                                                                                                                                                                                                                                  |
| R7. Rentetan yang terputus                      | Penelitian tentang keputusan setelah rentetan terputus mendasari pemisahan rentetan aktif dan pencapaian kumulatif, serta pilihan menyembunyikan angka. [Journal of Consumer Research](https://doi.org/10.1093/jcr/ucac029).                                                                                                                                                                                                                                                    |
| R8. Pembanding produk                           | Materi edukasi publik menjadi pembanding. Pulih menambahkan langkah saat dorongan muncul dan alat untuk menata kebiasaan serta ekonomi. [Judi Pasti Rugi](https://judipastirugi.com/).                                                                                                                                                                                                                                                                                          |
| R9–R11. Akses bantuan, pelaporan, dan refleksi | NICE membahas stigma dan akses bantuan. Validasi SOGS Indonesia menjadi bahan telaah instrumen, sedangkan Kenali Diri tetap tanpa skor. Pulih menyediakan rujukan langsung ke kanal yang sesuai. [NICE NG248](https://www.nice.org.uk/guidance/NG248/chapter/recommendations), [Healing119](https://healing119.id/), [AduanKonten](https://aduankonten.id/), [CekRekening](https://cekrekening.id/), [validasi SOGS Indonesia](https://pmc.ncbi.nlm.nih.gov/articles/PMC12223672/). |
| R12–R13. Privasi dan aturan lomba              | Pelindungan data diterapkan lewat skema privat `pulih_private`, persetujuan berversi, dan enkripsi di aplikasi. Aturan lomba mendasari penggunaan aset tim dan penyajian bukti demo. [SDG 3](https://sdgs.un.org/goals/goal3), [UU PDP No. 27/2022](https://peraturan.bpk.go.id/Details/229798/uu-no-27-tahun-2022), [Rulebook Umum](docs/Rulebook-General.md), [Rulebook Web Application](docs/Rulebook-WebApp.md).                                                             |
| R14–R15. Batas layanan profesional             | Regulasi kesehatan dan psikologi menjadi dasar batas layanan bantu diri serta kebutuhan verifikasi pendamping sebelum membuka layanan nyata. [UU Kesehatan No. 17/2023](https://jdih.kemkes.go.id/documents/law-of-the-republic-of-indonesia-number-17-of-2023), [Permenkes No. 13/2025](https://jdih.kemkes.go.id/documents/peraturan-menteri-kesehatan-nomor-13-tahun-2025), [UU Psikologi No. 23/2022](https://peraturan.bpk.go.id/Details/218816/uu-no-23-tahun-2022).        |

<p align="justify" style="text-align: justify;">Acuan tersebut membentuk pilihan desain. Efektivitas klinis Pulih sendiri belum diuji. Daftar sumber lengkap ada di <a href="docs/PRD.md#9-referensi">PRD §9</a>.</p>

## Cara juri mencoba Pulih

### Masuk dengan akun demo

<p align="justify" style="text-align: justify;">Buka <a href="https://mulaipulih.my.id/login">halaman masuk Pulih</a>. Pilih akun sesuai alur yang ingin diuji, lalu masuk dengan email di bawah dan kata sandi penjurian dari tim. Pengujian dilakukan langsung di peramban. Password yang digunakan adalah: <b/>Demopulih123*</b></p>

| Peran                   | Email masuk                  | Nama pengguna | Yang bisa dicoba                                                            |
| ----------------------- | ---------------------------- | ------------- | --------------------------------------------------------------------------- |
| Pengguna dengan riwayat | userbudi@mulaipulih.my.id    | userbudi      | Buka Beranda, lihat riwayat Nyala dan Keuangan, lalu lanjutkan tugas Karya. |
| Pengguna baru           | usersari@mulaipulih.my.id    | usersari      | Isi Nyala dan lihat syarat membuka tugas Karya.                             |
| Mitra                   | mitra@mulaipulih.my.id       | mitrademo     | Tinjau pekerjaan, minta revisi, dan catat pembayaran simulasi.              |
| Profesional             | profesional@mulaipulih.my.id | profesional   | Kelola jadwal dan lihat janji temu simulasi.                                |
| Admin moderasi          | admin1@mulaipulih.my.id      | admin1        | Buka Pusat Moderasi untuk meninjau kiriman dan laporan.                     |
| Admin pemeriksa kedua   | admin2@mulaipulih.my.id      | admin2        | Uji peninjauan yang perlu dilakukan oleh admin kedua.                       |

### Coba tanpa akun

<p align="justify" style="text-align: justify;">Buka <a href="https://mulaipulih.my.id">Pulih</a> untuk mencoba <a href="https://mulaipulih.my.id/jeda">Jeda</a>, <a href="https://mulaipulih.my.id/edukasi">Edukasi</a>, <a href="https://mulaipulih.my.id/skrining">Kenali Diri</a>, atau <a href="https://mulaipulih.my.id/bantuan">Bantuan</a>. Selama rilis masih ditinjau, buka <a href="https://dev.mulaipulih.my.id/kalkulator">Kalkulator</a> dan <a href="https://dev.mulaipulih.my.id/lapor">Lapor Judol</a> di versi uji. Saat mencoba formulir pelaporan, berhenti sebelum mengirim laporan uji.</p>

### Buat akun sendiri

<p align="justify" style="text-align: justify;">Buka <a href="https://mulaipulih.my.id/register">Daftar</a> atau masuk dengan Google dari <a href="https://mulaipulih.my.id/login">halaman Masuk</a>. Setelah konfirmasi usia dan persetujuan, coba Nyala, Karya, dan Keuangan dengan data buatan sendiri.</p>

## Dokumentasi API

<p align="justify" style="text-align: justify;">API memakai awalan <code>/api/v1</code>. Hasil sukses dikirim sebagai <code>{ data, meta }</code> dengan <code>meta</code> bila diperlukan. Galat memiliki <code>code</code>, <code>message</code>, dan <code>requestId</code>. Daftar yang mendukung paginasi mengembalikan kursor halaman berikutnya. Operasi simpan tertentu butuh <code>Idempotency-Key</code> agar pengulangan permintaan yang sama tidak menggandakan hasil. Respons data privat memakai <code>Cache-Control: no-store</code> dan pembaruan Chat Karya memakai Socket.IO di <code>/socket.io</code>.</p>

1. Buka Postman, klik **Import**, pilih [koleksi Pulih](docs/api/pulih.postman_collection.json), lalu klik **Import** jika diminta. [OpenAPI](docs/api/openapi.json) juga bisa diimpor untuk menelusuri definisinya.
2. Buka **Variables** pada koleksi. `baseUrl` sudah mengarah ke `http://localhost:3001/api/v1`. Untuk lingkungan uji gunakan `https://api-dev.mulaipulih.my.id/api/v1`. Untuk produksi gunakan `https://api.mulaipulih.my.id/api/v1` dan mulai dari permintaan baca seperti `GET /health`.
3. Klik **Send** pada `GET /health`. Untuk permintaan yang memerlukan akun, isi `accessToken` di lingkungan pribadi Postman dengan token Supabase dari sesi pada lingkungan yang sama. Isi parameter dan nilai tubuh permintaan sesuai contoh pada skema. Koleksi menyediakan `{{$guid}}` untuk permintaan dengan `Idempotency-Key`. Saat mengulang permintaan yang sama, gunakan kembali nilai kunci pertama secara eksplisit. Untuk cek laporan sebagai tamu, aktifkan `X-Report-Token` dan biarkan `Authorization` nonaktif.

<p align="justify" style="text-align: justify;">Swagger interaktif tersedia di <a href="http://localhost:3001/docs">localhost:3001/docs</a> saat API lokal berjalan. Jalankan <code>pnpm --filter @pulih/api docs:generate</code> untuk memperbarui kedua berkas dari definisi API yang sama.</p>

| Grup                              | Awalan setelah `/api/v1`                                        | Isi                                                    |
| --------------------------------- | ----------------------------------------------------------------- | ------------------------------------------------------ |
| Status layanan                    | `/health`                                                       | Pemeriksaan apakah API menjawab.                       |
| Akun dan persetujuan              | `/me`                                                           | Profil dan versi persetujuan.                          |
| Edukasi                           | `/education`, `/admin/articles`                               | Artikel publik dan pemeriksaan editorial.              |
| Nyala, Beranda, Jeda, Kenali Diri | `/recovery`, `/dashboard`, `/interventions`, `/screening` | Catatan harian, ringkasan, panduan, dan mode refleksi. |
| Keuangan                          | `/finance`                                                      | Transaksi, utang, target dana, dan Payday Checklist.   |
| Karya                             | `/karya`, `/partner`, `/admin`, `/uploads`                | Katalog, penugasan, peninjauan, dan berkas privat.     |
| Ruang Cerita                      | `/community`                                                    | Kiriman, komentar, dukungan, blokir, dan Circles.      |
| Konsultasi                        | `/professionals`, `/professional`, `/appointments`          | Direktori, slot, dan janji temu.                       |
| Chat dan notifikasi               | `/conversations`, `/notifications`                            | Pesan penugasan, status baca, dan notifikasi.          |
| Laporan dan moderasi              | `/reports`, `/moderation`                                     | Laporan judi, antrean moderasi, keputusan, dan sanksi. |

## Arsitektur, keamanan, dan pengujian

- `apps/web` menjalankan Next.js 16.4.6 dengan App Router, Tailwind, shadcn/ui, TanStack Query, React Hook Form, dan Zod.
- `apps/api` menjalankan REST dan Socket.IO di NestJS 12. Prisma 7 memetakan 59 model tabel ke PostgreSQL/Supabase di skema `pulih_private`. Folder Prisma memuat 28 migrasi.
- `packages/contracts` menyimpan tipe yang dipakai bersama dan dibentuk dari OpenAPI. `infra`, `compose.prod.yml`, dan `.github/workflows` memuat konfigurasi untuk membangun, menerbitkan, dan menjalankan aplikasi.
- `pulih_runtime` diberi izin seperlunya dan tidak punya hak `DELETE` pada tabel inti, finansial, dan audit. Data sensitif yang ditetapkan dienkripsi di aplikasi dengan AES-256-GCM dan konteks rekamannya (AAD). Berkas privat hanya bisa diakses lewat tautan bertanda tangan yang berumur pendek setelah izin diperiksa.
- GitHub Actions menjalankan pemeriksaan serta membangun image ke GitHub Container Registry (GHCR). VPS DEPA menjalankan image Docker dan Caddy menangani HTTPS. [Desain teknis](docs/TDD.md), [panduan operasi](docs/release/wbs-7-7-production-runbook.md).

### Jalankan lokal

<details>
<summary>Petunjuk untuk pengembang</summary>

<p align="justify" style="text-align: justify;">Gunakan Git, Node.js <code>26.12.0</code>, pnpm <code>12.23.0</code>, dan akses ke lingkungan Supabase pengembangan yang sudah disiapkan. Dari PowerShell:</p>

```powershell
git clone https://github.com/Elnathz/pulih.git
cd pulih
pnpm install --frozen-lockfile
Copy-Item apps/api/.env.example apps/api/.env
Copy-Item apps/web/.env.example apps/web/.env.local
```

<p align="justify" style="text-align: justify;">Perintah salin di atas untuk pemasangan baru. Isi kedua berkas lokal mengikuti <a href="docs/SETUP.md">panduan Supabase</a>. Jalankan <code>pnpm dev</code>, lalu buka <a href="http://localhost:3000">web lokal</a> dan <a href="http://localhost:3001/api/v1/health">status API lokal</a>.</p>

| Perintah                                     | Kegunaan                                                                                  |
| -------------------------------------------- | ----------------------------------------------------------------------------------------- |
| `pnpm lint`                                | Periksa aturan penulisan kode di semua paket.                                             |
| `pnpm typecheck`                           | Periksa tipe TypeScript.                                                                  |
| `pnpm test`                                | Jalankan tes unit dan komponen Vitest.                                                    |
| `pnpm test:e2e`                            | Uji alur HTTP API dari permintaan sampai respons.                                         |
| `pnpm --filter @pulih/web test:e2e`        | Uji web memakai Playwright Chromium. Atur `PLAYWRIGHT_BASE_URL` bila menguji web lokal. |
| `pnpm build`                               | Bangun paket kontrak, API, dan web.                                                       |
| `pnpm --filter @pulih/api contracts:check` | Cek kesesuaian tipe bersama dengan OpenAPI.                                               |
| `pnpm --filter @pulih/api docs:generate`   | Perbarui OpenAPI dan koleksi Postman.                                                     |
| `pnpm --filter @pulih/api db:status`       | Lihat status migrasi pada database pengembangan.                                          |
| `pnpm --filter @pulih/api db:migrate`      | Terapkan migrasi pada database pengembangan yang dituju.                                  |
| `pnpm --filter @pulih/api db:seed`         | Siapkan peran dasar sebelum memuat contoh demo.                                           |

<p align="justify" style="text-align: justify;">Pemeriksaan khusus memakai database pengembangan dan data sintetis. <code>WBS61_SECURITY_DB_TEST=1</code> menguji izin database. <code>WBS61_CONCURRENCY_TEST=1</code> menguji operasi yang dapat berjalan bersamaan, seperti check-in dan pembayaran utang. <code>node apps/api/scripts/load-test-p0.mjs</code> mengukur beban pada target uji yang ditetapkan. <a href="docs/SETUP.md">Panduan pengaturan</a>, <a href="docs/performance/wbs-6-5-load-test-report.md">laporan uji beban</a>.</p>

</details>

### Indeks dokumen

- **Produk dan aturan lomba** [PRD](docs/PRD.md), [TDD](docs/TDD.md), [log keputusan](docs/decisions.md), [panduan kerja tim](AGENTS.md), [Rulebook Umum](docs/Rulebook-General.md), [Rulebook Web Application](docs/Rulebook-WebApp.md).
- **Desain dan demo** [brief UI/UX](docs/UI-UX-Brief.md), [inventaris aset](docs/design/ASSETS.md), [token desain](docs/design/tokens.md), [keadaan galat](docs/design/error-and-not-found-states.md), [tinjauan salinan dan rujukan](docs/design/copy-and-referral-review.md), [batas fitur lanjutan](docs/design/p1-design-and-gate-notes.md), [aturan Karya](docs/design/karya-validation-sop.md), [panduan UAT](docs/design/uat-scenarios-and-demo-pack.md), [naskah video](docs/release/wbs-7-4-video-demo-pack.md), [subtitle Indonesia](docs/release/wbs-7-4-subtitles-id.srt).
- **Privasi dan ketentuan** [Kebijakan Privasi](docs/legal/privacy-v1.md), [Ketentuan Penggunaan](docs/legal/terms-v1.md).
- **Penyiapan dan hasil pemeriksaan** [pengaturan lokal dan CI/CD](docs/SETUP.md), [laporan Playwright](docs/release/wbs-6-2-e2e-report.md), [triase UAT dan rilis](docs/release/wbs-6-3-uat-triage-and-release-checklist.md), [backup, pemulihan, dan pantauan](docs/release/wbs-6-4-backup-rollback-monitoring.md), [uji beban](docs/performance/wbs-6-5-load-test-report.md), [kesiapan produksi](docs/release/wbs-7-1-production-readiness.md), [pemeriksaan produksi](docs/release/wbs-7-3-production-smoke.md), [uji panduan juri](docs/release/wbs-7-6-readme-walkthrough.md), [panduan operasi produksi](docs/release/wbs-7-7-production-runbook.md).
- **Serah terima dan catatan kerja** [Farros](docs/handoff/farros.md), [Iqbal](docs/handoff/iqbal.md), [Satria](docs/handoff/satria.md), [rencana](docs/superpowers/plans/), [rancangan](docs/superpowers/specs/).
