# Panduan Docker, GHCR, Deploy VPS DEPA, dan Vercel (WBS 1.11 dan WBS 1.12)

Dokumen ini menjadi runbook operasional untuk WBS 1.11 (Dockerfile API, Compose produksi, Caddy, healthcheck) dan WBS 1.12 (pipeline GHCR Linux, review CI, dan setup Vercel preview/produksi).

Acuan: `docs/TDD.md` bagian 10 dan 14, `docs/SETUP.md` bagian 5 dan 6, `AGENTS.md` bagian 1.2, 6, 10, dan 17, `docs/decisions.md` (D-006, D-012), serta `infra/vps-and-dns-plan.md`.

## 1. Catatan review CI existing (`.github/workflows/ci.yml`, D-012)

Hasil pemeriksaan Satria terhadap `.github/workflows/ci.yml` yang disiapkan Farros:
- Baik: semua action sudah di-pin ke commit SHA, `permissions` hanya `contents: read`, `persist-credentials: false`, concurrency cancel aktif untuk PR, dan tidak ada secret di workflow pemeriksaan.
- Baik: urutan `pnpm install --frozen-lockfile`, `db:generate`, `lint`, `typecheck`, `test`, `test:e2e`, dan `build` berjalan di runner `ubuntu-latest`.
- Catatan tindak lanjut sprint berikutnya (bukan blocker M1): tes integrasi DB sementara dan smoke Playwright (SETUP bagian 5) belum terpasang di `ci.yml` dan perlu ditambahkan setelah fitur inti dan skema stabil.

## 2. Alur build image Linux dan GHCR (`release-api.yml`)

1. Setiap PR ke `develop` atau `main` yang menyentuh berkas API, contracts, Docker, Compose, atau Caddy akan menjalankan job `build-and-smoke` di runner Linux (`ubuntu-latest`) dengan izin baca saja (`contents: read`):
   - Memvalidasi sintaks `compose.prod.yml` dan `infra/caddy/Caddyfile` memakai container resmi `caddy:2-alpine`.
   - Membangun image `apps/api/Dockerfile` (multi-stage `node:26.12.0-slim`, `pnpm@12.23.0`, Prisma client terkompilasi, tanpa `devDependencies`, tanpa build-arg secret).
   - Menjalankan container smoke test dan memverifikasi empat hal: Docker `HEALTHCHECK` berstatus `healthy`, container berjalan non-root (UID bukan `0`), `GET /api/v1/health` menjawab 200 dengan `"status":"ok"`, serta `/docs` dan `/docs-json` menjawab 404 saat `NODE_ENV=production`.
2. Saat PR di-merge ke `develop` atau `main` (atau lewat `workflow_dispatch` pada kedua branch itu), job `publish-ghcr` mendorong image `linux/amd64` ke `ghcr.io/elnathz/pulih-api` dengan tag immutable `sha-<shortsha>` dan tag branch, lalu mencatat digest `sha256:...` di Job Summary.
3. Jangan pernah menyalin `.env`, `api.env`, atau kunci privat ke Docker context (sudah diblokir di `.dockerignore`).

## 3. Langkah deploy dan rollback di VPS DEPA

Prasyarat: WBS 1.10 selesai (user `deploy` aktif, SSH key teruji, UFW hanya 22/80/443, Docker + Compose terpasang, DNS `api.<domain>` sudah mengarah ke IPv4 VPS dengan mode DNS-only tahap 1).

### 3.1 Persiapan pertama kali di `/opt/pulih`

1. Login sebagai `deploy`:
   ```bash
   ssh -i ~/.ssh/pulih_depa_ed25519 deploy@<VPS_IPV4>
   ```
2. Jika package GHCR bersifat privat, login ke GHCR memakai Personal Access Token (classic) dengan scope `read:packages` saja (jangan memakai scope write; GHCR saat ini mewajibkan PAT classic, bukan fine-grained):
   ```bash
   echo "<GHCR_READ_TOKEN>" | docker login ghcr.io -u <GITHUB_USERNAME> --password-stdin
   ```
3. Salin `compose.prod.yml` dan `infra/caddy/Caddyfile` ke `/opt/pulih/` (jaga struktur `/opt/pulih/infra/caddy/Caddyfile`).
4. Buat `/opt/pulih/.env` dari `infra/compose.env.example` dan isi `API_IMAGE` dengan digest immutable dari Job Summary serta `API_DOMAIN` dengan `api.<domain>`. Atur izin ketat:
   ```bash
   chmod 600 /opt/pulih/.env
   ```
5. Buat `/opt/pulih/api.env` berdasarkan variabel runtime di `apps/api/.env.example` memakai kredensial proyek Supabase kompetisi yang terpisah dari dev (koordinasi dengan Farros). Pisahkan kredensial migrasi: isi hanya `DATABASE_URL` milik role `pulih_runtime` (D-014) dan jangan masukkan `DIRECT_URL` ke `/opt/pulih/api.env` container runtime (`DIRECT_URL` hanya dipakai pada langkah migrasi terkendali terpisah oleh Farros). Atur izin ketat:
   ```bash
   chmod 600 /opt/pulih/api.env
   ```

### 3.2 Menjalankan rilis dan verifikasi

1. Pastikan migrasi database sudah dijalankan secara terkendali oleh Farros sebelum menaikkan image baru (container tidak menjalankan migrasi otomatis saat start).
2. Tarik image dan jalankan stack di `/opt/pulih`:
   ```bash
   cd /opt/pulih
   docker compose -f compose.prod.yml --env-file .env pull
   docker compose -f compose.prod.yml --env-file .env up -d
   docker compose -f compose.prod.yml --env-file .env ps
   ```
3. Verifikasi dari luar server:
   - `curl -fsS https://api.<domain>/api/v1/health` harus menjawab `{"data":{"status":"ok"}}`.
   - `curl -i https://api.<domain>/docs` harus menjawab `404`.
   - Verifikasi sertifikat TLS aktif (Caddy ACME) dan koneksi WebSocket (`wss://api.<domain>/socket.io/`) lulus uji sebelum mengaktifkan proxy Cloudflare tahap 2.
4. Catat digest rilis yang aktif di log operasional tim.
5. Secara berkala (agar disk 30 GB tetap lega), bersihkan image lama yang tidak dipakai (sisakan minimal satu digest versi sebelumnya untuk rollback):
   ```bash
   docker image ls ghcr.io/elnathz/pulih-api
   ```

### 3.3 Rollback cepat

Jika rilis baru gagal healthcheck atau memunculkan 5xx:
1. Ganti nilai `API_IMAGE` di `/opt/pulih/.env` kembali ke digest `sha256:...` versi stabil sebelumnya.
2. Jalankan:
   ```bash
   cd /opt/pulih
   docker compose -f compose.prod.yml --env-file .env pull
   docker compose -f compose.prod.yml --env-file .env up -d
   docker compose -f compose.prod.yml --env-file .env ps
   ```
3. Jika migrasi database sudah telanjur naik, koordinasikan dengan Farros: hanya rollback skema bila aman, selain itu perbaiki ke depan (TDD bagian 10).

## 4. Setup Vercel untuk `@pulih/web` (Preview dan Production)

Karena paket Vercel Hobby hanya mendukung 1 akun personal (dan integrasi Git bawaan pada repository privat akan memblokir auto-deploy dari commit anggota tim lain), deployment web memakai GitHub Actions + Vercel CLI remote build (`.github/workflows/deploy-web.yml`) dengan `.vercelignore` di root. Dengan cara ini, seluruh PR dari Satria, Iqbal, dan Farros otomatis mendapat URL Preview sambil menjaga repository tetap privat dan gratis di Hobby, serta menghindari kendala symlink `node_modules/.pnpm` pada mode `--prebuilt`.

1. Buat proyek Vercel `pulih-web` secara lokal dari `apps/web` tanpa menghubungkan auto-deploy Git bawaan:
   - Jalankan `pnpm dlx vercel login` lalu `pnpm dlx vercel link` di dalam `apps/web`.
   - Pilih `Create a new project` (`pulih-web`), pilih `no` pada pertanyaan `Connect this Git repository to automatically deploy changes on every push?`, dan `no` pada `Customize settings?`.
   - Pastikan folder lokal `apps/web/.vercel/` tetap tidak di-commit (sudah masuk `.gitignore`).
2. Pengaturan proyek `pulih-web` di dashboard Vercel (`Settings -> Build and Deployment`):
   - Framework Preset: `Next.js`
   - Node.js Version: `26.x` (cocok dengan `.node-version` dan `engines.node >=26.12.0 <27`)
   - Root Directory: `apps/web` dengan opsi `Include files outside the root directory in the Build Step` aktif.
   - Install Command (Override aktif):
     ```bash
     cd ../.. && pnpm install --frozen-lockfile --filter @pulih/web...
     ```
     (Memasang dependensi `@pulih/web` dan `@pulih/contracts` saja tanpa menjalankan `postinstall` `prisma generate` milik `apps/api`.)
   - Build Command (Override aktif):
     ```bash
     cd ../.. && pnpm --filter @pulih/contracts build && pnpm --filter @pulih/web build
     ```
   - Git Integration: biarkan tidak terhubung agar semua deploy terkendali lewat `.github/workflows/deploy-web.yml` (Preview pada PR/push `develop`, Production hanya pada push `main`).
3. Simpan 3 secret deployment di GitHub (`Elnathz/pulih` -> `Settings` -> `Secrets and variables` -> `Actions`, dikoordinasikan dengan Farros):
   - `VERCEL_TOKEN`: token dari `Account Settings -> Tokens` di Vercel (masa berlaku minimal sampai akhir Februari 2027, jangan pernah ditaruh di repo atau chat).
   - `VERCEL_ORG_ID`: nilai `orgId` dari `apps/web/.vercel/project.json`.
   - `VERCEL_PROJECT_ID`: nilai `projectId` dari `apps/web/.vercel/project.json`.
4. Environment Variables di dashboard Vercel `pulih-web` (HANYA `NEXT_PUBLIC_*`, dilarang memasukkan secret server, `SUPABASE_SERVICE_ROLE_KEY`, `DATABASE_URL`, `DIRECT_URL`, atau kunci enkripsi):
   - Preview (staging / PR):
     - `NEXT_PUBLIC_API_URL` -> URL API staging atau dev HTTPS (`/api/v1`)
     - `NEXT_PUBLIC_SOCKET_URL` -> origin API staging atau dev HTTPS (tanpa `/api/v1`)
     - `NEXT_PUBLIC_SUPABASE_URL` -> URL proyek `Pulih development` (tanpa garis miring di akhir)
     - `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` -> publishable key proyek `Pulih development`
   - Production (branch `main`):
     - `NEXT_PUBLIC_API_URL` -> `https://api.<domain>/api/v1`
     - `NEXT_PUBLIC_SOCKET_URL` -> `https://api.<domain>`
     - `NEXT_PUBLIC_SUPABASE_URL` -> URL proyek `Pulih production`
     - `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` -> publishable key proyek `Pulih production`
5. Saat Preview Vercel dipakai untuk menguji alur login atau auth, daftarkan URL Preview Vercel tersebut (atau pola wildcard preview yang disetujui tim) di Redirect URLs proyek Supabase Auth dev agar redirect callback tidak ditolak.
6. Setelah URL preview aktif (terlihat di Job Summary `Deploy Web (Vercel)`), verifikasi bersama Iqbal bahwa halaman publik (`/`, `/jeda`, `/login`) terbuka tanpa galat 500 dan tidak ada secret server yang ikut terkirim ke bundle klien.

## 5. Checklist bukti penyelesaian WBS 1.11 dan 1.12

WBS 1.11 baru ditandai Selesai di sheet setelah:
- [ ] Workflow `Release API Image` job `build-and-smoke` lulus hijau di GitHub Actions Linux (container `healthy`, non-root, `/docs` 404).
- [ ] Stack `compose.prod.yml` berjalan di VPS DEPA dengan HTTPS dan WSS aktif pada `api.<domain>` (bergantung WBS 1.10 dan domain).
- [ ] Review keamanan dan konfigurasi oleh Farros lulus.

WBS 1.12 baru ditandai Selesai di sheet setelah:
- [ ] `ci.yml` direview Satria (tercatat di bagian 1 dokumen ini) dan lulus hijau di PR.
- [ ] `release-api.yml` berhasil mem-push image immutable ke GHCR saat merge ke `develop` tanpa kebocoran secret.
- [ ] Proyek Vercel `apps/web` terhubung dan URL Preview berhasil ter-build serta teruji bersama Iqbal.
