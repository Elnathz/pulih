# LEPAS | Development & Deployment Guide

Tim Tiga Mahasiswa Melawan Bandar • v1.1 • 28 November 2026 • Draft implementasi dan handoff

Panduan ini adalah baseline untuk membangun repository baru, bukan klaim bahwa repository, VPS, domain atau Supabase sudah diprovisioning. Cocokkan versi tool yang dipin dengan PoC sebelum commit. Gunakan data sintetis di seluruh environment kompetisi.

## 0. Dokumen acuan dan urutan kerja

- [PRD v1.1 (PDF)](https://drive.google.com/file/d/114kknjisuKRqhoT06Hv8gvA6wGVpthxX/view) / `docs/PRD.md`: requirement dan scope P0/P1.
- [TDD v1.1](https://docs.google.com/document/d/1fi1zebfNknFcQMzimZHmetD63xAc5KRrT8azm2vYlQg/edit) / `docs/TDD.md`: arsitektur, API dan kontrak desain (§16).
- [WBS dan Timeline](https://docs.google.com/spreadsheets/d/12tEa-z1JMd6TiMT3mA4R8c4H7Mfpq4tUYD_MBIBuNLQ/edit): tracker jadwal dan PIC; filter Jobdesk Detail sesuai nama masing-masing.
- [UI/UX Design Brief & Handoff Guidelines](https://docs.google.com/document/d/1bNisAcmC8cuayaREtXhLLxrGEp6eORVOqo7FhyfO1Y8/edit): panduan Satria, screen inventory, Figma, review, QA.
- `AGENTS.md` di root: instruksi bagi coding agent. Simpan `PRD.md`, `TDD.md`, `SETUP.md` dalam `docs/`. Jika ada perbedaan requirement atau tanggal, konfirmasi kepada Farros; WBS terbaru adalah acuan jadwal.

## 1. Prasyarat dan ownership

| PIC | Persiapan |
|---|---|
| Farros | GitHub repo, Supabase dev/competition, schema, NestJS, API contracts, secrets backend |
| Iqbal | Node/pnpm, Next.js, Figma access, web env, API integration |
| Satria | Figma, moodboard, logo/tokens, component library, screen handoff, DEPA Ubuntu VPS, domain, Cloudflare, Vercel, GitHub Actions/GHCR, deployment, design QA dan demo |

Install Git, VS Code, Node.js LTS yang sama (pilih versi yang kompatibel dengan Next.js/NestJS/Prisma saat PoC), dan pnpm. Docker Desktop/WSL opsional untuk uji Linux; development harian native Windows. Jangan menyimpan project WSL pada `/mnt/c` jika menjalankan tool Linux. Jangan berbagi node_modules antar Windows dan Linux. Bila menggunakan WSL, simpan repo di `~/projects/lepas` dan gunakan VS Code Remote WSL.

## 2. Bootstrap repository (Farros + Iqbal)

Jalankan sekali pada repo kosong. Gunakan versi framework yang telah dicek kompatibilitasnya dan pin versi hasil PoC di lockfile. Perintah scaffold di bawah adalah contoh; pilih opsi TypeScript/App Router/Tailwind, tanpa membuat nested repo.

```powershell
# Windows PowerShell
node --version
npm install -g pnpm
pnpm --version
mkdir lepas
cd lepas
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

Scaffold dari root, lalu rapikan nama package menjadi `@lepas/web` dan `@lepas/api`.

```powershell
pnpm create next-app apps/web --ts --tailwind --eslint --app --src-dir --use-pnpm
pnpm dlx @nestjs/cli new apps/api --package-manager pnpm --skip-git
```

Set root `package.json` menjadi private; sesuaikan `packageManager` dengan versi `pnpm --version`, `engines.node` dan `.node-version` dengan runtime yang dipin. Pastikan kedua package memiliki script `dev`; API `nest start --watch`, web `next dev`. Hapus lockfile nested jika scaffold membuatnya, setelah memastikan dependency sudah ada pada package.json. Commit hanya root lockfile.

```json
{
  "name": "lepas",
  "private": true,
  "scripts": {
    "dev": "pnpm -r --parallel --filter @lepas/web --filter @lepas/api run dev",
    "dev:web": "pnpm --filter @lepas/web dev",
    "dev:api": "pnpm --filter @lepas/api dev",
    "lint": "pnpm -r --if-present lint",
    "typecheck": "pnpm -r --if-present typecheck",
    "test": "pnpm -r --if-present test",
    "build": "pnpm -r --if-present build"
  }
}
```

Tambahkan package contracts (private) dengan types dan OpenAPI-generated client; jangan membuat frontend import service backend. Dependensi di bawah adalah kandidat baseline, bukan instalasi yang telah diuji. Gunakan versi pinned setelah PoC.

```powershell
pnpm --filter @lepas/api add @nestjs/config @nestjs/swagger class-validator class-transformer @nestjs/websockets @nestjs/platform-socket.io socket.io @supabase/supabase-js jose @prisma/client
pnpm --filter @lepas/api add -D prisma
pnpm --filter @lepas/web add @supabase/supabase-js @supabase/ssr @tanstack/react-query socket.io-client zod react-hook-form recharts
pnpm install
```

Prisma major version menentukan konfigurasi datasource, generator dan adapter; ikuti dokumentasi versi yang dipin, jangan mencampur tutorial Prisma versi berbeda. Setup `prisma.config.ts`/schema sesuai versi, gunakan runtime connection pool dan direct/session migration URL sesuai Supabase. `pnpm --filter @lepas/api exec prisma generate`; migration hanya project dev. Jangan `migrate reset` pada production. Buat seed akun sintetis dengan auth ID yang sesuai (jangan memasukkan password di git). Swagger hanya untuk dev/restricted staging.

## 3. Environment variables

Simpan file lokal `apps/web/.env.local`, `apps/api/.env` (gitignored). Contoh `apps/web/.env.example`:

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

Isi nilai dari dashboard project yang benar; jangan menebak issuer/audience atau meng-copy service role key ke web. Generate key random 32 bytes menggunakan crypto tooling, simpan di secret manager; gunakan encoding yang disepakati backend. Separate development/competition. `.gitignore`: `.env`, `.env.*` kecuali example, `node_modules`, `.next`, `dist`, `coverage`, local dumps dan private evidence. Jangan menyimpan token, password atau bukti transfer dalam docs/WBS.

## 4. Development harian

```powershell
git clone <repo-url>
cd lepas
pnpm install --frozen-lockfile
# Salin env example secara lokal, isi dari PIC
pnpm dev
```

Buka `http://localhost:3000`, backend `http://localhost:3001/api/v1/health`, Swagger dev `http://localhost:3001/docs` setelah diimplementasi. Jalankan `pnpm dev:web` atau `pnpm dev:api` jika hanya perlu satu. Pastikan frontend dan backend sama-sama menerima perubahan hot reload. Iqbal dapat memakai mock DTO fixtures (label demo) sambil menunggu endpoint; tidak menulis bisnis utama di frontend. Satria dapat memakai Vercel preview untuk audit desain.

Git: `git switch develop`, `git pull`, `git switch -c feature/<WBS-ID>-slug`; commit kecil, push, PR ke develop. Jangan merge tanpa reviewer dan CI. Update WBS status, link PR, test result. Gunakan `main` protected untuk release. Jangan deploy production setiap push feature branch.

### 4.1 Incremental design handoff

1. Farros memberikan requirement, FR/WBS ID, API contract dan fixture sintetis. Iqbal boleh menyiapkan shell dan mock typed data sebelum API selesai.
2. Satria menyusun Figma dan menyerahkan per paket: shell/tokens 1–2 Des; public/auth 2 Des; screening/Jeda 3 Des; Nyala/dashboard 4 Des; social/admin 4–5 Des; Karya/finance 5–6 Des; P1 10–12 Des hanya jika gate dan kapasitas memungkinkan.
3. Iqbal review feasibility, Farros review data/role/privacy/state machine. Implementasikan frame yang telah disetujui; catat perubahan setelah handoff dan review ulang.
4. Handoff wajib mencantumkan frame link, prototype flow, route/role, responsive 360/1440 px, state relevan, component mapping, data fixture, copy dan aset. Satria audit staging di 360/768/1440 px.
5. Gunakan semantic tokens Tailwind/shadcn dari TDD §16 dan Figma approved, jangan hardcode hex per halaman. Catat token di `docs/design/tokens.md` dan sumber/lisensi aset di `docs/design/ASSETS.md`. Logo di `apps/web/public/brand/`, ilustrasi di `apps/web/public/illustrations/`; gunakan Lucide. Plus Jakarta Sans/Inter dan palet Grounded Wellbeing masih usulan hingga review tim.
6. Update Jobdesk Detail dengan link Figma/PR/test yang nyata; parent WBS hanya selesai setelah deliverable wajib dan review selesai. Detail tidak dijumlah ulang sebagai estimasi jam.

## 5. Definition of Done dan CI

- API: DTO validation, auth + ownership policy, transaction/constraint jika mutasi kritis, test success dan failure, OpenAPI update.
- Web: approved Figma/tokens, loading/error/empty/success/disabled dan state khusus domain, mobile 360px dan desktop, keyboard/focus/contrast, cache no-store untuk data privat, tidak expose secret, test integration dan design QA.
- CI Linux: checkout, setup Node LTS + pinned pnpm, `pnpm install --frozen-lockfile`, generate Prisma client, lint/typecheck/unit/integration/build; test DB ephemeral atau dedicated CI project (bukan competition). Playwright smoke test untuk alur utama. Jangan print env.
- PR review Farros untuk auth/payment/schema/chat; Iqbal review UI; Satria review design/deployment. Catat hasil aktual dan blocker.

## 6. Deployment (Satria PIC, Farros reviewer)

### 6.1 DEPA VPS

Pilih Ubuntu 24.04 LTS (atau 22.04 LTS yang didukung), bukan pfSense. Asumsi 2 shared vCPU, RAM 2 GB, disk 40 GB, Rp74.000/bulan berdasarkan konfigurasi yang dibahas; cek biaya aktual/IP/backup. Buat user deploy dengan SSH key; nonaktifkan password/root SSH setelah menguji akses alternatif, gunakan firewall untuk SSH terbatas dan 80/443, jangan expose 3001/5432. Install Docker Engine/Compose plugin dari dokumentasi resmi sesuai OS. Pastikan disk dan RAM cukup, log rotation aktif. Build image di CI bukan VPS 2 GB.

### 6.2 Docker dan Caddy

Buat multi-stage Dockerfile NestJS sesuai struktur monorepo: install dari root lockfile, build API dan contracts, generate Prisma client untuk Linux target, copy production runtime dependencies dan compiled dist, user nonroot. Test actual entrypoint dan native binary sebelum release. Hindari contoh Dockerfile generik yang tidak cocok dengan versi Prisma/pnpm. GHCR image tag commit SHA atau digest, bukan `latest` saja. Contoh compose (sesuaikan image yang sudah dibangun):

```yaml
services:
  api:
    image: ${API_IMAGE}
    env_file: ./api.env
    restart: unless-stopped
    expose: ['3001']
    logging:
      driver: json-file
      options:
        max-size: '10m'
        max-file: '3'
  caddy:
    image: caddy:2
    restart: unless-stopped
    ports: ['80:80', '443:443']
    environment:
      API_DOMAIN: ${API_DOMAIN}
    volumes:
      - ./infra/caddy/Caddyfile:/etc/caddy/Caddyfile:ro
      - caddy_data:/data
      - caddy_config:/config
volumes:
  caddy_data:
  caddy_config:
```

`infra/caddy/Caddyfile`:

```caddyfile
{$API_DOMAIN} {
  reverse_proxy api:3001
}
```

Caddy supports WebSocket reverse proxy automatically. Configure real domain/DNS first and allow ACME ports. `api.env` owned deploy user with mode 600; no secrets in Docker build args or image. `API_IMAGE` and `API_DOMAIN` in compose `.env` (also private). Use explicit log redaction in API. Install updates and keep SSH access restricted.

### 6.3 Vercel & DNS

Create web project from monorepo with root `apps/web`, allow access to workspace files, ensure pnpm lockfile resolved and shared packages build. Set competition web env in Vercel (only publishable keys). Use preview deployment for staging with separate dev data. Confirm Hobby plan eligibility for team/repo and intended use; switch plan/provider if needed. Set custom domain after team approval. In Cloudflare DNS use records from Vercel for web and A/AAAA record for backend public IP as appropriate. Start backend DNS-only for TLS verification; enable proxy only after WSS/SSL validated. If proxy enabled use Full (strict), no cache for API/auth. Frontend exact origin in CORS; Supabase auth redirect URLs registered explicitly. HTTPS and WSS mandatory.

### 6.4 CI/CD release checklist

1. PR CI green. Farros approves schema/security, Iqbal frontend, Satria ops.
2. Build API image using GitHub Actions Linux and push GHCR immutable SHA. Keep least privilege `packages: write` only build workflow; deploy token read-only for pull.
3. Backup before migration; run Prisma `migrate deploy` using dedicated migration credentials and approved script/container. Do not use `db push`/reset production. Verify migration compatibility with old API.
4. Update `API_IMAGE`, pull image, `docker compose -f compose.prod.yml up -d`. No secret echoed. `curl -f https://api.<domain>/api/v1/health` and verify WSS with actual client.
5. Release compatible Next.js build, smoke login, check-in, Karya, role denial and chat (if enabled). Test in incognito with synthetic data. Record commit, image digest, timestamp, owner, outcome.
6. Rollback: revert Vercel deployment and API_IMAGE to previous verified digest, restart compose, smoke. Database rollback only if explicitly safe; otherwise forward fix. Practice restore separately.

### 6.5 Milestone dan bukti release

| Gate | Target (2026) | Bukti minimum |
|---|---|---|
| M1 Foundation | 4 Des | Health API/web, auth, Figma foundations, staging dan CI |
| M2 Recovery/social | 9 Des | Guest Jeda, check-in/dashboard, edukasi, moderation test |
| M3 Karya/finance | 13 Des | Sandbox dua role, claim/review/payment confirmation dan finance test |
| M4 Hardening | 15 Des | Security/concurrency/E2E, design QA/UAT, load test aktual, restore/rollback; P1 yang belum siap dimatikan |
| M5 Release | 18 Des | Approval migration/security 16 Des; deploy/demo target 17 Des; URL/repo/video/receipt sebelum 18 Des 23.59 WIB |

WBS terbaru: 67 task utama dan 104 deliverable detail; seluruh 21 hari kalender termasuk akhir pekan. Jangan menganggap angka progres sebagai approval otomatis. Satria menjalankan deploy, Farros mengesahkan security/migration, Iqbal memverifikasi UI dan smoke test. Tidak ada mitra/profesional/pendanaan fiktif yang ditampilkan sebagai layanan nyata. Gunakan sandbox sintetis berlabel, referral atau feature flags sesuai gate PRD/TDD. Jika P0 belum stabil, tunda P1, bukan mengurangi pengujian kritis.

## 7. Operations checklist

Daily before submission/final: uptime, credit/saldo, domain expiry, Supabase free inactivity/pause, RAM/disk, 5xx, moderation backlog. Use external health monitor, not an extra heavy container on 2 GB VPS. Backup encrypted DB and storage as needed; test restoration to isolated project. Proposed RPO 24h/RTO 2h for pilot only. Keep two authorized maintainers, MFA where available. Never upload real sensitive data until real launch gate reviewed.

### Troubleshooting

| Symptom | Check |
|---|---|
| Hot reload slow | Native Windows source filesystem, not WSL /mnt/c; no daily bind mount |
| API 401 | JWT issuer/audience/JWKS, session expiry, auth project separation |
| CORS | Exact frontend origin, OPTIONS preflight, credentials mode |
| Prisma connection | Pooler vs direct URL, IPv4/IPv6, SSL, connection limit |
| WSS disconnected | Caddy HTTPS, Socket.IO path, origin/room guard, token expiry |
| VPS OOM | CI build off-server, memory metrics, small process, upgrade if measured |
| Supabase paused | Verify project before judging, restore service per provider |
| Vercel build fails | Workspace root, lockfile, shared package, repo/team plan |

## 8. Official documentation

https://nextjs.org/docs/app • https://docs.nestjs.com/ • https://pnpm.io/workspaces • https://supabase.com/docs/guides/database/prisma • https://docs.docker.com/engine/install/ubuntu/ • https://caddyserver.com/docs/ • https://vercel.com/docs/monorepos • https://docs.github.com/actions
