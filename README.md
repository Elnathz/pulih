# Pulih

Web pendamping pemulihan dari judi online untuk orang dewasa di Indonesia. Karya tim Tiga Mahasiswa Melawan Bandar untuk TECHCOMFEST 2027 (Web Application, Subtema 3 Smart Lifestyle dan Digital Wellbeing).

Pulih bukan layanan medis, bukan dompet digital, dan bukan produk judi. Semua data di lingkungan kompetisi adalah data sintetis.

## Struktur folder

```
pulih/
├── apps/
│   ├── api/                 Backend NestJS (port 3001)
│   │   ├── src/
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

Health API yang sehat menjawab `{"data":{"status":"ok"}}`. Hentikan server dengan `Ctrl + C`.

Isian `.env` yang kosong (Supabase, kunci enkripsi) belum dibutuhkan untuk menjalankan kerangka saat ini. Nilainya diminta ke Farros, jangan ditebak, dan jangan pernah di-commit.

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

Sebelum membuka PR, jalankan `pnpm lint`, `pnpm typecheck`, `pnpm test`, dan `pnpm build`.

Untuk menambah dependensi ke satu paket: `pnpm --filter @pulih/api add <nama>` atau `pnpm --filter @pulih/web add <nama>`.

## Jika ada masalah

| Gejala | Penyebab dan solusi |
|---|---|
| `EADDRINUSE` port 3000 atau 3001 | Server lama masih jalan. Tutup terminal lamanya, atau cari prosesnya dengan `Get-NetTCPConnection -LocalPort 3001` lalu hentikan |
| Web gagal memanggil API karena CORS | Pastikan `apps/api/.env` ada dan berisi `CORS_ORIGINS=http://localhost:3000`, lalu restart api |
| `Cannot find module '@pulih/contracts'` | Jalankan `pnpm --filter @pulih/contracts build` sekali |
| Hasil aneh setelah pull | Jalankan `pnpm install` lagi |

## Alur kerja

Cabang `main` untuk rilis dan `develop` untuk integrasi. Kerjakan fitur di `feature/<id-wbs>-<slug>`, lalu buka PR ke `develop`. Rincian ada di [AGENTS.md](AGENTS.md) bagian 11 dan [docs/SETUP.md](docs/SETUP.md). Jadwal dan pembagian tugas ada di WBS (tautan di AGENTS.md bagian 3.1).
