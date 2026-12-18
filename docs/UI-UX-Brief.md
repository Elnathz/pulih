# Pulih: UI/UX Design Brief dan Panduan Serah Terima

| | |
|---|---|
| Untuk | Satria (UI/UX dan DevOps) |
| Tim | Tiga Mahasiswa Melawan Bandar |
| Kompetisi | TECHCOMFEST 2027, Web Application |
| Versi | 1.2, draft untuk review, 28 November 2026 |
| Reviewer | Farros (produk, keamanan, rilis) dan Iqbal (frontend dan kelayakan) |
| Catatan | Pulih adalah nama kerja, bukan merek final |

Mulailah dari bagian 1 sampai 3. Gunakan WBS, tab Checklist, filter PIC Satria, lalu kirim hasil setiap paket kepada Iqbal tanpa menunggu semua halaman selesai. Dokumen ini tidak menggantikan PRD atau TDD. Jika ada perbedaan kebutuhan atau tanggal, konfirmasi ke Farros dan pakai WBS terbaru.

## 1. Tujuan produk dan batas desain

Pulih adalah platform dukungan pemulihan judi online dan digital wellbeing untuk pengguna dewasa. Tujuan desainnya: pengguna bisa mencari bantuan dengan cepat, membangun rutinitas pemulihan, mengelola keuangan, dan menemukan kesempatan produktif lewat Karya. Produk ini bukan terapi klinis, bukan dompet digital, dan tidak menjamin kesembuhan atau penghasilan.

Persona awal (hipotesis):
- Pengguna yang terdorong berjudi saat stres atau gajian.
- Pengguna yang ingin menata pengeluaran dan mencari kerja.
- Mitra pemberi tugas.

Jangan memakai data pasien atau wawancara sensitif tanpa prosedur yang disetujui. Gunakan persona dan data fiktif untuk kompetisi.

Prioritas pengalaman:
- Jeda bisa dicapai dari halaman publik tanpa login dalam maksimal dua tindakan.
- Check-in sederhana dan tidak menghakimi.
- Informasi upah dan pekerjaan transparan.
- Layar privat tidak membuka data kesehatan atau keuangan kepada mitra.

Aturan lomba yang memengaruhi desain (Rulebook Web Application):
- UI/UX dan estetika visual bernilai 25%, dan ada penghargaan Best Visual Aesthetics. Konsistensi tata letak, skema warna, dan tipografi dinilai.
- Dilarang memakai template. Tata letak dan identitas visual harus orisinal.
- Ikon, logo, font, dan aset lain disediakan sendiri oleh tim, jadi lisensinya harus jelas.
- Dilarang konten SARA, pornografi, dan promosi.

## 2. Yang dikerjakan lebih dulu

### 28 sampai 30 November: eksplorasi dan keputusan arah

- Buat file Figma bersama, moodboard minimal 6 referensi yang diberi anotasi, dan 1 sampai 2 persona fiktif. Untuk setiap referensi tulis bagian yang diadaptasi dan yang dihindari.
- Susun dua arah visual sebagai alternatif untuk dibandingkan:
  - Arah A: tenang dan editorial, nuansa grounded wellbeing.
  - Arah B: modern bergaya layanan publik, nuansa social impact.
  Tunjukkan hero, satu kartu, satu form, dan kerangka dashboard untuk masing-masing arah.
- Review singkat bersama Farros dan Iqbal. Pilih satu arah berdasarkan kepercayaan, aksesibilitas, waktu implementasi, dan konsistensi. Simpan keputusannya di Figma.

### 1 sampai 2 Desember: fondasi dan serah terima pertama

- 1 Desember: sitemap, alur pengguna, low-fi auth dan shell aplikasi, 2 sampai 3 konsep logo, pilihan warna dan font, serta token tata letak. Berikan draf shell dan token ke Iqbal segera.
- 2 Desember: pustaka komponen, aset, prototipe landing, edukasi, dan auth. Berikan tautan frame, variasi keadaan, dan catatan responsif. Ini mencakup WBS 1.3, 1.4, 2.11.1, dan 2.11.2.
- Paralel: setup DEPA, SSH, firewall, dan rencana domain (2 Des), Docker dan Caddy (3 Des), staging Vercel dan CI GHCR (4 Des). Jangan menunda serah terima desain karena deployment. Minta review teknis ke Farros.

## 3. Identitas merek dan design system

Nuansa yang dituju: hangat, tenang, dewasa, seperti aplikasi produktivitas dengan komposisi editorial di halaman publik. Hindari tampilan kasino, neon, ikon koin atau slot, confetti hadiah, animasi agresif, gradien dekoratif berlebihan, dan pola keterlibatan yang memicu perilaku kompulsif.

### Palet warna, font, dan ukuran

Semua ini belum ditetapkan. Satria menentukannya lewat riset (WBS 1.2 dan 1.4), lalu tim menyetujuinya sebelum dikunci. Jangan memakai nilai warna, nama font, atau skala ukuran dari dokumen lain sebagai patokan.

Yang sudah disepakati hanya aturannya:
- Tema terang diprioritaskan.
- Target kontras WCAG AA: teks biasa 4,5 banding 1, teks besar 3 banding 1. Uji pasangan warna latar dan teks. Warna tidak boleh menjadi satu-satunya penanda status.
- Fokus keyboard harus terlihat dan animasi menghormati reduced motion.
- Angka keuangan memakai tabular numerals.
- Font dipilih dengan lisensi yang tercatat, mendukung bahasa Indonesia, dan hanya berat huruf yang benar-benar dipakai.
- Frame wajib 360 dan 1440 px untuk pola utama, 768 px diaudit. Navigasi bawah atau menu ringkas di mobile dan sidebar di desktop untuk workspace. Jangan mengunci tinggi kartu sampai isinya terpotong.
- Target area sentuh utama 44 x 44 px.

Setelah disetujui, nilainya dicatat di `docs/design/tokens.md`, dan komponen memakai token semantik lewat tema Tailwind dan shadcn.

### Logo dan aset

- 2 sampai 3 konsep logo orisinal, satu dipilih bersama. Wordmark dan logomark, versi horizontal dan bertumpuk bila perlu, monokrom, terang dan gelap, SVG dan PNG transparan, favicon 32 px, ikon aplikasi 192 dan 512 px bila dipakai.
- Hindari simbol slot, kartu, uang, dan logo rumah sakit.
- Ilustrasi orisinal untuk hero, bantuan, dan keadaan kosong. Ikon UI memakai Lucide.
- Siapkan gambar OG 1200 x 630 dan thumbnail video demo.
- Catat sumber, lisensi, dan atribusi setiap aset di `docs/design/ASSETS.md`. Jangan mengambil gambar promosi judi.

### Komponen dan variasi

- Komponen: button, input, textarea, select, radio dan checkbox, pencarian, dialog, toast, tabs, navigasi, sidebar, kartu, badge status, tabel, paginasi, unggah berkas, progres dan kalender, grafik, skeleton, dan keadaan kosong.
- Variasi: default, hover, focus-visible, disabled, loading, error, success.
- Keadaan layar: kosong, izin ditolak, offline dan coba lagi, pending moderasi, konflik, fitur tidak tersedia.
- Gunakan Auto Layout, variables atau styles, constraints, properti komponen, dan nama semantik. Petakan ke shadcn/ui dan Tailwind. Jangan membuat komponen baru jika variasi komponen lama sudah cukup.

## 4. Referensi desain dan cara memakainya

Referensi dipakai untuk mempelajari pola, bukan menyalin identitas, aset, atau tata letak utuh.

| Referensi | Dipakai untuk |
|---|---|
| [Judi Pasti Rugi](https://judipastirugi.com/) | Struktur edukasi, bantuan, dan rujukan lokal. Jangan menyalin logo atau tata letak |
| [Headspace](https://www.headspace.com/) | Nada visual wellbeing, ilustrasi sederhana, ruang kosong, bantuan yang mudah ditemukan |
| [Linear](https://linear.app/now/how-we-redesigned-the-linear-ui) | Struktur workspace Karya dan admin: sidebar, status, panel detail, tabel yang rapi |
| [shadcn/ui Dashboard](https://ui.shadcn.com/examples/dashboard) | Pola sidebar, kartu, grafik, dan tabel yang bisa dipakai ulang. Bukan identitas visual |
| [YNAB](https://www.ynab.com/guide/foundations-the-ynab-method) | Pengelompokan alokasi, transaksi, dan target. Hindari penonjolan saldo seperti aplikasi spekulasi |
| [GOV.UK Design System](https://design-system.service.gov.uk/patterns/question-pages/) | Satu pertanyaan per langkah bila cocok, ringkasan galat, label form yang jelas, navigasi kembali |

Contoh komposisi konseptual:
- Landing: navigasi sederhana, hero dengan tagline usulan "Masa depan bukan taruhan", tombol Butuh Jeda dan Kenali Diri, ilustrasi perjalanan, tiga pilar manfaat, edukasi dan bantuan.
- Dashboard: tindakan harian di atas, check-in dan Jeda mudah dijangkau, dua streak yang berbeda, tren pemulihan, dan target keuangan.
- Workspace Karya: header status dan ketentuan, tab instruksi, submission, review, dan pembayaran, serta linimasa aktivitas. Chat hanya jika P1 aktif.

Lihat PRD bagian 10 untuk wireframe konseptual. Satria wajib membuat moodboard teranotasi sendiri di Figma. Contoh di atas bukan aset final.

## 5. Inventaris layar dan tenggat serah terima

Semua tanggal tahun 2026 dan memakai hari kalender, termasuk akhir pekan. Tenggat mengikuti tab Checklist di WBS. Buat versi desktop dan mobile serta keadaan yang relevan, jangan mendesain ulang semua variasi dari nol. Review memprioritaskan P0 dan P1 tidak boleh menghambat rilis.

### 2 Desember: publik, edukasi, dan auth (F00, F01, WBS 2.11.1 dan 2.11.2)

- Landing, bantuan dan FAQ, daftar dan detail artikel, pencarian dan hasil kosong, kalkulator dampak, rujukan. Hero dengan tombol Jeda tanpa login. Sumber artikel dan estimasi kalkulator harus jelas.
- Login, registrasi, verifikasi dan reset, konfirmasi 18 tahun ke atas dan consent, onboarding nama samaran dan zona waktu, validasi, logout, dan sesi kedaluwarsa. Jangan meminta identitas melebihi kebutuhan.

### 3 Desember: skrining dan Jeda (F09, F11, WBS 2.11.3 dan 2.11.4)

- Skrining: pengantar privasi, pilihan anonim atau personal, langkah pertanyaan, lewati dan kembali, progres, hasil yang disetujui atau refleksi tanpa skor, dan rujukan. Jangan menampilkan diagnosis. Guest tidak menyimpan jawaban.
- Jeda: pintu masuk, pemilihan pemicu, langkah bantuan singkat, refleksi, dukungan resmi, selesai, dan koneksi gagal atau fallback. Akses publik, tindakan utama jelas, dan tidak bergantung pada login.

### 4 Desember: Nyala, dashboard, pengaturan, dan feed (F03, F10, F02, WBS 2.11.5, 2.11.6, 3.5.1)

- Check-in: status judi ya, tidak, atau lewati, dorongan 0 sampai 10, suasana hati dan pemicu serta catatan opsional, ubah, konfirmasi, dan galat atau duplikat.
- Kalender dan dua streak (check-in dan bebas judi menurut laporan sendiri), milestone permanen, hari kosong atau tidak diketahui, dan relapse tanpa hukuman visual.
- Dashboard: tindakan harian, Jeda, status check-in, tren atau kosong, target, serta pengaturan privasi dan profil. Data pribadi diberi label jelas dan tidak ada skor klinis prediktif.
- Ruang Cerita: feed kronologis, composer, thread dan komentar, dukungan, bookmark, lapor dan block, pending atau ditolak, dan baca saja bila moderator belum siap. Tidak ada DM antarpengguna dan tidak ada tautan judi yang bisa diklik.

### 5 Desember: moderasi, admin, dan penemuan Karya (F14, F04, WBS 3.5.2 dan 3.5.3)

- Panel Admin: artikel dan verifikasi mitra. Pusat Moderasi di `/admin/moderasi` memuat antrean, filter dan detail, alasan keputusan, laporan, sanksi, feature flag, dan audit. Tidak ada akses otomatis ke catatan kesehatan atau keuangan.
- Penemuan Karya: daftar, filter, detail, tarif tetap, syarat, estimasi usaha, tenggat, kuota, konfirmasi klaim, pekerjaan penuh atau tidak tersedia, serta sandbox dan keadaan kosong. Mitra tidak melihat data pemulihan.

### 6 Desember: workspace Karya dan keuangan (F04, F05, WBS 3.5.4 sampai 3.5.8)

- Pekerja: instruksi, status assignment, unggah dan versi dan submit, revisi, persetujuan, bukti pembayaran, konfirmasi pekerja, sengketa, dan riwayat. Bukti pembayaran bukan Paid. Tidak ada dompet atau escrow.
- Mitra: editor pekerjaan, gerbang pendanaan dan verifikasi, publikasi, review dan revisi dan setuju, bukti pembayaran, konflik dan galat. Semua aksi mengikuti state machine di TDD.
- Keuangan: ringkasan, ledger, tambah dan ubah dan hapus transaksi, kategori dan grafik, detail utang dan pembayaran, tujuan tabungan, impor Karya dengan consent, aktual versus estimasi, defisit, kosong, dan galat. Jangan tampil seolah terhubung ke bank.
- Serahkan paket lengkap berisi tautan Figma, pemetaan komponen, catatan responsif, anotasi interaksi, dan ekspor aset.

### 12 Desember: fitur P1 bila disetujui (WBS 5.13.1 sampai 5.13.3)

- Progressive benefits dan level kompetensi serta payday plan. Upah tidak dihubungkan dengan streak bebas judi.
- Chat pekerjaan yang terikat konteks, percakapan yang ditutup, dan reconnect.
- Booking profesional terverifikasi, slot tidak tersedia, pembatalan dan konfirmasi, serta rujukan cadangan. Tidak ada chat terapi di MVP.
- Recovery Circles berbasis thread dan pelaporan privat: kategori, unggah bukti, status penerimaan, target tidak bisa diklik.
- Jangan membuka fitur yang belum punya gerbang operasional.

## 6. File Figma dan penamaan

Gunakan satu file Figma bersama. Susunan halaman:

| Halaman | Isi |
|---|---|
| 00 Cover dan Changelog | Sampul dan catatan perubahan |
| 01 Riset dan Moodboard | Riset dan referensi |
| 02 Foundations | Merek, logo, warna, tipografi, spasi |
| 03 Components | Komponen |
| 04 Public dan Authentication | Halaman publik dan auth |
| 05 Recovery | Pemulihan |
| 06 Community dan Admin | Komunitas, moderasi, admin |
| 07 Karya | Karya |
| 08 Financial Recovery | Keuangan |
| 09 P1 Features | Fitur P1 |
| 10 QA dan Handoff | QA dan serah terima |

Aturan penamaan:
- Nama frame: `F03 / Check-in / Mobile / Default` atau `F04 / Worker / Desktop / Revision requested`.
- Nama komponen: `Button/Primary`, `Input/Text`, `Badge/Status`.
- Tandai status: Draft, Ready for Review, Approved, Implemented, QA.
- Cantumkan ID WBS, tanggal, dan tautan frame, bukan hanya tangkapan layar.

Ekspor aset: `assets/brand`, `assets/illustrations`, `assets/icons-custom`, `assets/social`. Gunakan nama kebab-case dan SVG atau PNG yang dioptimalkan. Catat ukuran, teks alternatif, lisensi atau sumber, dan varian. Jangan mengekspor seluruh UI sebagai gambar.

## 7. Serah terima ke Iqbal dan review Farros

Alur setiap paket:
1. Farros memberi kebutuhan, aturan bisnis, dan kontrak API.
2. Satria membuat alur dan frame.
3. Review bersama.
4. Iqbal mengimplementasikan dari frame yang disetujui.
5. Satria melakukan QA desain.
6. Farros memvalidasi fungsi dan keamanan.
7. WBS diperbarui.

Mulai dengan low-fi dan token untuk shell dan jangan menunggu seluruh Figma. Perubahan setelah serah terima dicatat dan dikomunikasikan.

Daftar periksa serah terima:
- Tautan frame dan prototipe.
- Role dan route.
- ID WBS dan FR.
- Tata letak responsif.
- Komponen dan token.
- Contoh data atau DTO yang dibutuhkan.
- Aksi dan navigasi.
- Keadaan galat, kosong, dan memuat.
- Ekspor aset.
- Catatan aksesibilitas.
- Copy final dan gerbang reviewer.

Iqbal mengonfirmasi kelayakan dan Farros mengesahkan aturan bisnis. Jika data API belum tersedia, pakai data tiruan sintetis berlabel.

Contoh format pesan:

```
[WBS 2.11.4 / F11 Jeda] Ready for review
Figma: <tautan frame>
Mobile 360 dan desktop 1440, pemilihan pemicu, langkah dukungan, fallback offline.
Komponen: Button/Primary, Alert/Info.
API: sesuai TDD.
Reviewer: Iqbal dan Farros.
Blocker: copy profesional belum disetujui, pakai fallback aman.
```

## 8. Definition of Done dan QA desain

- Sesuai PRD dan tidak menambah scope. Tautan Figma bisa dibuka, frame tertata dan responsif. Auto Layout, komponen, variables, dan keadaan yang relevan lengkap.
- Alur utama bisa diprototipekan. Teks Bahasa Indonesia jelas, tidak menghakimi, tanpa diagnosis, jaminan, atau pemicu perjudian. Copy klinis dan rujukan melewati gerbang reviewer, dengan fallback aman bila belum disetujui.
- Kontras, fokus, keyboard, teks alternatif, status dengan teks, reduced motion, dan area sentuh diperiksa. Grafik punya ringkasan teks. Tidak ada data pribadi asli.
- Ekspor aset dan serah terima tersedia, review Iqbal dan Farros tercatat. Perbarui tab Checklist dengan tautan bukti. Tugas induk baru selesai bila seluruh deliverable wajib lolos review.

Jadwal QA:
- 8 sampai 11 Des: audit staging di 360, 768, dan 1440 px (WBS 4.11).
- 10 Des: fixture dan skenario UAT siap (WBS 4.12).
- 15 Des: UAT dengan target 5 penguji memakai data sintetis, temuan aktual, dan retest (WBS 6.3).

Format laporan bug: route, viewport, tangkapan layar Figma versus staging, yang diharapkan dan yang terjadi, tingkat keparahan, PIC, status, dan bukti retest.

## 9. DevOps, demo, dan kapasitas

Satria adalah PIC deployment. Farros mereview keamanan, skema, secret, dan migrasi. Iqbal memverifikasi frontend. Gunakan SETUP.md bagian 6 dan 7: Ubuntu di DEPA, SSH key dan firewall, Docker Compose dan Caddy, GHCR dan GitHub Actions, Vercel, Cloudflare DNS, HTTPS dan WSS, dan health check. Build image di CI, bukan di VPS 2 GB. Jangan menyimpan secret di Drive atau WBS.

Jadwal:
- 4 Des: staging dan CI.
- 14 Des: latihan backup dan restore, rollback, dan monitoring.
- 17 Des: deploy produksi setelah persetujuan dan video demo selesai.
- 18 Des: runbook, serah terima, dan submission bersama.

Pastikan saldo, akses dua maintainer, dan uptime sampai final bila lolos. Rulebook tidak menyebut durasi atau format video demo, jadi tanyakan ke panitia lewat Farros. Video menyumbang 20% nilai.

Estimasi WBS untuk Satria: 125 jam P0 dan 12 jam P1, total 137 jam. Ini bukan jam aktual dan cukup padat untuk 21 hari. Gunakan templat komponen dan serah terima bertahap. Jika tertinggal, potong P1 lebih dulu, serahkan QA ringan ke orang lain, dan diskusikan dengan Farros. Jangan mengorbankan aksesibilitas, privasi, atau keadaan kritis.

## 10. Dokumen acuan dan tindakan pertama

- `PRD.md`: kebutuhan, arah desain, wireframe konseptual.
- `TDD.md`: bagian 7 dan 16 untuk kontrak frontend dan desain, bagian 10 untuk deployment.
- WBS dan Timeline (Google Sheet: https://docs.google.com/spreadsheets/d/1VcPWrpa_3GEu9cwD3m5oemro8VNmm8cFKUu1Y0YY4F0/edit): tab Milestone, Checklist, dan Kebutuhan dan Gate. Filter Satria dan isi tautan hasil.
- `SETUP.md`: lingkungan, CI/CD, VPS, dan pemecahan masalah.
- `AGENTS.md`: batasan untuk coding agent dan aturan serah terima teknis.
- `Rulebook-WebApp.md` dan `Rulebook-General.md`: aturan lomba.

Tindakan pertama: buat file Figma, bagikan akses edit dan lihat sesuai peran, buat moodboard dan dua arah visual. Jadwalkan review awal sebelum menetapkan logo dan token. Jangan menunggu nama merek final untuk mengerjakan struktur desain.
