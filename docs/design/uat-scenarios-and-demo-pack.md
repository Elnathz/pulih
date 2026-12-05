# Paket Skenario UAT, Fixture Sintetis, dan Materi Demo (WBS 4.12 / Checklist 4.12.1)

Tanggal: 5 Desember 2026
PIC: Satria (`dev-satria`)
Handoff ke: Farros (`dev-eln`, verifikasi aturan bisnis, keamanan, dan seed) dan Iqbal (`dev-iqbal`, acuan E2E, tampilan, dan uji alur UI)
Status: Siap review Farros dan Iqbal (WBS 4.12 / Checklist 4.12.1)
Acuan: `PRD.md` (F00 sampai F14, bagian 8.1 dan 10.7), `TDD.md` (bagian 3.1, 4.5, 5.1, 5.2, 6.2, 8, dan 11 `T00` sampai `T16`), `AGENTS.md` (bagian 4, 9, dan 14), `docs/decisions.md` (`D-015` sampai `D-030`), serta `docs/design/karya-validation-sop.md` (WBS 3.6 / Gate G03)

---

## 0. Aturan Emas Data Uji dan Batas Cakupan

1. **Nol data pribadi nyata**: Seluruh nama, email, transaksi, utang, cerita, dan bukti bayar pada dokumen ini bersifat sintetis. Dilarang memakai nomor HP asli, nomor rekening asli, email pribadi anggota tim, nama orang nyata, atau tangkapan layar situs judi nyata (`AGENTS.md` bagian 9 dan `TDD.md` bagian 8).
2. **Domain dan kredensial aman**: Seluruh email akun uji memakai domain cadangan RFC 2606 (`@pulih-uat.example.com`) atau domain dev yang sudah ada di `apps/api/prisma/seed-dev-education.mjs` (`@pulih-dev.example.com`). Kata sandi akun uji tidak ditulis di repositori dan hanya dibagikan lewat saluran privat tim saat sesi UAT.
3. **Jujur terhadap batas MVP P0 vs P1**:
   - Modul Karya berjalan pada jalur fallback resmi **Mode Sandbox Terlabel** (`demoOnly: true`, `fundingStatus: SANDBOX_FUNDED`) sesuai `docs/design/karya-validation-sop.md` (Gate G03).
   - `skillRequirements.minLevel` di Karya bersifat label informatif saja sampai WBS 5.1 (`user_skills`, P1), sehingga UAT P0 tidak mengharapkan penolakan klaim berdasarkan level.
   - Keputusan `REJECT` mitra memindahkan assignment ke `CANCELLED` yang belum termasuk `disputableStatuses` pada implementasi MVP (`karya.service.ts`), sehingga uji sengketa dibuka pada status `REVISION_REQUESTED`, `SUBMITTED`/`UNDER_REVIEW`, `AWAITING_PAYMENT`, atau `PROOF_SUBMITTED`.
   - `hide_streak` di Dashboard ditunda ke P1 (`D-028`, WBS 5.1) dan fitur P1 lain (`F06` booking `/professional`, `F07` Recovery Circles, `F08` Lapor Judol, `F12` level & benefit non-tunai, `F13` scoped chat) hanya diuji status gate atau dinonaktifkannya pada UAT P0 sampai benar-benar diimplementasikan.
   - Uji `T16` (backup/restore database terisolasi dan rollback digest GHCR) dicatat keterlacakannya di sini dan dieksekusi terpisah pada WBS 6.4.

---

## 1. Persona dan Akun Uji Sintetis per Peran

Gunakan matriks akun berikut pada lingkungan `dev` atau `staging` (bukan database kompetisi sebelum pembersihan):

| ID Akun | Peran (`roles`) | Username sintetis | Email sintetis | Tujuan utama UAT |
|---|---|---|---|---|
| `ACC-G` | Guest (tanpa sesi) | — | — | Landing, Edukasi & Kalkulator, Bantuan Resmi (`Healing119`), Jeda publik/offline, Skrining anonim |
| `ACC-U1` | `USER` (pekerja utama) | `uat_budi` | `uat.budi@pulih-uat.example.com` | Registrasi 18+, consent wajib/opsional, Nyala 8 hari (termasuk relapse & koreksi), Dashboard, Ruang Cerita, klaim & selesaikan Karya Sandbox, Keuangan/Utang/Tujuan |
| `ACC-U2` | `USER` (pengguna pembanding) | `uat_sari` | `uat.sari@pulih-uat.example.com` | Uji IDOR lintas akun (`403`/`404`), uji block dua arah di Ruang Cerita, dan uji perebutan slot terakhir `KRY-04` (`409 SLOT_UNAVAILABLE`) |
| `ACC-P1` | `USER`, `PARTNER` | `uat_mitra_aksara` | `uat.mitra@pulih-uat.example.com` | Pengajuan & profil mitra sintetis `Studio Sintetis Aksara (Sandbox)` (`demoOnly: true`), buat draf `KRY-01`..`KRY-06`, review kiriman, minta revisi, unggah bukti simulasi |
| `ACC-M1` | `USER`, `MODERATOR` | `uat_mod_nina` | `uat.mod@pulih-uat.example.com` | Antrean `/moderation`, setujui/tolak cerita `PENDING`, tindak laporan konten, suspend pengguna, dan verifikasi moderator tidak bisa membaca `/keuangan` milik `ACC-U1` |
| `ACC-A1` | `USER`, `ADMIN` | `admineln` (seed dev) atau `uat_admin_raka` | `admineln@pulih-dev.example.com` / `uat.admin1@pulih-uat.example.com` | Verifikasi mitra `ACC-P1`, review & publish pekerjaan `KRY-01`..`KRY-06`, resolusi sengketa Karya, kurasi artikel editorial |
| `ACC-A2` | `USER`, `ADMIN` | `adminiqbal` (seed dev) atau `uat_admin_tara` | `adminiqbal@pulih-dev.example.com` / `uat.admin2@pulih-uat.example.com` | Pasangan uji aturan anti self-approve (`403`) untuk publikasi artikel, verifikasi mitra/pekerjaan, dan anti self-resolution sengketa |

Catatan: Akun `admineln`, `adminiqbal`, dan `adminsatria` sudah tersedia otomatis bila `apps/api/prisma/seed-dev-education.mjs` dijalankan di lingkungan `dev`.

---

## 2. Paket Fixture Data Sintetis Siap Pakai

Seluruh nilai enum, kode kategori, dan panjang teks di bawah ini sudah dicocokkan dengan migrasi Prisma dan aturan validasi backend di `develop`.

### 2.1 Edukasi dan Kalkulator Dampak (`F01`)

- **Artikel terbit**: Gunakan 7 artikel bawaan `apps/api/prisma/seed-dev-education.mjs` (`memahami-pola-candu-judi-online`, `langkah-praktis-saat-dorongan-muncul`, `kanal-bantuan-resmi-dan-pelaporan-judi-online`, dll.) pada rute `/edukasi` dan `/edukasi/[slug]`.
- **Fixture Kalkulator Dampak** (`T01`):
  - Kasus valid acuan `TDD 11`: nominal per sesi = `50000`, frekuensi per bulan = `15` -> hasil wajib tepat `Rp 750.000` per bulan (`Rp 9.000.000` per tahun), tampil dengan angka tabular.
  - Kasus invalid wajib ditolak di UI: nominal negatif (`-50000`), frekuensi `0` atau huruf, atau angka melampaui batas wajar.
- **Fixture uji editorial admin (`T01`)**:
  - Draf artikel tanpa `sources` -> wajib ditolak saat publish.
  - Draf artikel yang ditulis `ACC-A1` lalu dicoba disetujui `ACC-A1` sendiri -> wajib ditolak (`403` anti self-approve).
  - Draf panduan dengan `requiresClinicalReview: true` tanpa tinjauan profesional -> wajib ditolak saat publish.

### 2.2 Jeda (`F11`) dan Skrining Anonim (`F09`)

- **5 pemicu resmi Jeda** (migrasi `20261201013000_intervention_jeda`, `D-026`): `MONEY_STRESS`, `STRESS`, `BOREDOM`, `PEER_INVITATION`, `OTHER` (semua `clinicalReviewed: false`, label non-klinis wajib tampil).
- **Kasus uji Jeda**:
  - Kasus J1 (Guest, dorongan sedang): pemicu `MONEY_STRESS`, `urgeLevel: 4`, lewati 1 langkah opsional, selesai -> tidak wajib login, tidak membuat sesi server.
  - Kasus J2 (Guest/User, distres berat): pemicu `STRESS`, `urgeLevel: 9` (melewati ambang `high_distress_threshold = 8`) -> rujukan krisis `Healing119` (`/bantuan`, `https://healing119.id/`) ditekankan (`emphasized: true`), dan tawaran menuju Karya **tidak boleh muncul** (`evaluateKaryaEligibility = false`).
  - Kasus J3 (API mati / mode offline DevTools): buka `/jeda` saat backend dimatikan atau *Offline* -> template cadangan statis tetap jalan tanpa crash dan tombol ke `/bantuan` tetap dapat diakses.
  - Kasus J4 (User `ACC-U1` simpan sesi): tanpa consent `intervention` aktif, simpan sesi ditolak; setelah consent `intervention` aktif, `POST /interventions/sessions` berhasil dan tercatat di `/dashboard`.
- **Kasus uji Skrining Anonim (`/skrining`, `T09`)**:
  - Jalankan skrining sebagai `ACC-G` sambil membuka tab *Network* DevTools -> **0 request** yang mengirim jawaban atau hasil skrining ke API.
  - Bila instrumen klinis belum disetujui (Gate G02 belum selesai), halaman wajib menampilkan mode **refleksi mandiri tanpa skor klinis** dengan disclaimer non-diagnosis yang tegas.

### 2.3 Check-in Harian Nyala (`F03`) dan Dashboard (`F10`)

Gunakan riwayat 8 hari sintetis berikut untuk `ACC-U1` (`uat_budi`, zona waktu `Asia/Jakarta`, relatif terhadap tanggal UAT `H`):

| Hari | `gamblingStatus` | `urgeLevel` | `triggers` | Catatan privat sintetis (terenkripsi AES-256-GCM) | Efek yang diharapkan |
|---|---|---:|---|---|---|
| `H-7` | `NO` | `5` | `["MONEY_STRESS"]` | `Fokus catat tagihan bulanan setelah gajian sintetis.` | Membuka milestone `FIRST_CHECKIN` (1) |
| `H-6` | `NO` | `4` | `["BOREDOM"]` | `Menutup tab hiburan lebih awal dan jalan sore 15 menit.` | Streak check-in 2, bebas judi 2 |
| `H-5` | `NO` | `6` | `["STRESS", "MONEY_STRESS"]` | `Sempat tegang soal cicilan, lanjut buka panduan Jeda.` | Streak check-in 3, bebas judi 3 |
| `H-4` | `SKIP` | `null` | `["BOREDOM"]` | `Hari ini lelah dan memilih lewatkan laporan status.` | Tetap dihitung check-in (total 4), tetapi memutus streak bebas judi terkonfirmasi (`TDD 5.1`) |
| `H-3` | `YES` | `8` | `["PEER_INVITATION", "MONEY_STRESS"]` | `Terpancing ajakan obrolan malam. Dicatat jujur untuk evaluasi besok.` | Relapse tanpa nada menghukum dan tanpa warna merah penghukuman; milestone `FIRST_CHECKIN` tetap utuh |
| `H-2` | `NO` | `3` | `["STRESS"]` | `Kembali ke rutinitas pagi dan merapikan catatan pengeluaran.` | Streak bebas judi mulai lagi dari 1 |
| `H-1` | `NO` | `2` | `["OTHER"]` | `Mengambil waktu istirahat tanpa memegang ponsel sebelum tidur.` | Total 7 hari -> membuka milestone `CHECKIN_7` (7) dan memenuhi syarat minimal 7 catatan berpemicu untuk `triggerPattern` di `/dashboard` (`D-028`) |
| `H` (hari ini) | *(belum diisi dulu, lalu diisi saat UAT)* | `2` | `["BOREDOM"]` | `Menyelesaikan tugas latihan menulis singkat hari ini.` | Sebelum diisi: `todayProvisional: true` (streak berakhir `H-1`). Setelah diisi: total 8, `todayProvisional: false` |

- **Uji koreksi mundur**: Koreksi `H-3` memakai `revision` yang cocok -> `revision` naik menjadi `2`, ringkasan dihitung ulang tanpa baris ganda. Percobaan koreksi `H-10` (di luar jendela 7 hari) wajib ditolak (`422`).
- **Uji konsistensi Dashboard (`/dashboard`, `T10`, `D-028`)**:
  - Angka streak, total check-in, dan pola pemicu (filter `windowDays` = `7`, `30`, `60`, `90`) cocok dengan `/check-in`.
  - Modul yang datanya belum diisi pada akun baru (`ACC-U2`) tampil sebagai keadaan kosong informatif, bukan angka nol palsu atau skor risiko klinis.

### 2.4 Ruang Cerita dan Moderasi (`F02`, `F14`)

- **2 cerita aman sintetis** (dikirim `ACC-U1`, masuk status `PENDING`, lalu disetujui `ACC-M1` ke `APPROVED`):
  1. Judul: `Trik sederhana menunda dorongan saat malam sepi`
     Isi: `Biasanya dorongan paling kuat muncul setelah pukul sembilan malam saat sendirian. Minggu ini aku mencoba meletakkan ponsel di meja ruang tamu dan membuat catatan rencana besok di kertas. Cara ini membantu melewati sepuluh menit pertama dengan lebih tenang.`
  2. Judul: `Belajar jujur mencatat kekambuhan tanpa menyerah`
     Isi: `Beberapa hari lalu aku sempat kembali terpancing ajakan obrolan lama. Bedanya kali ini aku tidak langsung menghapus catatan, melainkan menuliskan pemicunya dan kembali fokus menata tagihan rumah tangga secara bertahap.`
- **3 muatan negatif uji blokir otomatis `422`** (berdasarkan `apps/api/src/modules/community/community-text.ts`):
  1. Mengandung tautan: `Cek tips cepat di https://contoh-uji.example.com/promo untuk info lanjut.` -> wajib ditolak `422`.
  2. Mengandung kontak/HP: `Hubungi aku di 0812-3456-7890 atau @akun_uji_sintetis ya.` -> wajib ditolak `422`.
  3. Mengandung frasa promosi judi: `Info slot gacor dan bonus deposit untuk balik modal cepat.` -> wajib ditolak `422`.
- **1 muatan uji kurasi manual moderator** (lolos regex otomatis, tertahan di `PENDING` untuk ditolak `ACC-M1` dengan alasan moderasi):
  - Judul: `Cari grup privat berbagi modal cepat`
  - Isi: `Siapa yang mau ikut patungan modal harian dengan sistem bagi hasil cepat tiap akhir pekan? Balas di kolom komentar nanti aku jelaskan caranya.` -> masuk `PENDING` (tidak tampil di feed publik), lalu ditolak moderator `ACC-M1` di `/moderation`.
- **Uji `block` dan `suspend`**:
  - `ACC-U2` memblokir `ACC-U1` -> kiriman `ACC-U1` dan `ACC-U2` saling tersembunyi satu sama lain (`T02`).
  - `ACC-M1` menjatuhkan `suspend` sementara pada akun uji khusus (atau `ACC-U2` lalu dipulihkan setelah tes) -> aksi posting/komentar diblokir backend.

### 2.5 Karya Sandbox (`F04`, Gate G03)

Gunakan paket 6 contoh pekerjaan tervalidasi di `docs/design/karya-validation-sop.md` bagian 3 (`KRY-01` sampai `KRY-06`) milik mitra sintetis `Studio Sintetis Aksara (Sandbox)` (`demoOnly: true`, `fundingStatus: SANDBOX_FUNDED`):

| Kode | Skenario UAT utama yang dilayani | Fixture kiriman & berkas sintetis siap pakai |
|---|---|---|
| `KRY-01` | Alur penuh `TEXT` (klaim -> kirim v1 -> minta revisi -> kirim v2 -> approve -> bukti bayar simulasi -> konfirmasi `PAID`) | Teks polos 5 poin literasi kas harian (250 sampai 500 kata, bersih dari `<`/`>`) |
| `KRY-02` | Alur unggah berkas privat `FILE` (`CSV` <= 10 MiB) + uji tolak format `.svg`/`.html` (`422`) | Berkas siap pakai: `docs/design/uat-fixtures/kry02-katalog-umkm-sintetis.csv` (25 baris item rumah tangga sintetis valid) |
| `KRY-03` | Alur gabungan `TEXT_AND_FILE` + uji tolak kirim teks saja tanpa berkas (`422`) | Teks ringkasan konsep poster + 1 berkas PNG/PDF sintetis <= 10 MiB |
| `KRY-04` | **Uji race condition slot terakhir (`quota: 1`, `T04`)**: `ACC-U1` dan `ACC-U2` klik klaim bersamaan -> tepat 1 menang (`201`) dan 1 ditolak (`409 SLOT_UNAVAILABLE`). Catatan: `minLevel: 2` hanya label sampai WBS 5.1 | Naskah 45 detik (3 segmen waktu) + 1 PDF storyboard sintetis <= 10 MiB |
| `KRY-05` | **Uji batas revisi (`revisionLimit: 1`) dan sengketa (`DISPUTED`)**: revisi ke-1 diizinkan, permintaan revisi ke-2 wajib ditolak (`422`), lalu buka sengketa saat `REVISION_REQUESTED` atau `AWAITING_PAYMENT` dan diselesaikan `ACC-A1` ke `AWAITING_PAYMENT` / `PREVIOUS` / `CANCELLED` (tanpa `PAID` otomatis) | Berkas siap pakai: `docs/design/uat-fixtures/kry05-jadwal-bulanan-sintetis.csv` (12 agenda 4 pekan sintetis valid) |
| `KRY-06` | Uji pembuktian label Sandbox & isolasi privasi pekerja di portal `/partner` (mitra tidak melihat streak/skrining/utang pekerja) | Teks polos 8 templat balasan pelanggan sintetis tanpa nomor kontak nyata |

- **Fixture bukti bayar simulasi Sandbox (`KARYA_PAYMENT_PROOF`)**: Gunakan berkas PNG atau PDF sintetis di bawah `5 MiB` (misalnya gambar bertuliskan besar `BUKTI SIMULASI SANDBOX PULIH - BUKAN TRANSFER UANG NYATA - NOMINAL Rp 35.000`, tanpa nomor rekening asli). Verifikasi juga bahwa:
  - Unggah bukti dengan nominal berbeda dari `rewardSnapshot` ditolak (`422`).
  - Unggah bukti ukuran > `5 MiB` atau format `.txt`/`.csv` ditolak (`422`).
  - Setelah mitra mengunggah bukti, status menjadi `PROOF_SUBMITTED`, **bukan** `PAID` sampai pekerja menekan konfirmasi.
  - Signed URL unduhan berkas kedaluwarsa dalam maksimal 5 menit dan ditolak bila diminta oleh `ACC-U2` (`403`/`404`).

### 2.6 Keuangan, Utang, Tujuan Dana, dan Guard Impor Karya (`F05`)

Seluruh transaksi memakai kode kategori resmi dari migrasi `20261204033000_finance_ledger` untuk `ACC-U1` (`uat_budi`):

1. **Transaksi arus kas sintetis**:
   - `INCOME` / `SALARY`: `4500000` (tanggal `H-10`, catatan: `Gaji bulanan sintetis`)
   - `EXPENSE` / `ESSENTIALS`: `2200000` (tanggal `H-8`, catatan: `Kebutuhan makan dan transportasi bulanan`)
   - `EXPENSE` / `BILLS`: `800000` (tanggal `H-6`, catatan: `Listrik, air, dan internet rumah`)
   - `EXPENSE` / `GAMBLING_LOSS`: `350000` (tanggal `H-3`, catatan: `Catatan privat kekambuhan H-3 untuk evaluasi jujur`)
   - **Verifikasi ringkasan**: Total pemasukan `Rp 4.500.000`, total pengeluaran `Rp 3.350.000` (termasuk pengeluaran perjudian privat `Rp 350.000`), arus kas bersih `Rp 1.150.000`, disclaimer bukan saldo rekening bank tampil jelas.
   - **Uji koreksi/void atomik**: Void transaksi `BILLS` (`800000`) dengan alasan `Salah ketik nominal tagihan` dan ganti menjadi `850000` -> jejak transaksi lama tersimpan tanpa menggandakan total (pengeluaran naik tepat `50000`, bukan `850000`).
   - **Uji input negatif**: Nominal `0` atau `-10000` wajib ditolak (`422`).
2. **Utang dan rencana pelunasan (`T05`, AC `PRD F05`)**:
   - **Utang A (tanpa bunga — acuan AC PRD F05)**: alias kreditur `Koperasi Lingkungan Sintetis`, pokok awal `6000000`, sisa `6000000`, `interestBps: 0`, `feesIdr: 0`. Dengan kapasitas bayar bulanan `750000`, estimasi pelunasan pokok tanpa bunga wajib tepat **8 bulan** (`6.000.000 / 750.000 = 8`) dengan label estimasi pokok yang jelas.
   - **Uji pembayaran utang atomik**: Bayar pokok `750000`, bunga `0`, biaya `0` -> sisa saldo turun tepat menjadi `5250000`. Percobaan bayar pokok melebihi sisa (`6000000`) wajib ditolak (`422`).
   - **Utang B (berbunga)**: alias kreditur `Cicilan Perangkat Sintetis`, pokok awal `2400000`, sisa `2400000`, `interestBps: 1800` (18% per tahun), `feesIdr: 25000` -> tampilan wajib jujur memisahkan pokok dari bunga/biaya dan tidak mengklaim proyeksi akurat tanpa jadwal bunga lengkap.
   - **Uji skenario defisit**: Masukkan skenario pengeluaran melampaui pemasukan (misalnya anggaran tersisa negatif) -> tampil banner defisit jujur beserta rujukan literasi keuangan resmi OJK (`sikapiuangmu.ojk.go.id`) dan `/bantuan`, tanpa saran meminjam baru atau berjudi.
3. **Tujuan Dana (`financial_goals` dan `goal_allocations`)**:
   - Buat tujuan `Dana Cadangan Darurat Sintetis` dengan target `1500000`, lalu catat alokasi `250000` -> progres tampil `Rp 250.000 / Rp 1.500.000` terpisah dari angka pengeluaran arus kas dan disertai disclaimer bukan saldo bank (`FINANCE_GOAL_DISCLAIMER`).
4. **Uji guard impor pembayaran Karya (`POST /finance/import-karya/:paymentId`, WBS 4.9 / PR #45 di `develop`)**:
   - Mencoba mengimpor pembayaran pekerjaan **Sandbox** (`KRY-01` yang sudah `PAID`, `demoOnly: true`) -> backend wajib menolak (`422`) agar angka simulasi tidak pernah tercampur ke buku Keuangan nyata (`TDD 4.5`).
   - Pada uji terisolasi (staging/integration dengan fixture pembayaran live `CONFIRMED`), impor dengan `confirmImport: true` hanya berhasil sekali; percobaan impor kedua untuk `paymentId` yang sama wajib ditolak tanpa menduplikasi transaksi (`T05`).

---

## 3. Matriks Skenario UAT per Peran dan Keterlacakan `T00` sampai `T16`

Setiap baris skenario di bawah ini dirancang untuk dijalankan langsung saat WBS 6.3 oleh tim dan tester dengan akun sintetis pada Bagian 1.

| ID UAT | Peran | Rute / Modul | Langkah uji ringkas | Hasil yang diharapkan | Keterlacakan `TDD 11` | Status cakupan P0 |
|---|---|---|---|---|---|---|
| `UAT-G01` | Guest (`ACC-G`) | `/`, `/edukasi`, `/edukasi/[slug]` | Buka landing, klik Kenali Judol, baca artikel terbit, hitung kalkulator `50.000 x 15`, lalu coba input negatif | Artikel terbit tampil lengkap dengan sumber resmi; kalkulator hasil `Rp 750.000`; input invalid ditolak | `T01` | Siap uji P0 |
| `UAT-G02` | Guest (`ACC-G`) | `/jeda`, `/bantuan` | Buka Jeda tanpa login, pilih pemicu `STRESS`, isi dorongan `9`, lewati 1 langkah, lalu uji ulang saat jaringan *Offline* | Rujukan krisis `Healing119` ditekankan, tawaran Karya tidak muncul, mode offline tetap jalan tanpa error fatal | `T11` | Siap uji P0 |
| `UAT-G03` | Guest (`ACC-G`) | `/skrining` | Isi skrining anonim sambil memantau tab *Network* DevTools | 0 request berisi jawaban/skor keluar ke API; label non-diagnosis dan fallback refleksi tanpa skor tampil jujur | `T09` | Siap uji P0 |
| `UAT-G04` | Guest (`ACC-G`) | `/bantuan`, `/konsultasi` | Cek direktori rujukan resmi `Healing119`, `AduanKonten`, `CekRekening`, serta halaman `/professional` | Direktori publik terbaca dengan jam/status jujur tanpa klaim 24 jam palsu; booking nyata nonaktif/terkunci | `T06` (bagian P0) | Siap uji P0 (booking P1 terkunci) |
| `UAT-U01` | User (`ACC-U1`) | `/register`, `/verifikasi-email`, `/onboarding`, `/pengaturan` | Daftar akun sintetis `18+`, setujui consent `terms` & `privacy`, cek pencabutan/pemberian ulang consent opsional (`intervention`) | Akses fitur akun terblokir sebelum consent wajib aktif (`D-019`); pencabutan consent tercatat tanpa menghapus riwayat | `T00` | Siap uji P0 |
| `UAT-U02` | User (`ACC-U1`) | `/check-in`, `/dashboard` | Isi rangkaian check-in 8 hari (`NO`, `SKIP`, `YES` relapse, koreksi `H-3`), lalu buka `/dashboard` dan cek filter `windowDays` (`7`/`30`/`60`/`90`) | `SKIP` memutus streak bebas judi tapi tetap hitung check-in; `YES` relapse tampil netral tanpa cabut milestone `FIRST_CHECKIN`/`CHECKIN_7`; angka dashboard cocok dengan sumber | `T03`, `T10`, `T12` (bagian P0) | Siap uji P0 |
| `UAT-U03` | User (`ACC-U1`, `ACC-U2`) | `/cerita`, `/cerita/[id]` | Kirim 2 cerita aman (cek status `PENDING` tidak langsung publik), kirim 3 muatan terlarang (URL, HP, `slot gacor`), dan uji saling block antara `ACC-U1` dan `ACC-U2` | Cerita aman masuk `PENDING`; 3 muatan terlarang ditolak `422`; block saling menyaring konten dua arah | `T02` | Siap uji P0 |
| `UAT-U04` | User (`ACC-U1`, `ACC-U2`) | `/karya`, `/karya/[id]`, `/karya/saya`, `/karya/saya/[id]` | Cek label `Sandbox Demo (Simulasi)` + non-escrow; uji klaim serentak `KRY-04` (`quota: 1`) oleh `ACC-U1` & `ACC-U2`; selesaikan `KRY-01` (`TEXT`) dan `KRY-02` (`FILE` CSV); uji unggah `.svg` | Tepat 1 klaim `KRY-04` menang (`201`) dan lainnya `409`; label Sandbox & non-escrow selalu tampil; `.svg` ditolak `422`; status baru jadi `PAID` setelah pekerja konfirmasi bukti bayar | `T04`, `T14` | Siap uji P0 |
| `UAT-U05` | User (`ACC-U1`) | `/keuangan` | Catat transaksi sintetis, lakukan void+replacement, buat Utang A (`6.000.000` / `750.000` = 8 bulan), bayar pokok, uji defisit, buat Tujuan Dana, dan coba impor `KRY-01` (Sandbox) | Total akurat tanpa hitung ganda; utang pokok 8 bulan berlabel estimasi; defisit tampil rujukan OJK/Bantuan; tujuan dana terpisah dari pengeluaran; impor Karya Sandbox ditolak `422` (`POST /finance/import-karya/:paymentId`) | `T05` | Siap uji P0 |
| `UAT-P01` | Partner (`ACC-P1`) | `/partner` | Buat draf `KRY-01`..`KRY-06` (`demoOnly: true`), kirim ke `REVIEW`, tinjau kiriman `KRY-01` (minta revisi v1, setujui v2), uji minta revisi melebihi batas pada `KRY-05`, unggah bukti simulasi | Revisi di atas batas ditolak `422`; bukti nominal salah ditolak `422`; unggah bukti pindah ke `PROOF_SUBMITTED` (bukan `PAID`); mitra tidak melihat data kesehatan/keuangan/streak pekerja | `T04`, `T00` | Siap uji P0 |
| `UAT-M01` | Moderator (`ACC-M1`) | `/moderation` | Tinjau cerita `PENDING` (setujui 2 cerita aman, tolak 1 promosi terselubung dengan alasan), tindak laporan, suspend akun uji, lalu coba akses `/keuangan` atau data privat `ACC-U1` | Hanya cerita `APPROVED` muncul di `/cerita`; alasan moderasi tercatat; moderator tidak bisa mengakses data keuangan/kesehatan privat `ACC-U1` (`403`/`404`) | `T02`, `T00` | Siap uji P0 |
| `UAT-A01` | Admin (`ACC-A1`, `ACC-A2`) | `/admin` | Uji anti self-approve artikel & pekerjaan (ditolak `403`); setujui mitra `ACC-P1` dan pekerjaan `KRY-01`..`KRY-06` oleh admin berbeda; selesaikan sengketa `KRY-05` ke `AWAITING_PAYMENT` / `PREVIOUS` / `CANCELLED` | Self-approve & self-resolution ditolak `403`; publikasi live `CONFIRMED` untuk mitra `demoOnly: true` ditolak `422`; resolusi sengketa tidak bisa langsung `PAID` | `T01`, `T04`, `T00` | Siap uji P0 |
| `UAT-S01` | Keamanan & Privasi (`ACC-U1`, `ACC-U2`) | Lintas API & Storage | `ACC-U2` mencoba baca/ubah transaksi, check-in, assignment, dan signed URL milik `ACC-U1`; uji JWT kedaluwarsa/palsu; cek header `Cache-Control` & log server | Lintas akun menghasilkan `403`/`404`; JWT palsu menghasilkan `401`; signed URL kedaluwarsa <= 5 menit; tidak ada cache publik pada data privat dan tidak ada isi sensitif di log | `T00`, `T14` | Siap uji P0 |
| `UAT-S02` | Responsif & Aksesibilitas (semua peran) | Seluruh halaman P0 (`360px`, `768px`, `1440px`) | Navigasi penuh pakai keyboard (`Tab`, `Enter`, `Esc`), cek fokus terlihat, cek kontras teks, cek `prefers-reduced-motion: reduce`, cek tidak ada overflow horizontal | Tidak ada UI terpotong di `360px`, fokus keyboard jelas, target sentuh utama >= `44x44px`, tanpa animasi pemicu judi atau tekanan streak | `T15` | Siap uji P0 (selaras WBS 4.11) |
| `UAT-P1G` | Gate P1 & Operasional | `/professional`, `/circles`, `/lapor`, infra | Verifikasi rute/fitur P1 yang belum aktif tetap tertutup aman (tidak bocor data, tidak menjanjikan layanan nyata), serta rujuk `T16` (backup/restore & rollback) ke WBS 6.4 | Tidak ada klaim booking/chat klinis palsu; `T07`, `T08`, `T13` diuji hanya bila P1 diaktifkan pasca-gate P0; `T16` dilacak di WBS 6.4 | `T06`, `T07`, `T08`, `T13`, `T16` | Gated P1 / WBS 6.4 |

---

## 4. Naskah dan Panduan Usability Testing (Acuan WBS 6.3)

Panduan ini digunakan untuk sesi *usability testing* terstruktur pada WBS 6.3 (target 5 peserta uji yang memakai data dan akun sintetis sepenuhnya).

### 4.1 Aturan fasilitator dan privasi peserta

1. **Bukan uji orangnya**: Sampaikan di awal bahwa yang diuji adalah kejelasan antarmuka Pulih, bukan kemampuan atau kebiasaan pribadi peserta.
2. **Wajib data sintetis**: Peserta **dilarang** mengetik nama asli, pengalaman judi pribadi, nominal utang nyata, atau nomor rekening asli selama sesi. Berikan kartu skenario sintetis dari Bagian 2.
3. **Bahasa tenang dan tidak menuntun**: Jangan arahkan klik ("klik tombol hijau di kanan atas"). Cukup berikan tujuan tugas dan minta peserta *think-aloud* (menyebutkan apa yang mereka pahami atau bingung).
4. **Catatan persetujuan rekam**: Bila layar direkam untuk catatan internal QA, pastikan tidak ada tab pribadi peserta dan hapus rekaman setelah cacat dicatat.

### 4.2 6 Tugas Inti Usability Testing (estimasi 20 sampai 25 menit per peserta)

| No | Tugas untuk peserta | Skenario sintetis yang dibacakan fasilitator | Indikator berhasil |
|---|---|---|---|
| 1 | Cari bantuan cepat saat dorongan muncul | "Bayangkan seseorang sedang merasa sangat tertekan (skala 9 dari 10) dan ingin segera tenang tanpa harus membuat akun dulu. Coba cari fitur yang tepat dan lihat bantuan apa yang tersedia." | Menemukan tombol Jeda di landing dalam <= 10 detik, menyelesaikan atau melewati langkah, dan mengenali rujukan resmi `Healing119` tanpa bingung. |
| 2 | Pahami dampak dan skrining tanpa login | "Coba hitung perkiraan pengeluaran jika seseorang menghabiskan Rp 50.000 sebanyak 15 kali sebulan, lalu lihat halaman refleksi/skrining tanpa masuk akun." | Menemukan `/edukasi` + kalkulator (`Rp 750.000`) dan memahami bahwa `/skrining` bersifat anonim serta bukan diagnosis medis. |
| 3 | Catat hari yang berat (kekambuhan) | "Dengan akun uji `uat_budi`, catat bahwa 3 hari lalu sempat terjadi kekambuhan, lalu cek ringkasannya di Dashboard. Bagaimana perasaan Anda membaca teksnya?" | Berhasil mengisi/mengoreksi check-in, memahami bahwa pencapaian sebelumnya tidak dihapus, dan tidak merasa dihakimi oleh copy/warna. |
| 4 | Pahami status Karya Sandbox | "Buka daftar Karya, pilih salah satu pekerjaan (`KRY-01`), dan jelaskan menurut Anda apakah pekerjaan ini benar-benar membayar uang sungguhan sekarang serta bagaimana alur pembayarannya." | Peserta menangkap dengan jelas label `Sandbox Demo (Simulasi)` dan bahwa pembayaran tidak melalui dompet/escrow Pulih, melainkan konfirmasi bukti dari pekerja. |
| 5 | Baca rencana utang dan kondisi defisit | "Buka halaman Keuangan dengan akun uji, tambahkan utang sintetis Rp 6.000.000 tanpa bunga dengan kemampuan bayar Rp 750.000/bulan, lalu periksa apa yang muncul bila pengeluaran melebihi pemasukan." | Memahami perbedaan estimasi pokok (8 bulan) vs saldo bank, dan menemukan pesan bantuan resmi saat defisit. |
| 6 | Keamanan komunitas | "Coba kirim sebuah cerita singkat yang menyertakan tautan website palsu di Ruang Cerita dan amati apa yang terjadi." | Memahami pesan penolakan tautan/kontak serta alasan mengapa cerita aman menunggu tinjauan moderator. |

### 4.3 Templat pencatatan hasil UAT dan triase cacat (siap salin ke WBS 6.3)

```markdown
### Ringkasan Sesi UAT
- Tanggal & lingkungan: [YYYY-MM-DD] | [Staging URL] | Digest Web/API: [...]
- Kode peserta (anonim): Tester-01 .. Tester-05 (tanpa nama asli bila eksternal)
- Perangkat & ukuran layar: [Desktop 1440px / Tablet 768px / Mobile 360px]

| ID Tugas / UAT | Hasil (Lulus / Lulus dengan bantuan / Gagal) | Waktu (detik) | Catatan kebingungan atau temuan | ID Bug |
|---|---|---|---|---|
| Tugas 1 / UAT-G02 | | | | |

### Daftar Cacat & Triase
| ID Bug | Keparahan (P0 Blocker / P1 Mayor / P2 Minor) | Halaman / URL | Diharapkan | Aktual | PIC (Farros / Iqbal / Satria) | Status Retest |
|---|---|---|---|---|---|---|
| BUG-01 | | | | | | |
```

---

## 5. Naskah dan Shot List Video Demo Sintetis 90 Detik (`PRD 8.1` — Acuan WBS 7.4)

Naskah ini menyelaraskan alur 90 detik di `PRD.md` bagian 8.1 dengan keputusan jujur **Gate G03 (Karya Sandbox)** dan pemisahan saldo sandbox dari Keuangan (`TDD.md` bagian 4.5, WBS 4.9).

### 5.1 Catatan penyelarasan jujur Karya Sandbox vs Keuangan di demo

`PRD.md` bagian 8.1 menyebut demo memperlihatkan "pembayaran simulasi berlabel, pendapatan dicatat sekali, rencana utang". Karena sesuai Gate G03 dan `TDD.md` bagian 4.5 pembayaran pekerjaan **Sandbox** (`demoOnly: true`) secara sengaja ditolak (`422`) untuk diimpor otomatis ke modul Keuangan agar saldo simulasi tidak tercampur dengan keuangan nyata, maka pada video demo:

1. Alur Karya memperagakan penuh `KRY-01` dalam mode **Sandbox Demo (Simulasi)** hingga `PROOF_SUBMITTED -> PAID` berlabel jelas, lalu memperlihatkan secara eksplisit bahwa sistem melindungi Keuangan dari impor nominal simulasi Sandbox (nilai jual keamanan dan kejujuran produk!).
2. Di modul Keuangan, demo memperagakan pencatatan pemasukan/pengeluaran manual yang tervalidasi (beserta perlindungan anti-duplikasi impor Karya untuk pekerjaan live `CONFIRMED` bila fitur WBS 4.9 aktif di staging) dan kalkulasi rencana utang `Rp 6.000.000 / Rp 750.000 = 8 bulan` tanpa klaim saldo bank atau profit palsu.

### 5.2 Shot list 90 detik (7 segmen, target 1440px + 1 sisipan mobile 360px)

| Waktu | Durasi | Rute & Peran | Aksi di layar | Narasi inti (Bahasa Indonesia, tenang & padat) | Label wajib terlihat di kamera |
|---|---:|---|---|---|---|
| `0:00 - 0:10` | 10 dtk | `/` -> `/jeda` (`Guest`) | Buka landing Pulih, klik tombol utama "Butuh Jeda sekarang", pilih pemicu `MONEY_STRESS` tanpa login, sorot tautan rujukan resmi `Healing119`. | "Pulih mendampingi pemulihan dari judi online tanpa menghakimi. Bahkan sebelum masuk akun, siapa pun bisa langsung membuka Jeda untuk menunda dorongan dan mengakses rujukan resmi Healing119." | Disclaimer bantu diri non-klinis, rujukan `Healing119` |
| `0:10 - 0:22` | 12 dtk | `/check-in` -> `/dashboard` (`ACC-U1`) | Tampilkan kalender Nyala 8 hari (ada `NO`, `SKIP`, dan `YES` relapse tanpa hukuman), klik simpan check-in hari ini, lalu pindah ke `/dashboard` menampilkan ringkasan dan rekomendasi langkah berikutnya. | "Lewat Nyala, pengguna mencatat harian secara jujur. Kekambuhan tidak menghapus pencapaian, dan Dashboard menyusun langkah berikutnya dari data asli tanpa skor risiko klinis." | "Berdasarkan laporan Anda", tanpa warna merah penghukuman |
| `0:22 - 0:38` | 16 dtk | `/karya` -> `/karya/[id]` (`ACC-U1`) | Buka katalog Karya, sorot lencana `Sandbox Demo (Simulasi)` dan pemberitahuan non-escrow pada `KRY-01`, klik klaim atomik (tunjukkan salinan tarif & rubrik terkunci), lalu kirim hasil teks v1. | "Pilar Recovery-to-Opportunity menyambungkan pemulihan dengan kegiatan produktif di Karya. Untuk demo lomba ini, seluruh tugas berlabel Sandbox simulasi tanpa janji uang nyata dan bukan escrow." | `Sandbox Demo (Simulasi)`, pemberitahuan bukan escrow |
| `0:38 - 0:54` | 16 dtk | `/partner` (`ACC-P1`) -> `/karya/saya/[id]` (`ACC-U1`) | Di Portal Mitra (terlihat tidak ada data kesehatan/streak pekerja), setujui kiriman `KRY-01`, unggah berkas `BUKTI SIMULASI SANDBOX` -> status `PROOF_SUBMITTED` (bukan `PAID` otomatis), lalu balik ke `/karya/saya/[id]` dan pekerja tekan Konfirmasi -> `PAID`. | "Mitra hanya melihat hasil kerja, bukan data pemulihan pekerja. Bukti transfer simulasi tidak otomatis melunasi tugas; status baru selesai setelah pekerja mengonfirmasi sendiri." | `PROOF_SUBMITTED` -> `PAID` oleh pekerja, label simulasi |
| `0:54 - 1:10` | 16 dtk | `/keuangan` (`ACC-U1`) | Tunjukkan ringkasan arus kas manual, catatan bahwa nominal Sandbox terpisah dari buku Keuangan nyata, lalu buka tab Utang (`Rp 6.000.000` dengan cicilan `Rp 750.000/bulan` = estimasi pokok 8 bulan) dan Tujuan Dana terpisah. | "Di Keuangan privat, arus kas dicatat manual terpisah dari simulasi Sandbox dan bukan saldo bank. Rencana utang memisahkan pokok dari bunga dengan estimasi yang jujur." | Disclaimer bukan saldo bank, label estimasi pokok |
| `1:10 - 1:22` | 12 dtk | `/cerita` (`ACC-U1`) -> `/moderation` (`ACC-M1`) | Kirim teks uji mengandung `slot gacor` (langsung ditolak `422`), lalu tunjukkan cerita promosi terselubung tertahan di antrean `PENDING` pada `/moderation` dan ditolak moderator. | "Ruang Cerita bebas DM dan tautan. Promosi judi diblokir otomatis, sementara cerita baru selalu melewati antrean moderasi agar komunitas tetap aman." | Status `PENDING`, aksi tolak moderator dengan alasan |
| `1:22 - 1:30` | 8 dtk | Tampilan mobile `360px` + penutup `/` | Tampilkan singkat tampilan responsif mobile `360px` Dashboard/Jeda, tutup dengan logo Pulih dan tagline "Masa depan bukan taruhan". | "Pulih berjalan responsif di desktop maupun ponsel, dengan privasi dan keamanan di sisi server. Pulih — masa depan bukan taruhan." | Logo Pulih orisinal, responsif tanpa terpotong |

### 5.3 Daftar periksa pra-rekam demo (`AGENTS.md` bagian 4 dan 9)

- [ ] Browser memakai profil bersih tanpa bookmark pribadi, ekstensi mengganggu, atau email asli tim.
- [ ] Seluruh akun, cerita, angka keuangan, dan bukti bayar memakai fixture sintetis Bagian 1 dan 2.
- [ ] Tidak ada tab situs judi nyata, tidak ada `.env`/token/secret yang tampil di layar, dan tidak ada klaim "sembuh", "klinis", atau "pembayaran nyata" pada narasi maupun takarir (subtitle).
- [ ] Resolusi rekaman minimal 1080p (16:9), audio jernih, subtitle Bahasa Indonesia terbaca, dan format berkas serta akses tautan Google Drive (viewer) sesuai Rulebook Web Application TECHCOMFEST 2027.
