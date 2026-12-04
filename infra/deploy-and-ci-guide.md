# Panduan Docker, GHCR, dan Deploy VPS DEPA untuk API serta Web (WBS 1.11 dan WBS 1.12)

Dokumen ini menjadi runbook operasional untuk WBS 1.11 (Dockerfile API dan Web, Compose produksi, Caddy, healthcheck) dan WBS 1.12 (pipeline GHCR Linux untuk `@pulih/api` dan `@pulih/web`, serta review CI). Sesuai `D-027`, hosting `@pulih/web` dipindahkan dari Vercel Hobby ke VPS DEPA (RAM 4 GB) bersama `@pulih/api` di belakang Caddy.

Acuan: `docs/TDD.md` bagian 10 dan 14, `docs/SETUP.md` bagian 5 dan 6, `AGENTS.md` bagian 1.2, 6, 10, dan 17, `docs/decisions.md` (D-006, D-012, D-027), serta `infra/vps-and-dns-plan.md`.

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
4. Buat `/opt/pulih/.env` dari `infra/compose.env.example` dan isi `API_IMAGE`, `WEB_IMAGE` dengan digest immutable dari Job Summary (`release-api.yml` dan `release-web.yml`) serta `API_DOMAIN` (`api.<domain>`) dan `WEB_DOMAIN` (`<domain>`). Atur izin ketat:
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
   - `curl -fsSI https://<domain>/` dan `curl -fsSI https://<domain>/jeda` harus menjawab `200`.
   - `curl -fsS https://api.<domain>/api/v1/health` harus menjawab `{"data":{"status":"ok"}}`.
   - `curl -i https://api.<domain>/docs` harus menjawab `404`.
   - Verifikasi sertifikat TLS aktif (Caddy ACME) pada `<domain>` dan `api.<domain>`, serta koneksi WebSocket (`wss://api.<domain>/socket.io/`) lulus uji sebelum mengaktifkan proxy Cloudflare tahap 2.
4. Catat digest rilis yang aktif (`API_IMAGE` dan `WEB_IMAGE`) di log operasional tim.
5. Secara berkala (agar disk 30 GB tetap lega), bersihkan image lama yang tidak dipakai (sisakan minimal satu digest versi sebelumnya untuk rollback):
   ```bash
   docker image ls ghcr.io/elnathz/pulih-api ghcr.io/elnathz/pulih-web
   ```

### 3.3 Rollback cepat

Jika rilis baru API atau Web gagal healthcheck atau memunculkan 5xx:
1. Ganti nilai `API_IMAGE` dan/atau `WEB_IMAGE` di `/opt/pulih/.env` kembali ke digest `sha256:...` versi stabil sebelumnya.
2. Jalankan:
   ```bash
   cd /opt/pulih
   docker compose -f compose.prod.yml --env-file .env pull
   docker compose -f compose.prod.yml --env-file .env up -d
   docker compose -f compose.prod.yml --env-file .env ps
   ```
3. Jika migrasi database sudah telanjur naik, koordinasikan dengan Farros: hanya rollback skema bila aman, selain itu perbaiki ke depan (TDD bagian 10).

## 4. Pipeline build & GHCR untuk `@pulih/web` (`release-web.yml`, D-027)

Menggantikan Vercel Hobby (yang memblokir commit kontributor lain pada repository privat dengan `TEAM_ACCESS_REQUIRED`), `@pulih/web` kini dibungkus sebagai container Next.js *standalone* (`apps/web/Dockerfile`) dan dipublikasikan ke GHCR (`ghcr.io/elnathz/pulih-web`) lewat `.github/workflows/release-web.yml`:

1. Pada setiap PR ke `develop` atau `main`, job `build-and-smoke` memvalidasi `compose.prod.yml` dan `infra/caddy/Caddyfile`, membangun image `linux/amd64` dengan *placeholder* publik aman, lalu menjalankan container *smoke test* (memastikan `HEALTHCHECK` berstatus `healthy`, berjalan non-root UID bukan `0`, dan rute publik `/` serta `/jeda` menjawab HTTP `200`).
2. Saat PR di-merge ke `develop` atau `main` (atau lewat `workflow_dispatch` pada kedua branch itu), job `publish-ghcr` terikat ke GitHub Actions Environment sesuai branch (`develop` -> environment `staging`, `main` -> environment `production`), mendorong image immutable `ghcr.io/elnathz/pulih-web` dengan tag `sha-<shortsha>` serta tag branch, dan mencetak nama environment, target API URL, serta digest `sha256:...` di Job Summary.
3. Karena Next.js menanam variabel `NEXT_PUBLIC_*` pada saat build, keempat variabel publik wajib disimpan di **GitHub Actions Environment Variables** (`Settings -> Environments -> staging` untuk `develop` dan `production` untuk `main`, HANYA variabel publik dan BUKAN secret). Jangan menyimpan keempat variabel tersebut di level Repository agar `production` tidak bisa mewarisi konfigurasi `staging`:
   - `NEXT_PUBLIC_API_URL` -> `https://api.<domain>/api/v1` (wajib HTTPS publik dan berakhir `/api/v1`)
   - `NEXT_PUBLIC_SOCKET_URL` -> `https://api.<domain>` (wajib origin HTTPS publik tanpa path atau trailing slash)
   - `NEXT_PUBLIC_SUPABASE_URL` -> `https://<project-ref>.supabase.co` (wajib origin HTTPS publik tanpa `/rest/v1` atau trailing slash)
   - `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` -> publishable key Supabase target (`sb_publishable_...`, bukan `sb_secret_...` dan bukan placeholder)
4. Job `publish-ghcr` memvalidasi keempat variabel tersebut sebelum build Docker. Jika ada variabel yang kosong, mengandung spasi, mengarah ke `localhost` / domain placeholder, atau berformat tidak sah, job langsung gagal (*fail-fast*) sehingga image rusak tidak pernah terbit ke GHCR.
5. Dilarang keras memasukkan `SUPABASE_SERVICE_ROLE_KEY`, `DATABASE_URL`, `DIRECT_URL`, `APP_ENCRYPTION_KEY`, atau `REPORT_HMAC_KEY` ke build args atau variabel `NEXT_PUBLIC_*`.
6. Setelah image web berjalan di VPS DEPA pada `https://<domain>`, daftarkan URL callback eksplisit (`https://<domain>/auth/callback`, `https://<domain>/auth/confirm`, `https://<domain>/atur-ulang-password`) di Redirect URLs proyek Supabase Auth dan pastikan `CORS_ORIGINS=https://<domain>` di `/opt/pulih/api.env`.
7. Workflow lama `.github/workflows/deploy-web.yml` telah dinonaktifkan dari pemicu PR/push (`workflow_dispatch` saja, berstatus deprecated) agar tidak memunculkan kegagalan `TEAM_ACCESS_REQUIRED`.

## 4.1 Lingkungan Staging Terpisah (`develop`) & Auto-Deploy (WBS 1.12)

Untuk memisahkan pratinjau `develop` dari rilis produksi `main` di VPS DEPA yang sama (RAM 3,8 GiB, 2 vCPU):
- **Domain dan isolasi**: `dev.<domain>` (web) dan `api-dev.<domain>` (API) berjalan di direktori terpisah `/opt/pulih/staging` memakai `compose.staging.yml` dan `/opt/pulih/staging/api.env` (Supabase development + `CORS_ORIGINS=https://dev.<domain>`, mode `600`).
- **Reverse proxy bersama & noindex**: container Caddy di `/opt/pulih` berbagi jaringan eksternal `pulih_edge` ke `pulih-web-staging:3000` dan `pulih-api-staging:3001`, memuat `infra/caddy/sites/staging.caddy` (disalin dari `infra/caddy/staging.caddy.example`) yang menyertakan `X-Robots-Tag "noindex, nofollow"`. Container produksi `web` dan `api` tetap berada khusus di `pulih_internal` sehingga container staging tidak dapat menjangkau jaringan produksi.
- **Alokasi memori**: produksi `api` 1024m + `web` 768m, staging `api` 768m + `web` 512m, `caddy` 256m (total plafon 3,3 GiB). Menjelang demo/final, stack staging dapat dihentikan sementara (`docker compose -f compose.staging.yml stop`) tanpa memengaruhi produksi.
- **Auto-deploy terkunci (`develop` saja)**: `.github/workflows/deploy-staging.yml` dipanggil otomatis oleh `release-web.yml` dan `release-api.yml` hanya saat `github.ref == 'refs/heads/develop'`. Branch `main` tidak pernah auto-deploy dan tetap menunggu persetujuan rilis Farros.
- **Keamanan SSH forced-command**: SSH key khusus staging (disimpan di GitHub Actions Environment `staging` secrets: `STAGING_VPS_HOST`, `STAGING_VPS_USER`, `STAGING_SSH_KEY`, `STAGING_SSH_KNOWN_HOSTS`, plus variabel `STAGING_WEB_URL`) didaftarkan di `/home/deploy/.ssh/authorized_keys` dengan `restrict,command="/opt/pulih/staging/deploy-staging.sh"`. Skrip `deploy-staging.sh` hanya menerima digest immutable `@sha256:...` untuk `web` atau `api` (dipisahkan spasi literal tunggal), memakai `flock -w 120` bersama `concurrency.group: deploy-staging-vps` agar antrean deploy API/Web tidak saling bentrok atau menyisakan stale lock, menyimpan `.env.prev`, dan otomatis melakukan rollback jika pull, start, atau Docker `HEALTHCHECK` gagal. Opsional hardening tambahan lewat console root DEPA: `chown root:deploy /opt/pulih/staging/deploy-staging.sh && chmod 750 /opt/pulih/staging/deploy-staging.sh` agar user runtime tidak dapat mengubah skrip deploy.
- **Rollback manual staging**: hentikan `/opt/pulih/staging` (`docker compose -f compose.staging.yml --env-file .env down`), hapus `/opt/pulih/infra/caddy/sites/staging.caddy`, dan reload Caddy; produksi di `/opt/pulih` tetap tidak terganggu.

## 5. Checklist bukti penyelesaian WBS 1.11 dan 1.12

WBS 1.11 baru ditandai Selesai di sheet setelah:
- [ ] Workflow `Release API Image` dan `Release Web Image` job `build-and-smoke` lulus hijau di GitHub Actions Linux (container `healthy`, non-root, API `/docs` 404, Web `/` dan `/jeda` 200).
- [ ] Stack `compose.prod.yml` (API + Web + Caddy) berjalan di VPS DEPA dengan HTTPS dan WSS aktif pada `<domain>` dan `api.<domain>` (bergantung WBS 1.10 dan domain).
- [ ] Review keamanan dan konfigurasi oleh Farros serta validasi rilis web oleh Iqbal lulus.

WBS 1.12 baru ditandai Selesai di sheet setelah:
- [ ] `ci.yml` direview Satria (tercatat di bagian 1 dokumen ini) dan lulus hijau di PR.
- [ ] `release-api.yml` dan `release-web.yml` berhasil mem-push image immutable ke GHCR saat merge ke `develop` tanpa kebocoran secret.
- [ ] Uji smoke halaman publik Web (`/` dan `/jeda`) dan API (`/api/v1/health`) di VPS DEPA lulus bersama Iqbal dan Farros.
