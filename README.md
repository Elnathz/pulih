# Pulih

Web pendamping pemulihan dari judi online untuk orang dewasa di Indonesia. Karya tim Tiga Mahasiswa Melawan Bandar untuk TECHCOMFEST 2027 (Web Application, Subtema 3 Smart Lifestyle dan Digital Wellbeing).

Pulih bukan layanan medis, bukan dompet digital, dan bukan produk judi. Semua data di lingkungan kompetisi adalah data sintetis.

## Struktur folder

```
pulih/
├── apps/
│   ├── api/                 Backend NestJS (port 3001)
│   │   ├── prisma/          schema.prisma dan migrasi database
│   │   ├── prisma.config.ts Konfigurasi Prisma CLI
│   │   ├── src/
│   │   │   ├── docs/        Swagger (hanya di luar produksi)
│   │   │   ├── generated/   Prisma Client hasil generate, tidak di-commit
│   │   │   ├── health/      Modul health check
│   │   │   ├── app.module.ts
│   │   │   ├── app.setup.ts Prefix /api/v1 dan CORS, dipakai main.ts dan tes
│   │   │   └── main.ts      Titik masuk server
│   │   ├── test/            Tes e2e (Supertest)
│   │   └── .env.example
│   └── web/                 Frontend Next.js (port 3000)
│       ├── src/app/         Halaman (App Router)
│       ├── public/          Aset statis milik tim
│       └── .env.example
├── packages/
│   └── contracts/           Tipe bersama antara api dan web
├── docs/                    PRD, TDD, SETUP, UI-UX Brief, rulebook lomba
├── AGENTS.md                Aturan kerja untuk coding agent
├── package.json             Script untuk seluruh workspace
└── pnpm-workspace.yaml      Daftar paket di monorepo
```

## Prasyarat

| Alat | Versi | Cek dengan |
|---|---|---|
| Node.js | 26.12.0 (lihat `.node-version`) | `node --version` |
| pnpm | 12.23.0 | `pnpm --version` |
| Git | bebas | `git --version` |

Jika versi pnpm berbeda, pnpm akan mengunduh versi yang benar secara otomatis saat perintah pertama dijalankan. Jangan memakai `npm install` atau `yarn` di repo ini.

## Menjalankan pertama kali

Jalankan dari folder root repo (PowerShell):

```powershell
git clone https://github.com/Elnathz/pulih.git
cd pulih
pnpm install
Copy-Item apps/api/.env.example apps/api/.env
Copy-Item apps/web/.env.example apps/web/.env.local
pnpm dev
```

`pnpm dev` menyalakan api dan web bersamaan dalam satu terminal. Tunggu sampai muncul `Nest application successfully started` dan `Ready`, lalu buka:

| Apa | Alamat |
|---|---|
| Web | http://localhost:3000 |
| Health API | http://localhost:3001/api/v1/health |
| Dokumentasi API (Swagger) | http://localhost:3001/docs |

Health API yang sehat menjawab `{"data":{"status":"ok"}}`. Hentikan server dengan `Ctrl + C`.

`pnpm install` otomatis menjalankan `prisma generate`, jadi Prisma Client selalu siap setelah install.

## Mengisi .env

Kerangka saat ini sudah jalan dengan `.env` hasil salinan example, walaupun isian Supabase masih kosong. Isian itu baru dibutuhkan mulai WBS 1.7 (database) dan 1.8 (auth). Jangan pernah commit `.env`, dan jangan kirim isinya lewat chat grup atau WBS.

`apps/api/.env`:

| Variabel | Isi | Sumber |
|---|---|---|
| `NODE_ENV` | `development` | Tetap |
| `PORT` | `3001` | Tetap |
| `CORS_ORIGINS` | `http://localhost:3000` | Origin web, pisahkan dengan koma jika lebih dari satu |
| `SUPABASE_URL` | `https://<ref>.supabase.co` | Dashboard Supabase, menu Project Settings bagian Data API |
| `SUPABASE_PUBLISHABLE_KEY` | Publishable key (`sb_publishable_...`) | Project Settings bagian API Keys; dipakai API untuk memeriksa status user di Auth |
| `SUPABASE_JWKS_URL` | `https://<ref>.supabase.co/auth/v1/.well-known/jwks.json` | Turunan dari URL proyek. Buka di browser untuk memastikan berisi kunci |
| `JWT_ISSUER` | `https://<ref>.supabase.co/auth/v1` | Penerbit token login. Dicek ulang dengan token asli di WBS 1.8 |
| `JWT_AUDIENCE` | `authenticated` | Tujuan token untuk user yang login. Dicek ulang di WBS 1.8 |
| `SUPABASE_SERVICE_ROLE_KEY` | Secret key (`sb_secret_...`) | Project Settings bagian API Keys. Hanya di API, tidak pernah di web |
| `DATABASE_URL` | Connection string pooler mode transaction (port 6543) | Tombol Connect di dashboard. Dipakai API saat berjalan |
| `DIRECT_URL` | Connection string session pooler (port 5432) atau direct | Tombol Connect di dashboard. Dipakai Prisma untuk migrasi |
| `APP_ENCRYPTION_KEY` | 32 byte acak, base64 | Buat sendiri dengan perintah di bawah |
| `KEY_VERSION` | `1` | Naik saat kunci dirotasi |
| `REPORT_HMAC_KEY` | 32 byte acak, base64, beda dari kunci enkripsi | Buat sendiri dengan perintah di bawah |
| `DEMO_MODE` | `true` | Tetap selama kompetisi |

Membuat kunci acak (jalankan dua kali, satu untuk tiap kunci):

```powershell
node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
```

Kunci di laptop masing-masing boleh berbeda untuk pengembangan lokal. Kunci untuk server kompetisi dibuat terpisah dan disimpan oleh Farros dan Satria, bukan disalin dari laptop.

`apps/web/.env.local`:

| Variabel | Isi |
|---|---|
| `NEXT_PUBLIC_API_URL` | `http://localhost:3001/api/v1` |
| `NEXT_PUBLIC_SOCKET_URL` | `http://localhost:3001` |
| `NEXT_PUBLIC_SUPABASE_URL` | Sama dengan `SUPABASE_URL` |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Publishable key (`sb_publishable_...`) dari Project Settings bagian API Keys |

Semua variabel `NEXT_PUBLIC_*` ikut terkirim ke browser, jadi jangan pernah isi dengan secret.

## Perintah harian

Semua dijalankan dari root.

| Perintah | Fungsi |
|---|---|
| `pnpm dev` | Menyalakan api dan web dengan hot reload |
| `pnpm dev:api` | Hanya api |
| `pnpm dev:web` | Hanya web |
| `pnpm lint` | Cek gaya kode semua paket |
| `pnpm typecheck` | Cek tipe TypeScript semua paket |
| `pnpm test` | Tes unit semua paket |
| `pnpm test:e2e` | Tes e2e api |
| `pnpm build` | Build semua paket |
| `pnpm --filter @pulih/api db:generate` | Generate ulang Prisma Client setelah mengubah `schema.prisma` |
| `pnpm --filter @pulih/api db:migrate` | Terapkan migrasi yang sudah ditinjau di database dev (butuh `DIRECT_URL`) |
| `pnpm --filter @pulih/api db:seed` | Tambahkan lima role akun secara idempotent di database dev |
| `pnpm --filter @pulih/api db:status` | Cek migrasi yang belum dijalankan |

Sebelum membuka PR, jalankan `pnpm lint`, `pnpm typecheck`, `pnpm test`, dan `pnpm build`.

Untuk menambah dependensi ke satu paket: `pnpm --filter @pulih/api add <nama>` atau `pnpm --filter @pulih/web add <nama>`.

## Jika ada masalah

| Gejala | Penyebab dan solusi |
|---|---|
| `EADDRINUSE` port 3000 atau 3001 | Server lama masih jalan. Tutup terminal lamanya, atau cari prosesnya dengan `Get-NetTCPConnection -LocalPort 3001` lalu hentikan |
| Web gagal memanggil API karena CORS | Pastikan `apps/api/.env` ada dan berisi `CORS_ORIGINS=http://localhost:3000`, lalu restart api |
| `Cannot find module '@pulih/contracts'` | Jalankan `pnpm --filter @pulih/contracts build` sekali |
| Hasil aneh setelah pull | Jalankan `pnpm install` lagi |
| `Cannot read file ... tsconfig.build.json` saat `pnpm dev` | Biasanya terjadi kalau branch diganti saat server masih jalan. Hentikan dengan `Ctrl + C`, pastikan branch benar dengan `git branch --show-current`, lalu `pnpm dev` lagi |
| Peringatan "Prisma only supports Node.js 20.19+, 22.12+, 24.0+" saat install | Prisma 7.10 belum resmi mendukung Node 26. Generate dan pemuatan client sudah diuji berjalan. Abaikan dulu, keputusan versi Node ada di AGENTS.md bagian 17 |

## Alur kerja Git

```
dev-eln    ─┐
dev-iqbal  ─┼── PR ──> develop ── PR saat rilis ──> main
dev-satria ─┘
```

| Branch | Pemilik |
|---|---|
| `dev-eln` | Farros |
| `dev-iqbal` | Iqbal |
| `dev-satria` | Satria |

Setiap mulai kerja:

```powershell
git switch dev-<nama>
git pull
git merge origin/develop
```

Setelah selesai:

```powershell
pnpm lint
pnpm typecheck
pnpm test
git add <berkas>
git commit -m "feat(api): ringkasan singkat"
git push
```

Lalu buka PR dari `dev-<nama>` ke `develop` di GitHub, beri ID WBS di judul (misalnya `[2.3] Daily check-in`), dan minta satu anggota lain mereview. Merge memakai "Create a merge commit". `main` hanya diisi lewat PR dari `develop` saat rilis, dan Farros yang menyetujuinya.

Jangan push langsung ke `develop` atau `main`, dan jangan force push branch kerja. Rincian ada di [AGENTS.md](AGENTS.md) bagian 11. Jadwal dan pembagian tugas ada di WBS (tautan di AGENTS.md bagian 3.1).
