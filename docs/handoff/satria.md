# Handoff: Satria

Pemilik: Satria (UI/UX Designer dan DevOps). Branch kerja: `dev-satria`.
Hanya Satria dan agennya yang menulis berkas ini. Aturan ada di AGENTS.md bagian 12.

Terakhir diperbarui: 9 Des 2026

## Status terakhir

- **Issue #70 (Aset Visual Artikel Edukasi & Konfirmasi Lisensi `docs/design/ASSETS.md`):**
  - Tujuh berkas cover editorial WebP ringan (`1376x768`, `51–117 KB` per berkas, total `~572 KB`, bebas EXIF/XMP, bebas watermark, bebas wajah orang, bebas uang tunai, dan bebas simbol/tangkapan layar situs judi) selesai disiapkan dan dinamai konsisten di `apps/web/public/illustrations/edukasi-*.webp` untuk pemetaan 1-ke-1 `article.slug` seluruh 7 artikel produksi, dengan fallback langsung ke cover token `ArticleCover` (tanpa fallback `category.slug` yang berisiko salah makna).
  - Sumber, pemetaan `article.slug`, catatan transparansi alat generatif gambar (`AGENTS 13`), serta konfirmasi akhir kepemilikan aset merek Pulih sudah dicatat lengkap di `docs/design/ASSETS.md`. Siap diintegrasikan oleh Iqbal pada `apps/web/src/features/education/article-card.tsx`.
- **Produksi pasca-cutover (`8de4409`), hardening Caddy, & koordinasi `D-035`/`D-036` (9 Des 2026):**
  - PR #85 (`9e3c344`) dan PR #87 (`0a17810`) merged; rilis `main` `8de4409` terdeploy ke VPS DEPA (`/opt/pulih`) dengan header keamanan Caddy aktif (`X-Frame-Options: DENY`, `Permissions-Policy`, `-X-Powered-By`, `-Server`), `VPS_HEALTH_OK` (RAM `28%`, disk `34%`), dan terverifikasi `39/39` E2E produksi oleh Iqbal (`WBS 7.3` & `7.6` selesai).
  - Review PR #94 (`F08` BE), PR #95 (`F08` FE), PR #97 (`D-036` BE), PR #98 (`F08` polish tanda terima), PR #99 (TDD/graphify), dan PR #102 (`D-036` FE Paket 1) selesai `APPROVED` dan seluruhnya sudah merged ke `develop`.
  - Issue baru dibuka dari pengujian langsung: Issue #100 (*sticky* sidebar desktop `AppShell`) dan Issue #101 (akses navigasi `/admin` dari `/dashboard` & alur edit artikel `PUBLISHED`).
  - Spreadsheet WBS: `6.3` (`6.3.1`) dan `7.2` (`7.2.1`) sudah `Selesai` (`15/17` P0 Satria selesai; tersisa `WBS 7.4` video demo dan finalisasi `WBS 7.7`).

- WBS 7.2 (`Production deploy + DNS SSL WSS smoke`) & WBS 7.7 (`Runbook, monitoring, saldo dan uptime final`):
  - **Cutover produksi `https://mulaipulih.my.id` & `https://api.mulaipulih.my.id` LIVE pada 8 Desember 2026** dari `main` `2f1a3ae` (`API_IMAGE` `@sha256:f859b6fa...`, `WEB_IMAGE` `@sha256:049d3e0c...`) terhubung ke `pulih-production` Singapura (`eblintpbhbzmifkswgxd`, `aws-1-ap-southeast-1.pooler.supabase.com:6543`).
  - Seluruh penanda rilis baru dan cek kesehatan lulus: `/`, `/jeda`, `/privasi`, `/ketentuan`, `/fitur`, `/brand/pulih-mark-inverse.png` (`200`), `/register` (`Username` 3 kecocokan), `/circles` & `/lapor` (`404`), `/api/v1/health` (`200 ok`), `/api/v1/education/categories` (`200`, `92 ms`), `/docs` (`404`), `/api/v1/me` tanpa token (`401`), `VPS_HEALTH_OK` (RAM `29%`, disk `32%`, 5 kontainer `running`/`healthy`), `PROD_MONITOR_ENABLED=true` + `uptime-monitor.yml` run `48045035073` `success`.
  - Drill backup/restore terisolasi pertama terhadap `pulih-production` menemukan dan memperbaiki penyaringan parameter `uselibpqcompat` pada `infra/scripts/backup-and-restore-drill.sh` (`8/8 PASS` di `test-backup-and-restore-drill.sh`), kemudian lulus penuh `RESTORE_DRILL_OK` (`41/41` tabel, `83/83` baris, `community_write_enabled=f`, total `10 dtk`).
  - Verifikasi API produksi terautentikasi (8 Des 2026, memakai akun uji sintetis tanpa menyimpan kredensial di repo): `GET /api/v1/me` `200` (`365 ms`, `ACTIVE`, `USER`, `Asia/Jakarta`), `/me/consents` `200`, `/dashboard` `200`, `/education/articles` `200` (`7` artikel `D-023`), `/karya/jobs` `200` (`2` pekerjaan Sandbox `demoOnly=true` & `SANDBOX_FUNDED`). Uji live Google OAuth produksi juga sudah lulus oleh Farros (Issue #35 resmi ditutup, `D-034` tuntas).
  - Bukti lengkap tercatat di `docs/release/wbs-7-7-production-runbook.md` Bagian 6.
- WBS 4.11 (`Design QA per halaman dan accessibility audit`) & WBS 6.3 (`UAT lintas role, triage, retest design dan release checklist`):
  - PR #72 (`fbc2381`) sudah di-merge ke `develop` dan naik ke `main` (`2f1a3ae`); `WBS 4.11` selesai. Sesuai keputusan Project Lead (Farros), `Tester-04` dan `Tester-05` untuk `WBS 6.3.1` berjalan paralel pasca `WBS 7.2` live.
- WBS 6.4 / Checklist 6.4.1 (`Backup/restore, rollback, uptime and cost`):
  - **Selesai** dan di-merge ke `develop` lewat PR #65 (`d82c365`). Latihan nyata pada 7 Desember 2026 di VPS DEPA dicatat di `docs/release/wbs-6-4-backup-rollback-monitoring.md`.
  - Rollback & roll-forward digest GHCR immutable di staging lulus untuk Web (`192d71` <-> `bda60b`, 8-9 detik) dan API (`a48497` <-> `f3d197`, 8-9 detik) tanpa mengganggu stack produksi (`pulih-api-1`, `pulih-web-1`, `pulih-caddy-1`).
  - Backup terenkripsi AES-256 (`OpenSSL 3.5.5`, PBKDF2 600k) dan restore terisolasi (`postgres:17-alpine`, `--tmpfs`) lulus 100% paritas (`41/41` tabel, `149/149` baris, total 26 detik vs target pilot RTO 2 jam), termasuk penanganan dependensi FK `profiles.auth_user_id -> auth.users(id)` via restore 3 fase.
  - Skrip operasional dan tes ditambah di `infra/scripts/backup-and-restore-drill.sh` (`7/7` tes lulus), `infra/scripts/vps-health-check.sh` (`VPS_HEALTH_OK`: RAM 29%, disk 25%), dan `.github/workflows/uptime-monitor.yml` (probe eksternal tiap 3 jam untuk web, `/api/v1/health`, DB read `/api/v1/education/categories`, dan `/docs` 404). Siap direview Farros untuk gerbang WBS 7.1 -> 7.2.

- WBS 2.12 / Checklist 2.12.1 / Gate G02 (`Review instrument, bantuan resmi, privacy copy`):
  - Sesuai konfirmasi tertulis pada GitHub Issue #51, submission TECHCOMFEST 2027 (18 Desember 2026) resmi dikunci pada Jalur B (`REFLECTION_ONLY` tanpa skor klinis) karena belum ada catatan tinjauan tertulis dari psikolog berizin.
  - Inventaris lengkap audit copy aktual di `develop` (`f512d52`) ditulis di `docs/design/copy-and-referral-review.md`, mencakup 6 pertanyaan refleksi `/skrining`, 5 panduan bantu diri `/jeda`, teks kekambuhan Nyala, direktori `/bantuan` (`Healing119`, `AduanKonten`, `CekRekening`, `Sikapi Uangmu` dengan 1 catatan minor non-blocking di `help-directory.tsx` L35), serta `/privasi` dan `/ketentuan` (`2026-11-30-v1`).
- WBS 4.12 / Checklist 4.12.1 (`Skenario UAT, fixture dan materi demo sintetis`):
  - PR #49 (`c38861f`) sudah di-merge ke `develop`. Berkas berada di `docs/design/uat-scenarios-and-demo-pack.md` beserta 2 berkas CSV siap unggah (`docs/design/uat-fixtures/kry02-katalog-umkm-sintetis.csv` dan `docs/design/uat-fixtures/kry05-jadwal-bulanan-sintetis.csv`).
- WBS 3.6 / Checklist 3.6.1 / Gate G03 (`Validasi pekerjaan nyata dan SOP pembayaran`):
  - PR #46 (`d9ce5e7`) sudah di-approve Farros dan Iqbal serta di-merge ke `develop`. Paket validasi dan SOP berada di `docs/design/karya-validation-sop.md` (menetapkan jalur fallback resmi **Mode Sandbox Terlabel** `demoOnly: true` / `SANDBOX_FUNDED`, 6 contoh pekerjaan `KRY-01`..`KRY-06`, dan SOP pembayaran manual serta sengketa).
- Figma (`PULIH-TECHOMFEST`): halaman baru `Email Templates` (`node-id=399-2`) selesai dibuat berisi master component `Email/Header` (Hijau Pulih `#1b5e4a` + logo putih di tengah) dan `Email/Footer` (600px) beserta 2 preview email autentikasi (`Verifikasi Email` dan `Reset Kata Sandi`).
- Lingkungan lokal: branch `dev-satria` sudah disinkronkan dengan `origin/develop`, `pnpm install --frozen-lockfile` sudah berjalan, `.env` lokal (`apps/api/.env` dan `apps/web/.env.local`) sudah disiapkan, pasangan SSH key `ed25519` lokal untuk VPS DEPA sudah dibuat (private key hanya di laptop lokal), Docker Desktop lokal dan GitHub CLI (`gh`) sudah terpasang.
- Figma (`PULIH-TECHOMFEST`, URL utama: https://www.figma.com/design/W1G618brdZXX1Z6Gi2tMkI/PULIH-TECHOMFEST):
  - WBS 1.2: 2 arah visual pembanding selesai di halaman `Scrapping Design` (Arah A Tenang & Taktil: https://www.figma.com/design/W1G618brdZXX1Z6Gi2tMkI/PULIH-TECHOMFEST?node-id=100-51, Arah B Terukur & Bersih: https://www.figma.com/design/W1G618brdZXX1Z6Gi2tMkI/PULIH-TECHOMFEST?node-id=101-51). Arah A + Logo Konsep 2 (Jeda & Napas) dipilih sementara untuk direview tim.
  - WBS 1.3: Sitemap IA 6 route group, 3 user flow inti, dan wireframe fondasi Login + Consent 18+ (360px) serta App Shell (Desktop + MobileBottomBar 360px) selesai di `Scrapping Design` (https://www.figma.com/design/W1G618brdZXX1Z6Gi2tMkI/PULIH-TECHOMFEST?node-id=113-89).
  - WBS 1.4: 41 variabel `Pulih Tokens` (dengan scope spesifik dan WEB code syntax `var(--...)`), 12 Text Styles (`Fraunces` + `Plus Jakarta Sans`), 2 Effect Styles (`Elevation/Card`, `Elevation/Soft`), papan panduan `Aturam dam Arah Design` (https://www.figma.com/design/W1G618brdZXX1Z6Gi2tMkI/PULIH-TECHOMFEST?node-id=106-2, termasuk 3 konsep logo), dan 11 kelompok Component Set di `Scrapping Design` (https://www.figma.com/design/W1G618brdZXX1Z6Gi2tMkI/PULIH-TECHOMFEST?node-id=109-51) sudah selesai. Ekspor file logo ke `apps/web/public/brand/` serta `docs/design/tokens.md` dan `docs/design/ASSETS.md` menunggu persetujuan tim atas Arah A dan Logo Konsep 2.
  - WBS 2.11.1 dan 2.11.2 (Paket 1 Hi-Fi): 10 layar di halaman `04 Public dan Auth` (https://www.figma.com/design/W1G618brdZXX1Z6Gi2tMkI/PULIH-TECHOMFEST?node-id=88-11) selesai: Landing Desktop (`118-161`) dan Mobile (`118-364`), 5 layar Auth (`119-261` sampai `119-443`, mulai dari https://www.figma.com/design/W1G618brdZXX1Z6Gi2tMkI/PULIH-TECHOMFEST?node-id=119-261), Kenali Judol + Kalkulator (`120-356`), Detail Artikel (`120-435`), Direktori Bantuan Healing119 + FAQ (`120-490`).
  - Prototype ALL-IN-1 (F00 sampai F14, 50 artboard mandiri terverifikasi screenshot — 1 layar = 1 halaman/kondisi tanpa campuran if-else, 0 tumpang tindih) di halaman `Designing (proto)` (https://www.figma.com/design/W1G618brdZXX1Z6Gi2tMkI/PULIH-TECHOMFEST?node-id=165-186):
    - Zona A Web Desktop 1440px (https://www.figma.com/design/W1G618brdZXX1Z6Gi2tMkI/PULIH-TECHOMFEST?node-id=209-546, 37 layar urut W01 sampai W37):
      - W1 Publik & Kesadaran: W01 Landing (`177-29`), W02 Edukasi & Kalkulator (`177-230`).
      - W2 Jeda & Skrining Anonim: W03 Jeda 1 (`174-17`), W04 Jeda 2 (`202-92`), W05 Jeda 3 (`202-166`), W06 Jeda Selesai (`202-239`), W07 Skrining (`175-20`), W08 Hasil Skrining A Refleksi (`202-285`), W09 Hasil Skrining B Fallback Tanpa Skor (`202-355`).
      - W3 Auth, Onboarding & Privasi: W10 Login & Sesi Kedaluwarsa (`202-427`), W11 Login Validasi & Galat (`202-475`), W12 Daftar 18+ (`202-522`), W13 Verifikasi Email (`202-581`), W14 `/atur-ulang-password` (`202-620`), W15 Onboarding (`202-666`), W16 Pengaturan & 6 Consent D-015..D-021 (`178-147`).
      - W4 Pemulihan Harian: W17 Dashboard (`169-5`), W18 Nyala Aktif PR #13 (`170-13`), W19 Nyala Empty `totalCheckins=0` (`208-152`), W20 Nyala Relapse Tanpa Hukuman (`208-240`).
      - W5 Karya & Portal Mitra: W21 Marketplace Sandbox (`181-47`), W22 Modal Klaim Snapshot (`208-344`), W23 Workspace Revisi v2 (`208-381`), W24 Workspace Konfirmasi Bayar Eksternal (`181-307`), W25 Portal Mitra (`182-56`).
      - W6 Keuangan Privat: W26 Tab Kewajiban Pokok vs Bunga (`182-168`), W27 Tab Transaksi, Grafik + Teks Alternatif & Defisit (`208-476`), W28 Modal Tambah Transaksi (`208-594`).
      - W7 Sosial, Rujukan & Moderasi/Admin: W29 Ruang Cerita Feed (`187-71`), W30 Thread Aktif (`208-637`), W31 Thread Mode Baca-Saja (`208-735`), W32 Bantuan Resmi Healing119 + Gate P1 `/professional` (`187-300`), W33 Pusat Moderasi & Admin (`191-80`).
      - W8 Modul P1 & QA: W34 Lapor Judol `/lapor` (`209-188`), W35 Recovery Circles `/circles` (`209-285`), W36 Scoped Messaging F13 (`209-370`), W37 Matriks 8 Status UI Wajib (`191-296`).
    - Zona B Mobile 360px, Tablet 768px & Aset Lomba (https://www.figma.com/design/W1G618brdZXX1Z6Gi2tMkI/PULIH-TECHOMFEST?node-id=209-574, 13 artboard):
      - M1 Publik, Jeda & Skrining: M01 Landing (`177-159`), M02 Detail Artikel (`177-348`), M03 Jeda Luring (`174-158`), M04 Skrining (`175-129`).
      - M2 Pemulihan Harian: M05 Dashboard (`169-290`), M06 Bottom Sheet Drawer "Lainnya" (`195-155`), M07 Nyala (`170-323`).
      - M3 Ekonomi & Sosial: M08 Karya (`181-232`), M09 Keuangan (`182-322`), M10 Ruang Cerita (`187-228`).
      - T1 & A1-A2 Mandiri: T01 Tablet 768px Dashboard (`209-457`), A01 OG Image 1200×630 (`209-503`), A02 Thumbnail Video Demo 1280×720 (`209-526`).
  - Halaman bersih siap *wireframing* / *prototyping* (salinan dan layar lengkap langsung di kanvas gelap `#1E1E1E` tanpa Section/banner latar, 1 layar = 1 halaman/kondisi, urut Landing -> Publik -> Auth/Consent -> Dashboard/Nyala/Pemulihan -> Jeda -> Skrining -> Karya/Mitra -> Keuangan -> Ruang Cerita -> Konsultasi/Notifikasi/Pengaturan -> Moderasi/Admin -> P1, 0 tumpang tindih, telah diverifikasi terhadap TDD v1.2 dan `D-015`..`D-021`):
    - `Design Web` (https://www.figma.com/design/W1G618brdZXX1Z6Gi2tMkI/PULIH-TECHOMFEST?node-id=221-206): 57 layar Desktop 1440px (`01` Landing sampai `57` P1 Portal Profesional, sudah mencakup perbaikan TDD 4.3/4.6/5.1/5.3/6.2: pemisahan Alokasi Tujuan Dana dari pengeluaran, tautan bantuan di banner defisit, intensitas dorongan opsional 0–10 di Jeda, *toggle* `hide_streak`, penanda *re-auth* ekspor/hapus akun, serta 21 layar P0 & P1 tambahan).
    - `Design Mobile` (https://www.figma.com/design/W1G618brdZXX1Z6Gi2tMkI/PULIH-TECHOMFEST?node-id=221-207): 34 layar Mobile seragam ukuran iPhone 13 (`390×844` px, *body* mendukung *vertical scroll* dengan Top Bar dan Bottom Nav menempel rapi, `01` Landing sampai `34` Pengaturan Privasi & 6 Consent, 0 tumpang tindih).
- PR #10 (`[1.10, 1.11, 1.12]` DEPA VPS, Docker API stack, GHCR, dan Vercel workflow) sudah disetujui Farros (`e543657`) dan di-merge ke `develop` (termasuk `publish-ghcr` hijau di `develop`). PR #13 (Nyala API milik Farros) juga sudah direview (`Approve`) dan di-merge ke `develop`.
- Keputusan `D-027` (koordinasi offline Farros, Iqbal, Satria): hosting `@pulih/web` dipindah dari Vercel Hobby (`TEAM_ACCESS_REQUIRED`) ke VPS DEPA 4 GB menggunakan Docker Next.js standalone (`apps/web/Dockerfile`), workflow GHCR `.github/workflows/release-web.yml` (`ghcr.io/elnathz/pulih-web`) dengan GitHub Actions Environment terpisah (`staging` untuk `develop`, `production` untuk `main`) dan validasi fail-fast variabel `NEXT_PUBLIC_*`, serta reverse proxy Caddy bersama `@pulih/api` (`compose.prod.yml`, `infra/caddy/Caddyfile`). `.github/workflows/deploy-web.yml` dinonaktifkan ke `workflow_dispatch` saja.

## Langkah berikutnya

1. Handoff 7 berkas cover editorial WebP (`Issue #70`) ke Iqbal agar dipasang pada `apps/web/src/features/education/article-card.tsx` berdasarkan pemetaan 1-ke-1 `article.slug` + fallback cover token.
2. Menyiapkan naskah final, merekam (15 sampai 16 Des pasca batas keras rilis `main` 14 Des 23.59 WIB), mengedit, dan mengekspor video demo lomba (`WBS 7.4`) dari `https://mulaipulih.my.id`.
3. Memperpanjang VPS DEPA sebelum 20 Desember 2026 (jatuh tempo 27 Des 2026), menjalankan 1x rilis gabungan + backup drill final (`48/48` tabel), dan memfinalisasi `docs/release/wbs-7-7-production-runbook.md` (`WBS 7.7`).

## Blocker

- Tidak ada blocker teknis P0 terbuka. Produksi `https://mulaipulih.my.id`, header keamanan Caddy, 7 artikel edukasi, 2 tugas Karya Sandbox, dan Google OAuth produksi (`D-034`) sudah aktif.

## Butuh dari anggota lain

- Iqbal:
  1. Integrasi 7 berkas `apps/web/public/illustrations/edukasi-*.webp` ke `apps/web/src/features/education/article-card.tsx` (`Issue #70`).
  2. Tindak lanjut Issue #100 (*sticky* sidebar desktop `AppShell`) dan navigasi role pada Issue #101.
- Farros:
  1. Keputusan alur editorial artikel `PUBLISHED` pada Issue #101.
  2. Review PR aset Issue #70 dan konfirmasi akhir *handover* akses `WBS 7.7` setelah perpanjangan VPS DEPA.
