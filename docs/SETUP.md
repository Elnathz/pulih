# Pulih: Panduan Pengembangan dan Deployment

| | |
|---|---|
| Tim | Tiga Mahasiswa Melawan Bandar |
| Versi | 1.2, 28 November 2026 |
| Status | Draft implementasi dan serah terima |

Panduan ini adalah baseline untuk membangun repository baru. Ini bukan klaim bahwa repository, VPS, domain, atau Supabase sudah disiapkan. Cocokkan versi tool yang dipin dengan hasil PoC sebelum commit. Gunakan data sintetis di semua environment kompetisi.

## 0. Dokumen acuan dan urutan kerja

| Dokumen | Isi |
|---|---|
| `docs/PRD.md` | Kebutuhan dan scope P0 dan P1 |
| `docs/TDD.md` | Arsitektur, API, dan kontrak desain (bagian 16) |
| WBS dan Timeline (Google Sheet: https://docs.google.com/spreadsheets/d/1VcPWrpa_3GEu9cwD3m5oemro8VNmm8cFKUu1Y0YY4F0/edit) | Jadwal dan PIC. Filter tab Checklist sesuai nama masing-masing |
| `docs/UI-UX-Brief.md` | Panduan Satria: inventaris layar, Figma, review, QA |
| `AGENTS.md` di root | Instruksi untuk coding agent |

Simpan `PRD.md`, `TDD.md`, `SETUP.md`, dan `UI-UX-Brief.md` di folder `docs/`. Jika ada perbedaan kebutuhan atau tanggal, konfirmasi ke Farros. WBS terbaru adalah acuan jadwal.

## 1. Prasyarat dan pembagian tugas

| PIC | Persiapan |
|---|---|
| Farros | Repo GitHub, Supabase dev dan kompetisi, skema, NestJS, kontrak API, secret backend |
| Iqbal | Node dan pnpm, Next.js, akses Figma, env web, integrasi API |
| Satria | Figma, moodboard, logo dan token, pustaka komponen, serah terima layar, VPS Ubuntu di DEPA (API, Web, Caddy), domain, Cloudflare, GitHub Actions dan GHCR, deployment, QA desain, demo |

Alat yang dipasang di semua laptop: Git, VS Code, Node.js LTS dengan versi yang sama (pilih yang kompatibel dengan Next.js, NestJS, dan Prisma saat PoC), dan pnpm.

Catatan WSL dan Docker:

- Docker Desktop dan WSL bersifat opsional untuk uji Linux. Pengembangan harian memakai Windows native.
- Jangan menyimpan proyek di `/mnt/c` jika menjalankan tool Linux.
- Jangan berbagi `node_modules` antara Windows dan Linux.
- Jika memakai WSL, simpan repo di `~/projects/pulih` dan gunakan VS Code Remote WSL.

## 2. Bootstrap repository (Farros dan Iqbal)

Jalankan sekali pada repo kosong. Pakai versi framework yang sudah dicek kompatibilitasnya dan pin versi hasil PoC di lockfile. Perintah scaffold di bawah adalah contoh. Pilih opsi TypeScript, App Router, dan Tailwind, dan jangan membuat nested repo.

Keputusan tooling: semua paket memakai ESM (`"type": "module"`) dan test runner Vitest, tanpa Jest. Scaffold NestJS 12 sudah ESM dengan Vitest 4 dan Vite 8. Hasil PoC WBS 1.5 (28 Nov 2026): Vite 8 sudah mengeluarkan metadata decorator, sehingga injeksi dependensi NestJS berjalan di Vitest tanpa plugin SWC. Buktinya `apps/api/src/health/health.controller.spec.ts`, yang menyuntikkan `HealthService` lewat constructor. Jika tes itu gagal setelah upgrade Vite atau Vitest, pertimbangkan `unplugin-swc` dengan `decoratorMetadata`.

Status bootstrap per 28 Nov 2026: langkah di bagian ini sudah dijalankan di repo. Versi yang terpasang: Node 26.12.0 (`.node-version`), pnpm 12.23.0, NestJS 12, Next.js 16.4.6, TypeScript 6 (api, contracts) dan 5.9 (web, mengikuti scaffold Next). Perintah di bawah tetap dicatat sebagai referensi.

Prisma yang terpasang: 7.10.1 dengan generator `prisma-client` (ESM) ke `apps/api/src/generated/prisma` (tidak di-commit, dibuat otomatis oleh `postinstall`). `prisma.config.ts` memakai `DIRECT_URL` untuk CLI migrasi, sedangkan API saat berjalan memakai `DATABASE_URL` pooled lewat `@prisma/adapter-pg`. Swagger (`@nestjs/swagger`) tersaji di `/docs` dan `/docs-json` hanya jika `NODE_ENV` bukan `production`. Build script paket diatur lewat `allowBuilds` di `pnpm-workspace.yaml`. Telemetri `@scarf/scarf` sengaja ditolak.

```powershell
# Windows PowerShell
node --version
npm install -g pnpm
pnpm --version
mkdir pulih
cd pulih
git init
pnpm init
mkdir apps
mkdir packages
```

Buat `pnpm-workspace.yaml`:

```yaml
packages:
 - 'apps/*'
 - 'packages/*'
```

Scaffold dari root, lalu ubah nama package menjadi `@pulih/web` dan `@pulih/api`.

```powershell
pnpm create next-app apps/web --ts --tailwind --eslint --app --src-dir --use-pnpm
pnpm dlx @nestjs/cli new apps/api --package-manager pnpm --skip-git
```

Pengaturan root:

- Jadikan `package.json` root private.
- Sesuaikan `packageManager` dengan hasil `pnpm --version`, lalu `engines.node` dan `.node-version` dengan runtime yang dipin.
- Pastikan kedua package punya script `dev`. API memakai `nest start --watch` dan web memakai `next dev`.
- Hapus lockfile nested bila scaffold membuatnya, setelah memastikan dependensi sudah ada di `package.json`. Commit hanya lockfile root.

```json
{
 "name": "pulih",
 "private": true,
 "scripts": {
 "dev": "pnpm -r --parallel --filter @pulih/web --filter @pulih/api run dev",
 "dev:web": "pnpm --filter @pulih/web dev",
 "dev:api": "pnpm --filter @pulih/api dev",
 "lint": "pnpm -r --if-present lint",
 "typecheck": "pnpm -r --if-present typecheck",
 "test": "pnpm -r --if-present test",
 "build": "pnpm -r --if-present build"
 }
}
```

Tambahkan package `contracts` (private) berisi tipe dan klien hasil generate OpenAPI. Frontend tidak boleh mengimpor service backend.

Dependensi di bawah adalah kandidat baseline, bukan instalasi yang sudah diuji. Pakai versi pinned setelah PoC.

```powershell
pnpm --filter @pulih/api add @nestjs/config @nestjs/swagger class-validator class-transformer @nestjs/websockets @nestjs/platform-socket.io socket.io @supabase/supabase-js jose @prisma/client
pnpm --filter @pulih/api add -D prisma
pnpm --filter @pulih/web add @supabase/supabase-js @supabase/ssr @tanstack/react-query socket.io-client zod react-hook-form recharts
pnpm install
```

Catatan Prisma:

- Versi mayor Prisma menentukan konfigurasi datasource, generator, dan adapter. Ikuti dokumentasi versi yang dipin dan jangan mencampur tutorial dari versi berbeda.
- Siapkan `prisma.config.ts` atau schema sesuai versi. Gunakan pool koneksi untuk runtime dan URL direct atau session untuk migrasi, sesuai panduan Supabase.
- Jalankan `pnpm --filter @pulih/api exec prisma generate`. Migrasi hanya di proyek dev. Jangan `migrate reset` di produksi.
- `pnpm --filter @pulih/api db:seed` menambahkan lima role akun tanpa membuat akun pengguna. Jalankan hanya setelah memastikan `DIRECT_URL` menunjuk environment yang dimaksud. Seed aman diulang.
- WBS 1.7 memakai schema `pulih_private`. Sediakan role login `pulih_runtime` dengan kredensial sendiri sebelum migrasi. `DATABASE_URL` menggunakan role tersebut; `DIRECT_URL` menggunakan kredensial migrasi terpisah. Runtime tidak boleh menghapus profil secara langsung, hanya boleh membaca dan menambah `audit_logs`, serta mencabut consent melalui kolom `revoked_at` tanpa menghapus atau menulis ulang riwayat.
- Tes integrasi database bersifat opt-in: dari `apps/api`, set `WBS17_DATABASE_TEST=1` lalu jalankan `pnpm exec vitest run test/database.integration.spec.ts`. Pastikan kedua URL menunjuk dev. Tes memakai transaksi rollback untuk data sintetis; tes tidak menjalankan seed. Seed role dijalankan terpisah dan persisten.
- Tes keamanan dan konkurensi database WBS 6.1 juga bersifat opt-in dan hanya boleh dijalankan pada Supabase `dev` (jangan dimasukkan ke `.env.example` atau dijalankan ke database kompetisi): set `WBS61_SECURITY_DB_TEST=1` untuk `test/security-database.integration.spec.ts` (audit hak akses `anon`/`authenticated`/`pulih_runtime` di seluruh tabel `pulih_private`) dan `WBS61_CONCURRENCY_TEST=1` untuk `test/p0.concurrency.integration.spec.ts` (uji balapan Nyala, pembayaran utang, dan impor Karya dengan pembersihan fixture sintetis di `finally`).
- Tuning runtime opsional hasil WBS 6.5 (semua punya nilai default aman bila tidak disetel): `DATABASE_POOL_MAX` (integer `1..50`, default `20`), `DATABASE_POOL_IDLE_TIMEOUT_MS` (default `30000`), `DATABASE_POOL_CONNECTION_TIMEOUT_MS` (default `10000`), dan `EMAIL_VERIFIER_CACHE_TTL_MS` (integer `0..300000`, default `60000`, nilai `0` mematikan cache memori verifikasi email). Nilai tidak valid gagal tertutup (`503`).
- `db:migrate` menjalankan `prisma migrate deploy` untuk menerapkan migrasi yang sudah dibuat dan ditinjau. Migrasi baru perlu disusun dan ditinjau dahulu. `migrate dev` membutuhkan shadow database dengan `auth.users` dari Supabase; jangan gunakan shadow database kosong untuk migrasi ini.
- Swagger hanya untuk dev atau staging terbatas.

## 3. Environment variable

Simpan file lokal di `apps/web/.env.local` dan `apps/api/.env`. Keduanya masuk gitignore.

Contoh `apps/web/.env.example`:

```dotenv
NEXT_PUBLIC_API_URL=http://localhost:3001/api/v1
NEXT_PUBLIC_SOCKET_URL=http://localhost:3001
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=
```

Contoh `apps/api/.env.example`:

```dotenv
NODE_ENV=development
PORT=3001
CORS_ORIGINS=http://localhost:3000
SUPABASE_URL=
SUPABASE_PUBLISHABLE_KEY=
SUPABASE_JWKS_URL=
JWT_ISSUER=
JWT_AUDIENCE=
SUPABASE_SERVICE_ROLE_KEY=
DATABASE_URL=
DIRECT_URL=
APP_ENCRYPTION_KEY=
KEY_VERSION=1
REPORT_HMAC_KEY=
DEMO_MODE=true
```

Aturan pengisian:

- Isi nilai dari dashboard proyek yang benar. Jangan menebak issuer atau audience, dan jangan menyalin service role key ke web.
- Isi `SUPABASE_PUBLISHABLE_KEY` dengan publishable key proyek yang sama, bukan service role key. API memakai kunci ini untuk pemeriksaan pengguna ke Supabase Auth.
- Isi `CONSENT_CURRENT_VERSIONS` dengan objek JSON yang memetakan tujuan ke versi dokumen yang disetujui. Untuk `terms` dan `privacy` pada onboarding, masing-masing nilai berupa objek `{"version":"<versi-yang-disetujui>","documentUrl":"<URL-HTTPS-dokumen-versi-itu>"}`. Tujuan opsional tetap mendukung nilai string versi. Jika versi belum dikonfigurasi, pemberian consent untuk tujuan itu menghasilkan 503. Katalog onboarding juga mengembalikan 503 bila salah satu dokumen wajib belum lengkap. Pencabutan tetap tersedia. Gunakan dokumen resmi yang bisa dibaca sebelum login dan jangan isi placeholder sebagai nilai aktif.
- Setelah mengubah DTO atau endpoint, jalankan `pnpm --filter @pulih/api contracts:generate` untuk menghasilkan tipe OpenAPI bersama. Periksa kesesuaiannya dengan `pnpm --filter @pulih/api contracts:check`.
- Buat key acak 32 byte dengan crypto tooling, simpan di secret manager, dan pakai encoding yang disepakati backend.
- Pisahkan development dan kompetisi.
- `.gitignore` berisi `.env`, `.env.*` kecuali file example, `node_modules`, `.next`, `dist`, `coverage`, dump lokal, dan bukti privat.
- Jangan menyimpan token, password, atau bukti transfer di dokumen maupun WBS.

## 4. Pengembangan harian

```powershell
git clone <repo-url>
cd pulih
pnpm install --frozen-lockfile
# Salin env example secara lokal, isi dari PIC
pnpm dev
```

Alamat lokal:

- Web: `http://localhost:3000`
- Health backend: `http://localhost:3001/api/v1/health`
- Swagger (dev, setelah diimplementasi): `http://localhost:3001/docs`

Jalankan `pnpm dev:web` atau `pnpm dev:api` jika hanya butuh salah satu. Pastikan hot reload bekerja di frontend dan backend.

Iqbal boleh memakai fixture DTO tiruan (berlabel demo) sambil menunggu endpoint. Logika bisnis utama tidak ditulis di frontend. Satria bisa memakai lingkungan staging VPS DEPA atau preview lokal untuk audit desain.

Alur Git:

Setiap anggota punya branch kerja sendiri: `dev-eln` (Farros), `dev-iqbal` (Iqbal), `dev-satria` (Satria). Alurnya branch kerja, lalu PR ke `develop`, lalu PR `develop` ke `main` saat rilis.

1. `git switch dev-<nama>` lalu `git pull`.
2. `git merge origin/develop` untuk mengambil pekerjaan anggota lain.
3. Commit kecil dan atomik, satu perubahan logis per commit. Author memakai nama atau username GitHub sendiri, tanpa trailer co-author.
4. `git push`, lalu buka PR dari `dev-<nama>` ke `develop` dengan ID WBS di judul.
5. Jangan merge tanpa reviewer dan CI hijau. Merge memakai "Create a merge commit".
6. Perbarui status WBS, tautan PR, dan hasil tes.

`main` dan `develop` dilindungi. `main` hanya menerima PR dari `develop` setelah persetujuan rilis Farros. Jangan deploy produksi pada setiap push branch kerja.

### 4.1 Serah terima desain bertahap

1. Farros memberi kebutuhan, ID FR dan WBS, kontrak API, dan fixture sintetis. Iqbal boleh menyiapkan shell dan data tiruan bertipe sebelum API selesai.
2. Satria menyusun Figma dan menyerahkannya per paket:
   - Shell dan token: 1 sampai 2 Des
   - Publik dan auth: 2 Des
   - Skrining dan Jeda: 3 Des
   - Nyala dan dashboard: 4 Des
   - Sosial dan admin: 4 sampai 5 Des
   - Karya dan keuangan: 5 sampai 6 Des
   - P1: 10 sampai 12 Des, hanya jika gerbang dan kapasitas memungkinkan
3. Iqbal mereview kelayakan dan Farros mereview data, role, privasi, dan state machine. Implementasikan frame yang sudah disetujui. Perubahan setelah serah terima dicatat dan direview ulang.
4. Serah terima wajib memuat tautan frame, alur prototype, route dan role, responsif 360 dan 1440 px, state yang relevan, pemetaan komponen, fixture data, copy, dan aset. Satria mengaudit staging di 360, 768, dan 1440 px.
5. Pakai token semantik Tailwind dan shadcn dari TDD bagian 16 dan Figma yang disetujui, tanpa hex per halaman. Palet dan font belum ditetapkan, jadi ditentukan Satria setelah riset lalu disetujui tim. Catat token di `docs/design/tokens.md` dan sumber serta lisensi aset di `docs/design/ASSETS.md`. Logo di `apps/web/public/brand/`, ilustrasi di `apps/web/public/illustrations/`, ikon dari Lucide.
6. Perbarui tab Checklist di WBS dengan tautan Figma, PR, dan tes yang nyata. Tugas induk baru selesai setelah deliverable wajib dan review selesai. Jam deliverable tidak dijumlahkan ulang.

## 5. Definition of Done dan CI

API:
- Validasi DTO, auth dan policy kepemilikan, transaksi atau constraint untuk mutasi kritis, tes sukses dan gagal, OpenAPI diperbarui.

Web:
- Figma dan token yang disetujui, keadaan memuat, galat, kosong, berhasil, disabled, dan keadaan khusus domain.
- Mobile 360px dan desktop, keyboard, fokus, kontras.
- Cache no-store untuk data privat, tidak ada secret yang terbuka, tes integrasi dan QA desain.

CI di Linux:

Status (D-012): `.github/workflows/ci.yml` sudah menjalankan langkah 1 sampai 4 dan build pada PR dan push ke `develop` dan `main`, tanpa tes integrasi database. Langkah 5 dan 6 (DB tes dan Playwright) belum ada. Workflow deploy menyusul di WBS 1.12.

1. Checkout, setup Node LTS dan pnpm yang dipin.
2. `pnpm install --frozen-lockfile`.
3. Generate Prisma client.
4. Lint, typecheck, tes unit, tes integrasi, build.
5. DB tes sementara atau proyek CI khusus, bukan proyek kompetisi.
6. Smoke test Playwright untuk alur utama.
7. Jangan mencetak env.

Review PR: Farros untuk auth, pembayaran, skema, dan chat. Iqbal untuk UI. Satria untuk desain dan deployment. Catat hasil aktual dan blocker.

## 6. Deployment (PIC Satria, reviewer Farros)

### 6.1 VPS DEPA

- Pilih Ubuntu LTS yang didukung (26.04 LTS atau 24.04 LTS), bukan pfSense.
- Spesifikasi aktual (diperbarui D-027): 2 shared vCPU, RAM 4 GB, disk 30 GB, menjalankan container `@pulih/web` (Next.js standalone), `@pulih/api` (NestJS + Socket.IO), dan Caddy. Cek biaya aktual, IP, dan kapasitas disk berkala.
- Buat user deploy dengan SSH key. Nonaktifkan login password dan root SSH setelah akses alternatif teruji.
- Firewall hanya membuka SSH terbatas, 80, dan 443. Jangan membuka 3000, 3001, dan 5432.
- Pasang Docker Engine dan plugin Compose dari dokumentasi resmi sesuai OS.
- Pastikan disk dan RAM cukup serta rotasi log aktif.
- Build image web dan API dilakukan di CI (GitHub Actions Linux ke GHCR), bukan di VPS.

### 6.2 Docker dan Caddy

Buat Dockerfile multi-stage sesuai struktur monorepo untuk `@pulih/api` (`apps/api/Dockerfile`) dan `@pulih/web` (`apps/web/Dockerfile`, output Next.js standalone sesuai D-027):

- Install dari lockfile root, build contracts dan aplikasi target, generate Prisma client untuk target Linux (API).
- Salin dependensi runtime produksi dan hasil build (`dist` untuk API, `.next/standalone` dan `.next/static` untuk web), jalankan sebagai user non-root.
- Uji entrypoint, healthcheck, dan rute publik sebelum rilis. Hindari contoh Dockerfile generik yang tidak cocok dengan versi Prisma, Next.js, dan pnpm.
- Image GHCR (`ghcr.io/elnathz/pulih-api` dan `ghcr.io/elnathz/pulih-web`) diberi tag SHA commit atau digest immutable, bukan hanya `latest`.

Acuan konfigurasi lengkap ada di `compose.prod.yml` dan `infra/caddy/Caddyfile` di root repo (rangkuman layanan):

```yaml
services:
  api:
    image: ${API_IMAGE}
    env_file: ./api.env
    restart: unless-stopped
    expose: ['3001']
  web:
    image: ${WEB_IMAGE}
    restart: unless-stopped
    expose: ['3000']
  caddy:
    image: caddy:2
    restart: unless-stopped
    ports: ['80:80', '443:443']
    environment:
      API_DOMAIN: ${API_DOMAIN}
      WEB_DOMAIN: ${WEB_DOMAIN}
    volumes:
      - ./infra/caddy/Caddyfile:/etc/caddy/Caddyfile:ro
      - caddy_data:/data
      - caddy_config:/config
volumes:
  caddy_data:
  caddy_config:
```

`infra/caddy/Caddyfile` (ringkas):

```caddyfile
{$WEB_DOMAIN} {
  reverse_proxy web:3000
}

{$API_DOMAIN} {
  reverse_proxy api:3001
}
```

Catatan:

- Caddy mendukung reverse proxy WebSocket secara otomatis.
- Atur domain dan DNS yang nyata lebih dulu dan izinkan port ACME.
- `api.env` dimiliki user deploy dengan mode 600. Tidak ada secret di build args maupun image web/API.
- `API_IMAGE`, `WEB_IMAGE`, `API_DOMAIN`, dan `WEB_DOMAIN` ada di `.env` compose (`/opt/pulih/.env`) yang juga bermode 600.
- Aktifkan redaksi log secara eksplisit di API. Pasang pembaruan sistem dan batasi akses SSH.

### 6.3 Web (Next.js Standalone di VPS DEPA) dan DNS (D-027)

- Sesuai `D-027`, hosting `@pulih/web` dipindahkan dari Vercel Hobby ke container Next.js standalone (`output: "standalone"`) di VPS DEPA yang dibangun lewat `.github/workflows/release-web.yml` dan disimpan di GHCR (`ghcr.io/elnathz/pulih-web`).
- Karena Next.js menanam variabel `NEXT_PUBLIC_*` pada saat build, pisahkan konfigurasi lewat **GitHub Actions Environments**: environment `staging` untuk branch `develop` dan environment `production` untuk branch `main`.
- Isi keempat variabel publik (`NEXT_PUBLIC_API_URL`, `NEXT_PUBLIC_SOCKET_URL`, `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`) di masing-masing environment. Jangan menyimpannya di level Repository agar `production` tidak mewarisi target `staging`. Job publish wajib gagal sebelum build jika ada variabel yang kosong atau URL targetnya tidak valid; placeholder hanya dipakai pada job smoke PR.
- Pasang domain khusus setelah persetujuan tim (`<domain>` untuk web dan `api.<domain>` untuk API).
- Di Cloudflare DNS, arahkan record A untuk `@` (`<domain>`) dan `api` (`api.<domain>`) ke IPv4 publik VPS DEPA.
- Mulai dengan DNS-only (awan abu-abu) untuk web dan backend agar verifikasi TLS ACME Caddy berjalan. Aktifkan proxy Cloudflare hanya setelah HTTPS, WSS, dan alur login tervalidasi. Jika proxy aktif, pakai mode `Full (strict)` dan jangan cache API, auth, atau halaman personal.
- CORS memakai origin frontend yang persis (`https://<domain>`). URL redirect Supabase Auth didaftarkan eksplisit per rute. HTTPS dan WSS wajib.

### 6.4 Checklist rilis CI/CD

Sebelum merilis hasil video Karya, tambahkan `video/mp4` ke daftar MIME yang diizinkan pada bucket Karya yang ditetapkan oleh `STORAGE_PRIVATE_BUCKET` di Supabase staging. Pastikan bucket privat dengan batas 10 MiB. Uji unggah dan unduh video sintetis lewat alur Karya di staging sebelum menerapkan konfigurasi yang sama di produksi.

1. CI PR hijau (termasuk smoke image Linux untuk API dan web). Farros menyetujui skema dan keamanan, Iqbal frontend, Satria operasional.
2. Build image API (`release-api.yml`) dan image web (`release-web.yml`, terikat ke environment `staging` untuk `develop` atau `production` untuk `main`) di GitHub Actions Linux lalu push ke GHCR dengan SHA dan digest yang immutable. Beri `packages: write` hanya pada workflow build. Token deploy di VPS hanya `read:packages` untuk pull.
3. Backup sebelum migrasi. Jalankan Prisma `migrate deploy` dengan kredensial migrasi khusus lewat skrip atau container yang disetujui. Jangan memakai `db push` atau reset di produksi. Pastikan migrasi kompatibel dengan API lama.
4. Perbarui `API_IMAGE` dan `WEB_IMAGE` di `/opt/pulih/.env`, pull image, lalu `docker compose -f compose.prod.yml --env-file .env up -d`. Jangan menampilkan secret. Jalankan `curl -f https://<domain>/`, `curl -f https://<domain>/jeda`, dan `curl -f https://api.<domain>/api/v1/health`, lalu verifikasi WSS dengan klien nyata.
5. Smoke test login, check-in, Karya, penolakan role, dan chat (jika aktif) di jendela incognito dengan data sintetis. Catat commit, digest `API_IMAGE` dan `WEB_IMAGE`, waktu, pemilik, dan hasil.
6. Rollback: kembalikan `WEB_IMAGE` dan/atau `API_IMAGE` di `/opt/pulih/.env` ke digest terverifikasi sebelumnya, pull jika perlu, jalankan `docker compose -f compose.prod.yml --env-file .env up -d`, lalu smoke test (D-027). Rollback database hanya jika jelas aman, selain itu perbaiki ke depan. Latih restore secara terpisah.

### 6.5 Milestone dan bukti rilis

| Gate | Target (2026) | Bukti minimum |
|---|---|---|
| M1 Fondasi | 4 Des | Health API dan web, auth, fondasi Figma, staging dan CI |
| M2 Pemulihan dan sosial | 9 Des | Jeda guest, check-in dan dashboard, edukasi, tes moderasi |
| M3 Karya dan keuangan | 13 Des | Sandbox dua role, klaim, review, konfirmasi pembayaran, tes keuangan |
| M4 Hardening | 15 Des | Tes keamanan, konkurensi, dan E2E, QA desain dan UAT, tes beban aktual, restore dan rollback. P1 yang belum siap dimatikan |
| M5 Rilis | 18 Des | Persetujuan migrasi dan keamanan 16 Des, deploy dan demo 17 Des, URL, repo, video, dan tanda terima sebelum 18 Des 23.59 WIB |

Catatan jadwal:

- WBS terbaru berisi 67 tugas utama dan 104 deliverable detail. Seluruh 21 hari kalender dihitung, termasuk akhir pekan.
- Angka progres bukan persetujuan otomatis.
- Satria menjalankan deploy, Farros mengesahkan keamanan dan migrasi, Iqbal memverifikasi UI dan smoke test.
- Mitra, profesional, dan pendanaan fiktif tidak boleh ditampilkan sebagai layanan nyata. Pakai sandbox sintetis berlabel, rujukan, atau feature flag sesuai gerbang PRD dan TDD.
- Jika P0 belum stabil, tunda P1. Jangan mengurangi pengujian kritis.

## 7. Checklist operasional

Harian sebelum submission dan final: uptime, kredit atau saldo, masa berlaku domain, status pause Supabase gratis, RAM dan disk, 5xx, dan antrean moderasi.

Aturan operasional:

- Pakai monitor health eksternal, bukan container tambahan yang berat di VPS.
- Backup DB terenkripsi dan storage sesuai kebutuhan. Uji restore ke proyek terisolasi. RPO 24 jam dan RTO 2 jam hanya sebagai target pilot.
- Siapkan dua maintainer berwenang dan MFA bila tersedia.
- Jangan mengunggah data sensitif nyata sebelum gerbang peluncuran nyata ditinjau.

### Pemecahan masalah

| Gejala | Yang dicek |
|---|---|
| Hot reload lambat | Source di filesystem Windows native, bukan WSL `/mnt/c`, tanpa bind mount harian |
| API 401 | Issuer, audience, dan JWKS JWT, masa berlaku sesi, pemisahan proyek auth |
| CORS | Origin frontend persis, preflight OPTIONS, mode credentials |
| Koneksi Prisma | Pooler atau direct URL, IPv4 atau IPv6, SSL, batas koneksi |
| WSS terputus | HTTPS Caddy, path Socket.IO, guard origin dan room, token kedaluwarsa |
| VPS kehabisan memori | Build di luar server, metrik memori, proses kecil, upgrade bila terukur |
| Supabase pause | Verifikasi proyek sebelum menyimpulkan, pulihkan layanan sesuai penyedia |
| Build image web GHCR gagal | Variabel `NEXT_PUBLIC_*` di environment `staging`/`production`, root workspace, lockfile, package bersama, `apps/web/Dockerfile` |

## 8. Dokumentasi resmi

- Next.js: https://nextjs.org/docs/app
- Next.js standalone output: https://nextjs.org/docs/app/api-reference/config/next-config-js/output
- Next.js environment variables: https://nextjs.org/docs/app/guides/environment-variables
- NestJS: https://docs.nestjs.com/
- pnpm Workspaces: https://pnpm.io/workspaces
- Supabase dengan Prisma: https://supabase.com/docs/guides/database/prisma
- Docker di Ubuntu: https://docs.docker.com/engine/install/ubuntu/
- Caddy: https://caddyserver.com/docs/
- GitHub Actions: https://docs.github.com/actions
