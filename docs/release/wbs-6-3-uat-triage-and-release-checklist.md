# Laporan Design QA (WBS 4.11), UAT Lintas Peran, Triase Bug, dan Release Checklist (WBS 6.3)

Tanggal pelaksanaan: 7 Desember 2026
PIC: Satria (UI/UX Designer & DevOps, `dev-satria`)
Handoff ke: Semua anggota tim (Farros `dev-eln` untuk gerbang rilis WBS `7.1`, Iqbal `dev-iqbal` untuk verifikasi UI)
Status: **Tahap 1 (publik) dan Tahap 2 (lintas 6 peran berakun + Design QA 51/51 rute × viewport) LULUS dengan 0 bug kritis (P0)**; menunggu rekap akhir sesi penguji tambahan (`Tester-02`..`Tester-05`) untuk menutup target 5 penguji penuh.
Acuan: `TDD 11` (`T00`..`T16`), `AGENTS 0.4` & `9`, `D-030`..`D-034`, `docs/design/uat-scenarios-and-demo-pack.md` (WBS `4.12`), `docs/release/wbs-6-2-e2e-report.md` (WBS `6.2`), `docs/release/wbs-7-1-production-readiness.md` (WBS `7.1`)

Dokumen ini hanya mencatat hasil pengujian nyata terhadap lingkungan *staging* `https://dev.mulaipulih.my.id` memakai 100% data dan akun sintetis. Tidak ada kata sandi, token, IP publik, atau data pribadi nyata di dokumen ini.

---

## 1. Lingkungan & Akun Uji Sintetis

- **Target staging**: `https://dev.mulaipulih.my.id` (web) dan `https://api-dev.mulaipulih.my.id/api/v1` (API), baseline `develop` `edba650` (memuat seluruh P0 + PR #60..#68)
- **Consent aktif staging**: `terms` `2026-11-30-v1`, `privacy` `2026-12-07-v2`, `intervention` `2026-12-01-v1`
- **Browser audit**: Google Chrome headless via CDP pada 7 Desember 2026 (Tahap 1 `07:40–08:00 UTC`, Tahap 2 `13:24–13:29 UTC`)
- **6 akun sintetis terpisah di `pulih-development`** (seluruhnya terverifikasi email, zona `Asia/Jakarta`, consent terbaru aktif; kata sandi tidak disimpan di repo):
  - `uat_user1` (`USER`), `uat_user2` (`USER`), `uat_partner` (`USER`, `PARTNER` Sandbox `"Mitra Sandbox UAT"` `VERIFIED` `demoOnly=true`), `uat_moderator` (`USER`, `MODERATOR`), `uat_admin1` (`USER`, `ADMIN`), `uat_admin2` (`USER`, `ADMIN`).

---

## 2. Design QA per Halaman & Audit Aksesibilitas (WBS `4.11` / `UAT-S02`)

### 2.1 Audit Responsif `360px` / `768px` / `1440px` — **51 / 51 Lulus (`0px` Overflow)**

| Kelompok Rute | Jumlah Rute | Daftar Rute Teruji | `360x800` | `768x1024` | `1440x900` | Console Error | HTTP 5xx |
|---|---:|---|---:|---:|---:|---:|---:|
| Publik & Auth (`Guest`) | 7 | `/`, `/edukasi`, `/jeda`, `/skrining`, `/bantuan`, `/login`, `/register` | `0px` (7/7) | `0px` (7/7) | `0px` (7/7) | `0` | `0` |
| Workspace User (`uat_user1`) | 7 | `/dashboard`, `/check-in`, `/cerita`, `/karya`, `/karya/saya`, `/keuangan`, `/pengaturan` | `0px` (7/7) | `0px` (7/7) | `0px` (7/7) | `0` | `0` |
| Workspace Partner (`uat_partner`) | 1 | `/partner` | `0px` (1/1) | `0px` (1/1) | `0px` (1/1) | `0` | `0` |
| Workspace Moderator (`uat_moderator`) | 1 | `/moderation` | `0px` (1/1) | `0px` (1/1) | `0px` (1/1) | `0` | `0` |
| Workspace Admin (`uat_admin1`) | 1 | `/admin` | `0px` (1/1) | `0px` (1/1) | `0px` (1/1) | `0` | `0` |
| **Total** | **17 rute P0** | **51 kombinasi rute × viewport** | **17/17** | **17/17** | **17/17** | **0** | **0** |

### 2.2 Audit Aksesibilitas & Desain Non-Pemicu (`Checklist 4.11.2`)

- **Navigasi keyboard & *focus ring***:
  - Pada sesi audit CDP terhadap baseline `edba650` (`07:40–08:00 UTC`), `Tab` pada `/` langsung menampilkan *skip link* `"Langsung ke konten utama"` diikuti navigasi utama dengan `outline: solid 2px` (`--ring`).
  - Penyeragaman *focus ring* pada grup auth dan consent diselesaikan serta diverifikasi terpisah setelah baseline `edba650`: 6 tautan teks di 5 halaman grup auth memakai `focus-visible:outline-ring` lewat PR #69 (`925ec8f`, merge `14:07:40Z`, diverifikasi keyboard langsung pada build produksi lokal oleh Iqbal sebagai `solid 2px rgb(24,71,53)`), diikuti 2 tautan `"Baca dokumen"` pada panel consent/onboarding lewat PR #71 (`67ac24e`, merge `15:17:03Z`, direview dan disetujui Farros serta Satria). Kedua perubahan tersebut belum terpasang di staging saat sesi CDP `13:24–13:29 UTC` dan diatribusikan ke bukti PR #69 dan PR #71, bukan ke sesi CDP `edba650`.
- **Copy non-klinis & non-menghakimi**:
  - `/bantuan` memakai headline baru PR #61 dan keterangan jam operasional jujur `Healing119` tanpa klaim `24 jam`/`24/7`; seluruh 8 tautan eksternal memakai `rel="noopener noreferrer"`.
  - `/register` menampilkan blok `"Belum berusia 18 tahun?"` dengan 4 tautan tanpa akun (`rel="noopener noreferrer"`) dan catatan privasi Google OAuth yang selaras `docs/legal/privacy-v1.md` (PR #64, #67).
  - `/jeda` saat distres tinggi (`urge = 9`) menekankan `Healing119` dan menyembunyikan seluruh tautan Karya dengan pesan eksplisit.
  - `/check-in` & `/dashboard` tidak mencabut milestone saat kekambuhan (`YES`).

---

## 3. Hasil Nyata UAT Lintas Peran (WBS `6.3`, `T00`..`T16`)

| ID UAT | Peran | Cakupan yang Diuji Nyata di Staging (7 Des 2026) | Hasil Aktual | Status |
|---|---|---|---|---|
| `UAT-G01` | Guest | `/`, `/edukasi`, detail artikel, kalkulator `50.000 x 15` & input negatif `-50.000` | CTA `Butuh Jeda` 1 klik; 14 tautan artikel + sumber tampil; kalkulator menghasilkan **`Rp 750.000`/bulan** & **`Rp 9.000.000`/tahun**; input `-50.000` ditolak pesan validasi. | **Lulus** |
| `UAT-G02` | Guest | `/jeda` pemicu stres + `urge = 9`, plus mode *offline* | *Disclaimer* non-klinis tampil; rujukan `Healing119` diprioritaskan; **0 tautan Karya** saat `>= 8`; mode *offline* tetap interaktif tanpa *crash*. | **Lulus** |
| `UAT-G03` | Guest | `/skrining` 6 pertanyaan anonim sambil pantau *Network* | 6 langkah selesai dengan **0 request** `POST`/`PUT`/`PATCH`/`DELETE` ke API; `"Tanpa skor klinis"` & `Healing119` tampil (`Gate G02` / `D-032`). | **Lulus** |
| `UAT-G04` | Guest | `/bantuan` & `/register` blok bawah 18 tahun | Headline PR #61, jam operasional jujur `Healing119`, nol klaim 24 jam, seluruh tautan luar `rel="noopener noreferrer"`, blok bawah 18 tahun aktif. | **Lulus** |
| `UAT-P1G` | Guest | Rute berakun & rute P1 dibekukan (`D-033`) | `/dashboard`, `/keuangan`, `/konsultasi`, `/professional` mengarah ke `/login?sesi=kedaluwarsa&lanjut=...`; `/circles` & `/lapor` menjawab `404` aman. | **Lulus** |
| `UAT-U01` | `USER` (`uat_user1`) | Login semua 6 akun, `GET /me`, `GET /me/consents`, proteksi role `/admin` & `/moderation` | 6/6 akun login -> `/dashboard`; consent `terms 2026-11-30-v1` & `privacy 2026-12-07-v2` aktif; `uat_user1` ditolak pada `/admin` & `/moderation` (`"Akses terbatas"`). | **Lulus** |
| `UAT-U02` | `USER` (`uat_user1`) | Nyala check-in `YES` (H-1) + `NO` (hari ini) + koreksi H-10 (`>7` hari) + kesesuaian `/dashboard` | H-1 `YES` (`200`), hari ini `NO` (`200`), H-10 ditolak **`422`**; `checkinStreak = 2`, `confirmedNoStreak = 1`, milestone `FIRST_CHECKIN` tetap utuh meski kekambuhan; angka `/dashboard` cocok 100%. | **Lulus** |
| `UAT-U03` & `UAT-M01` | `USER` + `MODERATOR` | Filter URL/HP/`slot gacor` (`422`), *kill switch* `community_write_enabled`, antrean `/moderation` | 3 muatan terlarang ditolak **`422`**; cerita aman ditahan **`503 COMMUNITY_WRITE_DISABLED`** saat *kill switch* `false` (membuktikan *fail-closed* `T16`); `GET /moderation/queue` (`200`) berjalan bersih. | **Lulus** |
| `UAT-U04` & `UAT-P01` | `USER` + `PARTNER` | Katalog Karya Sandbox (`uat_user1`) & Portal Mitra (`uat_partner`) | `GET /karya/jobs` (`200`) berlabel `demoOnly: true`, `fundingStatus: SANDBOX_FUNDED`; `/partner` (`200`) memuat profil `demoOnly: true` tanpa data kesehatan/keuangan/streak pekerja. | **Lulus** |
| `UAT-U05` | `USER` (`uat_user1`) | Transaksi, nominal negatif, ringkasan, utang `6.000.000 / 750.000 = 8 bln`, bayar pokok, *overpay*, tujuan dana | 3 transaksi (`201`), nominal `-10000` ditolak **`422`**, summary tepat (`4.500.000` masuk, `350.000` judi privat, *disclaimer* tampil); proyeksi utang tepat **`8` bulan**; bayar pokok `750.000` (`201`) menurunkan sisa tepat ke **`5.250.000`**; bayar `6.000.000` ditolak **`422`**; tujuan dana `1.500.000` + alokasi `250.000` (`201`) terpisah dari pengeluaran arus kas (`3.300.000`). | **Lulus** |
| `UAT-S01` | Lintas akun (`uat_user2`, `uat_moderator`) | Uji IDOR utang milik `uat_user1` | Akses lintas akun terhadap utang `uat_user1` oleh `uat_user2` maupun `uat_moderator` sama-sama ditolak **`404`**. | **Lulus** |
| `UAT-A01` | `ADMIN` (`uat_admin1`, `uat_admin2`) | Login `/admin` & akses konsol admin | Kedua akun admin login dan memuat `/admin` tanpa galat di `360/768/1440px` (aturan dual-review editorial sudah dikunci penuh oleh suite integrasi WBS `6.1` PR #50). | **Lulus** |

---

## 4. Rekap Sesi 5 Penguji Target (`Tester-01` sampai `Tester-05`)

| Kode Penguji | Profil | Perangkat / Layar | Ringkasan Hasil Nyata | Status Sesi |
|---|---|---|---|---|
| `Tester-01` | Internal tim (Satria) | Desktop `1440px`, Tablet `768px`, Mobile `360px` | Tahap 1 publik (`UAT-G01`..`G04`, `P1G`) dan Tahap 2 lintas 6 peran (`UAT-U01`..`A01`, `S01`, `S02` 51/51 `0px` overflow) seluruhnya **Lulus**, 0 bug P0. | **Selesai** |
| `Tester-02` | Internal tim (Farros) | Desktop / Mobile | Verifikasi backend, 6 akun staging, dan aturan bisnis/keamanan (menunggu catatan sesi akhir UAT). | **Berjalan** |
| `Tester-03` | Internal tim (Iqbal) | Desktop / Mobile | Regresi E2E Playwright staging 39/39 lulus pasca privasi v2 (`docs/release/wbs-6-2-e2e-report.md`), verifikasi keyboard 6 tautan auth (PR #69). | **Selesai (E2E + UI)** |
| `Tester-04` | Penguji eksternal anonim 1 | Mobile / Desktop | Kartu 6 tugas sintetis siap dijalankan (tanpa data pribadi nyata). | **Menunggu sesi** |
| `Tester-05` | Penguji eksternal anonim 2 | Mobile / Desktop | Kartu 6 tugas sintetis siap dijalankan (tanpa data pribadi nyata). | **Menunggu sesi** |

---

## 5. Daftar Cacat & Triase Bug

| ID Bug | Keparahan | Halaman / URL | Diharapkan | Aktual | PIC | Status Retest |
|---|---|---|---|---|---|---|
| *(0 bug P0 Blocker, 0 bug P1 Mayor, 0 bug P2 Minor ditemukan pada Tahap 1 dan Tahap 2)* | — | — | — | — | — | — |

Temuan operasional di luar bug aplikasi yang langsung diselesaikan saat persiapan UAT:
- `OPS-01` (selesai): Enam akun uji awal yang dibuat via SQL `pgcrypto` ditolak GoTrue `400 invalid_credentials`; Farros mereset/membuat ulang 6 akun `@pulih.test` lewat Supabase Auth Admin API dan seluruh 6/6 akun lulus login live.
- `OPS-02` (selesai): Empat variabel `NEXT_PUBLIC_*` pada GitHub Actions Environment `production` sebelumnya masih kosong (`0` variabel saat dicek lewat `gh variable list --env production`); Farros langsung mengisinya agar menunjuk proyek produksi Singapura baru (`eblintpbhbzmifkswgxd`).
- `OPS-03` (selesai): Record `TXT` SPF Brevo (`v=spf1 include:spf.brevo.com ~all`) belum ada di DNS Cloudflare `mulaipulih.my.id`; Satria menambahkannya dan sudah terverifikasi DNS.

---

## 6. Verifikasi Gate Opsional & Release Checklist M4/M5

| Item / Gate | Acuan | Status Aktual per 7 Des 2026 | Bukti |
|---|---|---|---|
| Gate `G02` (`F09` Kenali Diri) | `D-032`, Issue #51 | **Lulus & Terkunci** (`REFLECTION_ONLY`, 0 request anonim) | PR #53, PR #55, `UAT-G03` |
| Gate `G03` (`F04` Karya) | `D-031`, WBS `3.6` | **Lulus & Terkunci** (Mode Sandbox Terlabel, impor ke Keuangan ditolak `422`) | PR #46, PR #55, `UAT-U04`/`P01` |
| Scope Freeze P1 (6 modul besar) | `D-033`, Issue #58 | **Aktif** (`/circles` & `/lapor` `404`, tidak menjanjikan layanan nyata) | PR #59, `UAT-P1G` |
| Google OAuth #35 (opsional) | `D-034`, PR #66/#67 | **Staging lulus** (Farros login live via tombol Google di `dev.mulaipulih.my.id/login` pada 7 Des, menutup sisi staging `D-034`; tinggal uji live **produksi** saat WBS `7.2` sebelum 13 Des) | PR #66, PR #67, Issue #35 (`#issuecomment-7484649804`) |
| Kill switch `community_write_enabled` | `PRD 3.2`, `TDD 11 T16` | **Terbukti fail-closed** (`503 COMMUNITY_WRITE_DISABLED` saat `false`) | `UAT-U03-M01` |
| WBS `4.11` Design QA & A11y | `NFR`, `D-030` | **Lulus** (51/51 rute × viewport `360/768/1440px` `0px` overflow & 0 console error pada baseline `edba650`; fokus grup auth/consent ditutup terpisah di PR #69/#71) | Dokumen ini (`edba650`) + PR #61, #69, #71 |
| WBS `6.1` Security & concurrency | `TDD 11` | **Selesai** | PR #50 merged |
| WBS `6.2` Playwright E2E staging | `TDD 11` | **Selesai** (39/39 lulus pasca privasi v2) | PR #62 merged, PR #69 |
| WBS `6.4` Backup/restore & rollback | `TDD 10`, `T16` | **Selesai** (41/41 tabel 26 dtk, rollback 8-9 dtk, uptime monitor) | PR #65 merged |
| WBS `6.5` Load test & region Singapura | `NFR`, `D-033` | **Selesai** | PR #55, #57, #63, #68 |
| WBS `7.1` Tahap A & B produksi | `TDD 10` | **Siap approval final** (DB + Auth Singapura + env `production` + DNS SPF/DKIM/DMARC lengkap) | PR #68 merged, Issue #58 |
| WBS `6.3` UAT 5 penguji | `TDD 11` | **Tahap 1 & 2 lulus (0 bug P0)**; keputusan Project Lead: `Tester-04` & `Tester-05` boleh berjalan paralel pasca `WBS 7.2` live, dengan syarat keras sebelum approval `7.1`: PR #72 merge, Issue #74 (`Site URL` dev) beres & teruji live, dan Issue #73 (`/lupa-password`) masuk inbox & lulus uji end-to-end di staging | Dokumen ini & review PR #72 |
