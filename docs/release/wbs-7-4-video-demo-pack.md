# Paket Pra-Produksi Video Demo Lomba TECHCOMFEST 2027 (WBS 7.4 / Checklist 7.4.1)

Tanggal penyusunan: 10 Desember 2026
PIC: Satria (`dev-satria`)
Handoff ke: Semua anggota tim (Farros untuk verifikasi kepatuhan aturan & data produksi, Iqbal untuk verifikasi kesesuaian layar)
Status: **Pra-produksi selesai (storyboard, naskah voiceover, checklist rekam, dan draf takarir `.srt` siap pakai)**; perekaman layar, penyuntingan, ekspor MP4 1080p, dan unggah Google Drive dilaksanakan pada **15–16 Desember 2026** dari `https://mulaipulih.my.id` setelah rilis gabungan `main` (batas keras 14 Desember 2026 pukul 23.59 WIB).
Acuan: `docs/Rulebook-WebApp.md` (bagian C, D, G, H, I), `docs/PRD.md` (bagian 8.1), `docs/AGENTS.md` (bagian 4 dan 9), `docs/design/uat-scenarios-and-demo-pack.md` (bagian 5), `docs/decisions.md` (`D-023` sampai `D-038`).

---

## 1. Spesifikasi Teknis dan Kepatuhan Rulebook

Mengacu pada `docs/Rulebook-WebApp.md` bagian G–I:

- **Sub-Tema lomba**: Sub-Tema 3 — *Smart Lifestyle & Digital Wellbeing* (SDG 3 *Good Health and Well-being*, diperkuat dampak ekonomi SDG 8 *Decent Work and Economic Growth*).
- **Bobot penilaian langsung video demo**: **20%** (*Kelengkapan dan Kualitas Demo Video*: jelas, runtut, informatif, konsep produk mudah dipahami), sekaligus mendukung presentasi nilai Fungsionalitas & Kinerja (30%), Kesesuaian Tema & Solusi (25%), dan UI/UX *Best Visual* (25%).
- **Format berkas & mutu teknis**:
  - Video: MP4 (`H.264`), resolusi `1920x1080` (1080p, rasio `16:9`), `30` atau `60 fps`, bitrate target `8–12 Mbps`.
  - Audio: AAC `48 kHz` stereo, narasi Bahasa Indonesia jelas tanpa gema/derau latar, musik latar opsional sangat pelan (minimal `-22 dB` di bawah suara narator, bebas hak cipta / lisensi bersih tercatat di `docs/design/ASSETS.md`).
  - Takarir (*subtitle*): Bahasa Indonesia terbaca jelas (hardsub atau sidecar `.srt` tertanam rapi), acuan berkas `docs/release/wbs-7-4-subtitles-id.srt`.
  - Durasi target: **3 menit (180 detik)** — padat, ritmis, dan mencakup kelima pilar Pulih tanpa bagian kosong.
- **Tiga tautan pengumpulan wajib di website TECHCOMFEST sebelum 18 Desember 2026 pukul 23.59 WIB**:
  1. Video demo: tautan Google Drive dengan izin **`Anyone with the link: Viewer`** (wajib diuji di jendela Incognito tanpa login).
  2. Web ter-hosting: `https://mulaipulih.my.id`
  3. Kode sumber monorepo: `https://github.com/Elnathz/pulih`

---

## 2. Daftar Periksa Pra-Rekam dan Batas Keselamatan (`AGENTS 4 & 9`)

Lakukan pengecekan ini sebelum menekan tombol *Start Recording* (OBS Studio / perekam layar):

- [ ] **Lingkungan rekam**: gunakan `https://mulaipulih.my.id` pasca rilis gabungan `main` (14 Desember malam) yang sudah lulus smoke test.
- [ ] **Profil browser bersih**: pakai jendela Incognito atau profil khusus demo tanpa bookmark pribadi, tanpa ekstensi pengganggu, tanpa tab media sosial/email tim, dan tanpa password manager pop-up.
- [ ] **Ukuran jendela**: rekam desktop pada `1440x900` (zoom 100%, tampilan penuh 16:9 di kanvas 1080p) dan sisipan mobile pada viewport `360x800` (DevTools device frame rapi atau mockup bingkai bersih).
- [ ] **Data 100% sintetis**: gunakan akun operasional produksi sintetis (`USER`, `PARTNER`, `ADMIN`/`MODERATOR`) yang dibagikan lewat kanal privat tim. Jangan pernah menampilkan pengetikan kata sandi, alamat email pribadi, nomor rekening asli, nomor HP asli, atau berkas `.env` di rekaman (potong adegan login bila perlu).
- [ ] **Larangan keras konten & klaim**:
  - Tidak ada tangkapan layar situs judi nyata, logo kasino, atau simbol mesin slot.
  - Tidak ada klaim "terapi", "diagnosis medis", "sembuh", "klinis", "pertama di dunia", "dompet digital", "escrow", atau "pembayaran nyata" baik di layar maupun di narasi/takarir.
  - Seluruh penanda jujur wajib terbaca sekilas di kamera: label *Refleksi Mandiri Non-Diagnosis* (`/skrining`), *Bantu Diri Non-Klinis* & `Healing119` (`/jeda` dan `/bantuan`), *Sandbox Demo (Simulasi)* & non-escrow (`/karya`), serta *Bukan Saldo Bank* (`/keuangan`).

---

## 3. Storyboard dan Shot List Lengkap (180 Detik / 8 Segmen)

| Segmen | Waktu | Durasi | Rute & Peran | Aksi di Layar | Label Wajib Terlihat |
|---|---:|---:|---|---|---|
| **S1. Pembukaan & Masalah** | `0:00 – 0:18` | 18 dtk | `/` (`Guest`) | Buka `https://mulaipulih.my.id`, gulir perlahan dari *hero* menuju ringkasan 5 pilar Pulih (Awareness, Behavioral Recovery, Economic Recovery, Social Support, Digital Protection). | Logo Pulih orisinal, CTA `Butuh Jeda sekarang`, tidak ada elemen promosional |
| **S2. Pilar 1 — Awareness & Bantuan Cepat Tanpa Login** | `0:18 – 0:42` | 24 dtk | `/edukasi`, `/skrining`, `/jeda`, `/bantuan` (`Guest`) | Tampilkan katalog `/edukasi` (7 cover editorial lokal orisinal), hitung kalkulator dampak (`50.000 x 15 = Rp 750.000/bulan`), buka `/skrining` anonim (tunjukkan mode refleksi mandiri tanpa skor klinis), lalu buka `/jeda` (pilih pemicu tanpa login) dan sorot kartu rujukan resmi `Healing119` di `/bantuan`. | 7 cover orisinal, `Refleksi Mandiri Non-Diagnosis`, `Bantu Diri Non-Klinis`, rujukan `Healing119` |
| **S3. Pilar 2 — Behavioral Recovery (Nyala & Dashboard)** | `0:42 – 1:05` | 23 dtk | `/check-in` -> `/dashboard` (`USER`) | Di `/check-in`, tunjukkan riwayat harian Nyala (termasuk catatan kekambuhan dengan bahasa suportif tanpa hukuman dan opsi `Sembunyikan streak` `D-036`), simpan check-in hari ini, lalu pindah ke `/dashboard` menampilkan ringkasan agregasi backend dan rekomendasi langkah berikutnya. | "Berdasarkan laporan Anda", nada suportif tanpa warna hukuman, `hide_streak` |
| **S4. Pilar 3 — Economic Recovery (*Recovery-to-Opportunity*)** | `1:05 – 1:40` | 35 dtk | `/karya`, `/partner`, `/karya/saya`, `/keuangan` (`USER` & `PARTNER`) | Di `/karya`, sorot panel `Keterampilan saya` (`D-036`), lencana `Sandbox Demo (Simulasi)`, dan keterangan non-escrow; buka `KRY-01`, klaim & kirim hasil kerja. Beralih singkat ke `/partner`: tunjukkan mitra hanya melihat hasil kerja (nol data kesehatan/streak pekerja), setujui & unggah bukti simulasi -> `PROOF_SUBMITTED`. Kembali ke `/karya/saya`: pekerja konfirmasi -> `PAID`. Lanjut ke `/keuangan`: tunjukkan arus kas, *Payday Checklist* (`D-036`), rencana utang (`Rp 6.000.000 / Rp 750.000 = 8 bulan`), dan pemisahan saldo Sandbox dari Keuangan nyata. | `Sandbox Demo (Simulasi)`, bukan dompet/escrow, `PROOF_SUBMITTED -> PAID` oleh pekerja, disclaimer bukan saldo bank, label estimasi pokok |
| **S5. Pilar 4 — Social Support & Moderasi** | `1:40 – 2:05` | 25 dtk | `/cerita`, `/moderation` (`USER` & `MODERATOR`/`ADMIN`) | Di `/cerita`, tunjukkan kiriman berfrasa promosi langsung diblokir otomatis (`422`), lalu tunjukkan antrean moderasi di `/moderation` (cerita baru tertahan `PENDING` sebelum disetujui/ditolak moderator dengan alasan). **Slot modular (5–8 dtk):** hanya jika lolos gerbang 14 Des 23.59 WIB di `main`, tampilkan singkat tab `Recovery Circles` (`F07`) di `/cerita` dan/atau panel pesan koordinasi Karya (`F13` REST-first) serta direktori *sandbox* (`F06` berlabel Mode Sandbox + dominasi `Healing119`). | Blokir otomatis promosi/tautan, status `PENDING`, alasan moderasi (dan label Mode Sandbox bila `F06` tampil) |
| **S6. Pilar 5 — Digital Protection (`F08 Lapor Judol`)** | `2:05 – 2:22` | 17 dtk | `/lapor`, `/laporan-saya` (`USER`) | Buka `/lapor`, tunjukkan formulir pelaporan terstruktur situs/konten/rekening judi online beserta tautan resmi `AduanKonten` & `CekRekening`, kirim laporan sintetis, dan tunjukkan tanda terima aman di `/laporan-saya` (target di-hash HMAC dan disamarkan menjadi teks biasa non-klik di `safeSummary` tanpa server pernah mengakses situs judi; unggahan bukti opsional maks 3 berkas tersimpan di bucket privat khusus pengguna login). | Rujukan resmi `AduanKonten` & `CekRekening`, target non-klik pada `safeSummary`, opsi lampiran privat |
| **S7. Keamanan Arsitektur & Responsif Mobile `360px`** | `2:22 – 2:42` | 20 dtk | `/dashboard` & `/jeda` (`360px` mobile) + ringkasan arsitektur | Perlihatkan tampilan responsif mobile `360px` (navigasi bawah, tombol cepat Jeda, tanpa potongan horizontal). Narasikan singkat fondasi teknis: validasi otorisasi & agregasi di server NestJS, enkripsi AES-256-GCM pada data sensitif, header keamanan Caddy, serta backup terenkripsi & restore teruji. | Tampilan `360px` rapi, navigasi bawah & `Bantuan Resmi` mudah dijangkau |
| **S8. Penutup & Dampak** | `2:42 – 3:00` | 18 dtk | `/` (`Guest`) + *end-card* | Kembali ke halaman utama `https://mulaipulih.my.id`, tampilkan *end-card* berisi logo Pulih, tagline `"Masa depan bukan taruhan"`, ringkasan SDG 3 & SDG 8, dan tautan publik `mulaipulih.my.id`. | Logo Pulih orisinal, tagline, alamat `https://mulaipulih.my.id` |

> **Aturan gerbang jujur untuk Segmen 5 (`D-037` / `D-038`)**: Video demo **hanya** menampilkan fitur yang benar-benar sudah *live*, stabil, dan lolos QA di `https://mulaipulih.my.id` pasca batas keras 14 Desember 2026 pukul 23.59 WIB. Jika `F07`, `F13`, atau `F06` tertahan di `develop`, Segmen 5 cukup berfokus penuh pada `F02 Ruang Cerita` + `F14 Moderation Center` tanpa menyebutkan fitur yang tidak tayang.

---

## 4. Naskah Voiceover Lengkap (Bahasa Indonesia, ~180 Detik)

Target tempo baca: tenang, empatik, artikulasi jelas (~125–135 kata per menit).

- **[S1 | 0:00 – 0:18]**
  "Judi online bukan hanya menguras keuangan, tetapi juga menekan kesehatan mental dan produktivitas. Untuk Sub-Tema Smart Lifestyle dan Digital Wellbeing TECHCOMFEST 2027, kami menghadirkan Pulih — web pendamping pemulihan dan digital wellbeing yang menyambungkan pemulihan perilaku dengan kesempatan produktif lewat lima pilar terpadu."

- **[S2 | 0:18 – 0:42]**
  "Pada pilar Awareness, siapa pun dapat mengakses edukasi berilustrasi orisinal dan kalkulator dampak tanpa harus membuat akun. Tersedia pula skrining refleksi mandiri yang sepenuhnya anonim tanpa mengirim data ke server dan bukan diagnosis medis. Saat dorongan muncul, pengguna bisa langsung membuka panduan bantu diri non-klinis di Jeda, dengan rujukan resmi Healing119 dari Kementerian Kesehatan yang selalu siap dijangkau."

- **[S3 | 0:42 – 1:05]**
  "Pada pilar Behavioral Recovery, fitur Nyala membantu pengguna mencatat kondisi harian secara jujur. Kekambuhan tidak pernah menghapus pencapaian ataupun menutup akses bantuan, dan pengguna bahkan dapat menyembunyikan tampilan streak bila dirasa menekan. Di Dashboard, seluruh ringkasan dan rekomendasi langkah berikutnya dihitung dari data asli di server."

- **[S4 | 1:05 – 1:40]**
  "Nilai pembeda Pulih adalah Recovery-to-Opportunity melalui Karya dan Keuangan. Di Karya, pengguna menandai keterampilan sendiri untuk melihat kecocokan pekerjaan yang relevan. Khusus untuk demo lomba, seluruh pekerjaan berjalan pada Mode Sandbox Terlabel tanpa janji uang nyata dan bukan dompet maupun escrow. Di portal mitra, mitra hanya melihat hasil kerja tanpa pernah mengakses data kesehatan atau keuangan pekerja. Status baru selesai setelah pekerja sendiri mengonfirmasi bukti simulasi. Sementara di Keuangan privat, pengguna mengelola arus kas, daftar periksa hari gajian, rencana pelunasan utang pokok yang jujur, serta tujuan dana yang terpisah penuh dari simulasi Sandbox."

- **[S5 | 1:40 – 2:05]**
  "Untuk dukungan sosial yang aman, Ruang Cerita dirancang bebas pesan pribadi dan bebas tautan eksternal. Frasa promosi judi langsung diblokir otomatis oleh server, sementara setiap cerita baru melewati antrean moderasi terlebih dahulu sebelum tampil publik, sehingga komunitas tetap suportif dan bersih dari promosi."
  *(Tambahan opsional 1 kalimat hanya bila `F07` sudah live di `main`)*: "Pengguna juga dapat bergabung ke Recovery Circles bertopik terfokus di dalam Ruang Cerita dengan perlindungan moderasi yang sama."

- **[S6 | 2:05 – 2:22]**
  "Melengkapi perlindungan digital, fitur Lapor Judol membantu pengguna mencatat temuan situs atau rekening mencurigakan secara terstruktur dan meneruskannya ke kanal resmi AduanKonten dan CekRekening. Target disamarkan otomatis menjadi teks non-klik tanpa server pernah membuka situs judi, dan bukti unggahan opsional pengguna terverifikasi tersimpan privat."

- **[S7 | 2:22 – 2:42]**
  "Seluruh pengalaman Pulih berjalan responsif hingga layar ponsel 360 piksel. Di balik layar, otorisasi peran diperiksa ketat di backend NestJS, catatan sensitif dienkripsi AES-256-GCM, header keamanan aktif di Caddy, dan prosedur cadangan serta pemulihan basis data telah teruji terisolasi."

- **[S8 | 2:42 – 3:00]**
  "Dengan memadukan kesehatan mental SDG 3 dan pemberdayaan ekonomi produktif SDG 8, Pulih hadir sebagai ruang yang tenang, aman, dan realistis untuk memulai kembali. Kunjungi mulaipulih.my.id. Pulih — masa depan bukan taruhan."

---

## 5. Daftar Periksa Eksekusi Pasca Rilis `main` (15–17 Desember 2026)

- [ ] Sinkronkan daftar segmen S5 dengan fitur final yang benar-benar *live* di `https://mulaipulih.my.id` setelah rilis gabungan `main` (14 Desember 23.59 WIB).
- [ ] Rekam seluruh segmen desktop `1440x900` dan sisipan mobile `360px` di OBS Studio (`1080p`, profil bersih, data sintetis).
- [ ] Rekam *voiceover* dengan artikulasi jernih, susun video, dan selaraskan berkas takarir `docs/release/wbs-7-4-subtitles-id.srt`.
- [ ] Tinjau ulang hasil ekspor MP4 1080p bersama Farros dan Iqbal (pastikan 0 kebocoran kredensial, 0 klaim medis/escrow, audio dan takarir sinkron).
- [ ] Unggah berkas final ke Google Drive, setel akses **`Anyone with the link: Viewer`**, dan uji buka tautan pada jendela Incognito tanpa login.
- [ ] Catat tautan Google Drive final di WBS `7.4` / `Checklist 7.4.1` dan serahkan bersama tautan web `https://mulaipulih.my.id` serta repositori `https://github.com/Elnathz/pulih` sebelum **18 Desember 2026 pukul 23.59 WIB**.
