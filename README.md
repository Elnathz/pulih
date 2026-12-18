# Pulih

> Masa depan bukan taruhan.

Pulih adalah aplikasi web pendamping pemulihan perilaku dan kesejahteraan digital (*digital wellbeing*) bagi orang dewasa di Indonesia yang ingin mengurangi atau berhenti dari kebiasaan judi online.

Karya tim **Tiga Mahasiswa Melawan Bandar** untuk **TECHCOMFEST 2027** (Kategori Web Application, Subtema 3: Smart Lifestyle dan Digital Wellbeing).

- **Farros Rifantiarno Ramadhani** (`Elnathz`) — Project Lead & Backend Engineer
- **Muhammad Iqbal Junialdi** (`norelac`) — Frontend Engineer
- **Satria Hutama** (`Jo9looo`) — UI/UX Designer & DevOps Engineer

## Batas Produk dan Prinsip Keamanan (*Safety-by-Design*)

Pulih **bukan** layanan medis, **bukan** alat diagnosis/terapi, **bukan** dompet digital/escrow, dan **bukan** produk judi. Seluruh data uji pada lingkungan kompetisi adalah data sintetis.

1. **Akses bantuan tanpa akun**: Edukasi (`/edukasi`), panduan bantu diri Jeda (`/jeda`), refleksi anonim (`/skrining`), dan direktori rujukan resmi (`/bantuan`, termasuk `Healing119`, `AduanKonten`, `CekRekening`, `Sikapi Uangmu`) terbuka tanpa login dan tanpa menyimpan data pribadi.
2. **Gate G02 — `REFLECTION_ONLY` (`D-032`)**: Tanpa tinjauan tertulis psikolog berizin, fitur skrining dikunci pada refleksi anonim lokal di memori peramban (`0` pengiriman jaringan, `0` penyimpanan) tanpa skor klinis.
3. **Gate G03 — Karya Mode Sandbox Terlabel (`D-031`)**: Tanpa mitra eksternal berdana nyata, modul Karya berjalan dalam mode Sandbox terlabel (`demoOnly: true`, `SANDBOX_FUNDED`) tanpa dompet, tanpa escrow, dan impor pembayaran Sandbox ke buku catatan Keuangan ditolak (`422`).
4. **Non-punitif**: Kekambuhan (*relapse*) tidak pernah mencabut milestone kumulatif, akses bantuan, atau hak atas upah pekerjaan Karya.
5. **Privasi dan enkripsi**: 59 tabel bisnis disimpan pada schema `pulih_private` (default deny terhadap `anon`/`authenticated`), kredensial runtime `pulih_runtime` dipisah dari migrasi (`D-014`), catatan pribadi dan data sensitif dienkripsi tingkat aplikasi (AES-256-GCM, tanpa klaim E2EE), lampiran memakai bucket privat dengan signed URL berumur pendek, dan seluruh respons privat memakai `Cache-Control: no-store`.

## Modul P0 dan P1 yang Dibangun

| ID | Modul | Ringkasan Fungsionalitas |
|---|---|---|
| F00 | Akun, Privasi, Consent | Registrasi anti-prefetch email (`POST /auth/callback`), opsi masuk Google (`D-034`), verifikasi JWT JWKS, RBAC berbasis DB, username unik, persetujuan Ketentuan (`2026-11-30-v1`) dan Privasi (`2026-12-07-v2`), audit log minimal, serta pengalihan otomatis ke workspace sesuai peran. |
| F01 | Kenali Judol (`/edukasi`, `/kalkulator`) | Daftar & detail artikel editorial ber-slug, pencarian, filter kategori, kalkulator pengeluaran judi publik mandiri (`/kalkulator`), alur editorial admin dual-review (`D-023`). |
| F02 | Ruang Cerita (`/cerita`) | Feed kronologis teks saja dengan moderasi pra-tayang, filter URL/kontak/promosi tersamarkan, komentar, dukungan, bookmark, blokir, laporan, dan kill switch fail-closed `community_write_enabled`. |
| F03 | Nyala (`/check-in`) | Check-in harian berbasis tanggal lokal IANA, kalender riwayat, dua streak terpisah (streak check-in vs laporan mandiri bebas judi), preferensi privasi `hideStreak`, koreksi dengan optimistic locking (`revision`) + idempotensi, dan milestone kumulatif permanen. |
| F04 | Karya (`/karya`, `/karya/saya`, `/partner`) | Verifikasi mitra, logo mitra & sampul pekerjaan privat (`D-040`), penerbitan tugas dengan snapshot tarif/tenggat immutable, klaim kuota atomik (`FOR UPDATE`), submission teks/berkas/video MP4 privat berversi, review dan revisi terbatas, perpanjangan tenggat, sengketa admin, unggahan privat bervalidasi server (`Storage.info()`), dan konfirmasi bayar eksternal. |
| F05 | Keuangan (`/keuangan`) | Ledger transaksi IDR berbasis `BigInt` (tanpa floating point), void+replacement atomik, pencatatan utang terenkripsi, pembayaran utang atomik tanpa pengurangan ganda, kalkulator proyeksi jujur, tujuan dana, Payday Checklist manual non-transfer (`D-036`), dan impor opsional pembayaran Karya terkonfirmasi (tolak Sandbox `422`). |
| F06 | Rujukan Resmi & Konsultasi (`/bantuan`, `/konsultasi`, `/professional`) | Direktori bantuan dan pelaporan resmi (`Healing119`, `AduanKonten`, `CekRekening`, `Sikapi Uangmu`) tanpa klaim ketersediaan 24 jam palsu (`D-024`), direktori pendamping `/konsultasi` & halaman detail `/konsultasi/[id]` dengan pemisahan jadwal sesi perkenalan gratis vs sesi berbayar eksternal, ajukan/jadwalkan ulang/batalkan janji temu, serta Workspace Profesional `/professional` (`D-038`). |
| F07 | Recovery Circles (`/circles`) | Empat circle komunitas bertema (`pemulihan`, `keluarga`, `keuangan`, `produktivitas`) dengan moderasi pra-tayang penuh (`D-037`). |
| F08 | Lapor Judol (`/lapor`, `/laporan-saya`) | Pelaporan situs/rekening judi oleh tamu (token pelacakan satu kali via header `X-Report-Token`) maupun pengguna terdaftar dengan unggahan bukti privat, deteksi duplikat `HMAC-SHA256`, defanging target non-klik, dan rujukan kanal resmi (`D-035`). |
| F09 | Kenali Diri (`/skrining`) | Refleksi diri anonim 100% di sisi klien (`REFLECTION_ONLY`, `D-032`) tanpa skor klinis dan disertai rujukan resmi. |
| F10 | Dashboard (`/dashboard`) | Agregasi otoritatif `RepeatableRead` untuk ringkasan Nyala 7 hari, pola pemicu (minimal 7 catatan), Jeda, ringkasan Keuangan/Karya/Konsultasi, aksi harian deterministik, dan status modul jujur (`D-028`). |
| F11 | Jeda (`/jeda`) | Panduan bantu diri deterministik tanpa AI (`NON_CLINICAL_SELF_HELP`, `D-026`) berbasis pemicu dan intensitas dorongan, panduan napas interaktif, rujukan krisis otomatis saat distres tinggi, dan fallback luring. |
| F12 | Progressive Benefits & Profil (`/profil`) | Keterampilan pengguna (`SELF_DECLARED` dan promosi otomatis `VERIFIED_WORK` pasca-pembayaran terkonfirmasi), katalog keterampilan berkategori, Tingkat Karya, dan visibilitas tingkat opsional di Ruang Cerita (`D-036`). |
| F13 | Chat Karya Realtime (`/karya/saya?tab=chat`, `/partner/chat`) | Diskusi terikat penugasan Karya dengan Socket.IO + transactional outbox, enkripsi pesan tingkat aplikasi, pengiriman optimistis dengan tanda baca monotonik, sunting (`Diedit`), tarik pesan (`Pesan ditarik`), dan unggah foto privat JPEG/PNG (`D-039`). |
| F14 | Pusat Moderasi & Notifikasi (`/admin`, `/admin/moderasi`, `/notifikasi`) | Panel Admin untuk mitra, pekerjaan, katalog keterampilan, sengketa, dan artikel; konsolidasi Pusat Moderasi di `/admin/moderasi` di bawah peran `ADMIN` (`D-041`) dengan antrean FIFO, 13 kode alasan teraudit, sanksi, kill switch komunitas, serta notifikasi in-app berteks netral (`/notifikasi`). |

Seluruh modul P0 dan P1 inti (`F00` sampai `F14`, keputusan `D-001` sampai `D-041`) telah terintegrasi di `develop` dengan batas produk non-klinis dan non-escrow yang terjaga.

## Arsitektur dan Struktur Monorepo

Stack utama: **pnpm monorepo** (ESM, TypeScript strict), **Next.js 16** (App Router, Tailwind CSS, shadcn/ui, TanStack Query, React Hook Form, Zod), **NestJS 12**, **Prisma 7** (`@prisma/adapter-pg`), **PostgreSQL 17 / Supabase** (Auth, DB, Storage privat), **Vitest 4**, serta deployment container Linux (**GitHub Actions -> GHCR -> VPS DEPA 2 vCPU / 4 GB RAM + Caddy HTTPS**, `D-027`).

```text
pulih/
├── apps/
│   ├── api/                    Backend NestJS (@pulih/api, port 3001)
│   │   ├── prisma/             schema.prisma (59 model), 28 migrasi SQL, seed role & dev
│   │   ├── scripts/            OpenAPI generator & load-test-p0.mjs
│   │   ├── src/modules/        auth, users, consent, education, recovery,
│   │   │                       intervention, screening, community, moderation,
│   │   │                       karya, finance, consultation, messaging,
│   │   │                       reporting, notifications, database
│   │   └── test/               Suite e2e, keamanan DB, & konkurensi PostgreSQL
│   └── web/                    Frontend Next.js (@pulih/web, port 3000)
│       ├── public/             Aset merek & ilustrasi (lisensi di docs/design/ASSETS.md)
│       └── src/                app/(public|auth|user|partner|professional|admin), features/, components/, lib/
├── packages/
│   └── contracts/              Tipe DTO & OpenAPI hasil generate (@pulih/contracts)
├── docs/                       PRD, TDD, SETUP, decisions.md, legal/, design/, performance/, release/
├── infra/                      Konfigurasi Caddy, panduan VPS & DNS
├── .github/workflows/          CI, Release API Image, Release Web Image
├── compose.prod.yml            Orkestrasi produksi API + Web + Caddy
└── AGENTS.md                   Aturan rekayasa dan batas produk tim
```

## Prasyarat dan Menjalankan Lokal

| Alat | Versi | Cek |
|---|---|---|
| Node.js | `26.12.0` (`.node-version`) | `node --version` |
| pnpm | `12.23.0` (`packageManager`) | `pnpm --version` |
| Git | Terbaru | `git --version` |

Jalankan dari root repository (PowerShell):

```powershell
git clone https://github.com/Elnathz/pulih.git
cd pulih
pnpm install
Copy-Item apps/api/.env.example apps/api/.env
Copy-Item apps/web/.env.example apps/web/.env.local
pnpm dev
```

| Layanan | URL Lokal |
|---|---|
| Web (`@pulih/web`) | http://localhost:3000 |
| Health API (`@pulih/api`) | http://localhost:3001/api/v1/health |
| Swagger OpenAPI (non-produksi) | http://localhost:3001/docs |

Rincian lengkap variabel lingkungan (`DATABASE_URL`, `DIRECT_URL`, `SUPABASE_*`, `CONSENT_CURRENT_VERSIONS`, kunci enkripsi/HMAC, dan env tuning pool/cache WBS `6.5`) tersedia di [docs/SETUP.md](docs/SETUP.md) dan berkas `.env.example` masing-masing paket. Jangan pernah commit berkas `.env` atau kredensial ke repository.

## Panduan Uji Cepat untuk Juri

1. **Akses tanpa akun (Tamu)**: buka `/` untuk melihat ringkasan 5 pilar dan pratinjau aplikasi, lalu coba `/jeda` (panduan bantu diri instan tanpa login), `/edukasi`, `/kalkulator` (kalkulator pengeluaran lokal), `/skrining` (refleksi anonim non-klinis), `/lapor` (pelaporan situs/rekening judi), dan `/bantuan` (rujukan resmi `Healing119`, `AduanKonten`, `CekRekening`).
2. **Daftar atau masuk akun baru**: buka `/register` (konfirmasi usia 18+) atau masuk dengan Google di `/login`, lalu lengkapi persetujuan Ketentuan dan Privasi di `/onboarding`.
3. **Pemulihan harian**: di `/dashboard`, `/check-in` (Nyala), dan `/keuangan`, catat kondisi harian, tinjau riwayat 7 hari dan kalender bulanan, serta kelola pemasukan/pengeluaran, utang, target dana, dan Payday Checklist.
4. **Recovery-to-Opportunity & Dukungan**: jelajahi `/karya` -> `/karya/saya` (termasuk ruang diskusi realtime `Chat`), buka `/konsultasi` -> `/konsultasi/[id]` untuk melihat jadwal sesi perkenalan gratis dan sesi berbayar di luar aplikasi, serta kunjungi `/cerita` dan `/circles`.

## Akun Demo di Staging

Akun ini memakai data sintetis di Supabase `pulih-development`. Gunakan kata sandi dari kanal privat tim. Lihat [panduan UAT](docs/design/uat-scenarios-and-demo-pack.md) untuk skenario pengujian.

| Peran | Email | Mulai dari |
|---|---|---|
| Tamu | Tanpa akun | `/jeda`, `/edukasi`, `/bantuan` |
| Pengguna dengan riwayat | `uat.budi@pulih-uat.example.com` | `/dashboard`, `/check-in`, `/keuangan` |
| Pengguna untuk percobaan baru | `uat.sari@pulih-uat.example.com` | `/dashboard`, `/karya`, `/konsultasi` |
| Mitra | `uat.mitra@pulih-uat.example.com` | `/partner` |
| Profesional | `uat.professional@pulih-uat.example.com` | `/professional` |
| Admin pertama | `uat.admin1@pulih-uat.example.com` | `/admin`, lalu **Pusat Moderasi** (`/admin/moderasi`) |
| Admin kedua | `uat.admin2@pulih-uat.example.com` | `/admin`, untuk skenario review dua admin |

Setelah rilis D-041 terpasang, pengujian moderasi memakai **Admin pertama**. Pusat Moderasi hanya dapat diakses oleh akun `ADMIN`. Migrasi mencabut peran `MODERATOR` dari akun lama dan mempertahankan peran lain yang sudah dimiliki akun tersebut. [Log keputusan D-041](docs/decisions.md)

Untuk menyiapkan staging, gunakan konfigurasi `apps/api/.env` dari Supabase dev yang sudah dimigrasi. Jalankan `db:seed` pada database dev jika role dasar belum ada. Seeder demo memerlukan `SUPABASE_SERVICE_ROLE_KEY`, `CONSENT_CURRENT_VERSIONS` dari konfigurasi API staging, dan `DEMO_ACCOUNT_PASSWORD` dari kanal privat tim. Masukkan rahasia lewat konfigurasi lokal yang diabaikan Git atau pengelola rahasia. Dari root repo, jalankan:

```powershell
$env:ALLOW_DEV_DEMO_SEED = '1'
pnpm --filter @pulih/api db:seed:dev-demo
Remove-Item Env:ALLOW_DEV_DEMO_SEED
```

Seeder menyediakan pekerjaan dan tugas Karya sandbox, slot dan riwayat Konsultasi simulasi, check-in Nyala, transaksi, tujuan dana, serta contoh kiriman dan balasan Ruang Cerita. Tenggat pekerjaan dan tanggal slot dihitung saat pertama dibuat. Pengulangan seeder mempertahankan kata sandi dan perubahan pada data UAT yang sudah ada.

- Riwayat Jeda sintetis memakai versi persetujuan `intervention` dari `CONSENT_CURRENT_VERSIONS` untuk akun Budi. Seeder menghormati riwayat persetujuan yang sudah ada.
- Contoh utang memerlukan `APP_ENCRYPTION_KEY` dan `KEY_VERSION` yang sama dengan API staging. Contoh Laporan Saya juga memerlukan `REPORT_HMAC_KEY`. Gunakan konfigurasi dari pengelola rahasia tim.
- Untuk artikel demo, gunakan seeder editorial `db:seed:dev-education`. Status fitur tulis Ruang Cerita mengikuti persetujuan moderasi pada lingkungan yang dipakai.

## Perintah Harian, Migrasi, dan Pengujian

| Perintah | Fungsi |
|---|---|
| `pnpm dev` | Menyalakan API dan Web bersamaan dengan hot reload |
| `pnpm lint` | Lint semua paket (`oxlint --type-aware` API, ESLint Web) |
| `pnpm typecheck` | Typecheck TypeScript seluruh workspace |
| `pnpm test` | Menjalankan seluruh unit test Vitest (`@pulih/api` & `@pulih/web`) |
| `pnpm test:e2e` | Menjalankan 27 suite e2e HTTP API (termasuk boundary keamanan) |
| `pnpm --filter @pulih/web test:e2e` | Menjalankan 39 tes Playwright Chromium terhadap `PLAYWRIGHT_BASE_URL` (default staging; tes bersesi butuh `E2E_USER_EMAIL`/`E2E_USER_PASSWORD`) |
| `pnpm build` | Build `@pulih/contracts`, `@pulih/api`, dan `@pulih/web` |
| `pnpm --filter @pulih/api contracts:check` | Memastikan `@pulih/contracts` sinkron dengan OpenAPI DTO |
| `pnpm --filter @pulih/api db:migrate` | Menerapkan migrasi Prisma yang masih tertunda via `DIRECT_URL` |
| `pnpm --filter @pulih/api db:seed` | Seed 4 role dasar (`USER`, `PARTNER`, `PROFESSIONAL`, `ADMIN`) secara idempoten |
| `pnpm --filter @pulih/api db:status` | Mengecek status migrasi database |

Tes integrasi & beban lanjutan (opt-in, hanya untuk database `dev`, bukan produksi — lihat [docs/SETUP.md](docs/SETUP.md)):
- `WBS61_SECURITY_DB_TEST=1` (`test/security-database.integration.spec.ts`): audit hak akses `anon`/`authenticated`/`pulih_runtime` di seluruh tabel `pulih_private`.
- `WBS61_CONCURRENCY_TEST=1` (`test/p0.concurrency.integration.spec.ts`): uji konkurensi PostgreSQL nyata (Nyala check-in, pembayaran utang `FOR UPDATE`, impor Karya).
- `node apps/api/scripts/load-test-p0.mjs`: uji beban reproduktif 20 VU (laporan hasil sebelum/sesudah optimasi tercatat di [docs/performance/wbs-6-5-load-test-report.md](docs/performance/wbs-6-5-load-test-report.md)).

## Dokumentasi Proyek dan Tautan Submission

- Kebutuhan produk: [docs/PRD.md](docs/PRD.md)
- Desain teknis & skema: [docs/TDD.md](docs/TDD.md)
- Panduan setup & CI/CD: [docs/SETUP.md](docs/SETUP.md)
- Log keputusan arsitektur (`D-001`..`D-041`): [docs/decisions.md](docs/decisions.md)
- Lisensi & inventaris aset: [docs/design/ASSETS.md](docs/design/ASSETS.md)
- Audit copy & Gate G02: [docs/design/copy-and-referral-review.md](docs/design/copy-and-referral-review.md)
- SOP Sandbox Karya & Gate G03: [docs/design/karya-validation-sop.md](docs/design/karya-validation-sop.md)
- Laporan E2E Playwright WBS 6.2: [docs/release/wbs-6-2-e2e-report.md](docs/release/wbs-6-2-e2e-report.md)
- Laporan Design QA 4.11 & UAT lintas peran WBS 6.3: [docs/release/wbs-6-3-uat-triage-and-release-checklist.md](docs/release/wbs-6-3-uat-triage-and-release-checklist.md)
- Laporan backup, restore, rollback & monitoring WBS 6.4: [docs/release/wbs-6-4-backup-rollback-monitoring.md](docs/release/wbs-6-4-backup-rollback-monitoring.md)
- Laporan load test WBS 6.5: [docs/performance/wbs-6-5-load-test-report.md](docs/performance/wbs-6-5-load-test-report.md)
- Checklist kesiapan produksi WBS 7.1: [docs/release/wbs-7-1-production-readiness.md](docs/release/wbs-7-1-production-readiness.md)
- Runbook cutover & operasional produksi WBS 7.2 / 7.7: [docs/release/wbs-7-7-production-runbook.md](docs/release/wbs-7-7-production-runbook.md)
- Tautan produksi publik: https://mulaipulih.my.id (kesehatan API: https://api.mulaipulih.my.id/api/v1/health)
- Tautan video demo (Google Drive viewer): *Akan diisi setelah finalisasi video demo WBS 7.4.*

## Alur Kerja Git Tim

```text
dev-eln    ─┐
dev-iqbal  ─┼── PR (merge commit + review + CI) ──> develop ── PR rilis ──> main
dev-satria ─┘
```

Hanya 5 branch resmi yang aktif (`main`, `develop`, `dev-eln`, `dev-iqbal`, `dev-satria`). Detail aturan review, commit atomik, dan kepatuhan rulebook lomba tercatat di [AGENTS.md](AGENTS.md).
