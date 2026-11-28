# LEPAS

Platform pendamping pemulihan judi online dan digital wellbeing untuk pengguna dewasa.
Tim **Tiga Mahasiswa Melawan Bandar** — TECHCOMFEST 2027, Web Application, Sub-Tema 3
(Smart Lifestyle & Digital Wellbeing, SDG 3).

`LEPAS` adalah nama kerja, belum merek final. Repo: `pulih`.

## Status

M1 Fondasi (target 4 Des 2026). Repo baru berisi dokumen; aplikasi belum di-scaffold.
Estimasi WBS: 67 task, 327 jam P0 + 61 jam P1. Deadline submission 18 Des 2026, 23.59 WIB.

## Stack

pnpm monorepo — Next.js App Router (`apps/web`), NestJS (`apps/api`), `packages/contracts`,
`infra/`. Prisma + Supabase (PostgreSQL, Auth, private Storage), Socket.IO, Tailwind/shadcn.
Rincian dan keputusan: `docs/TDD.md` §2.

## Dokumen

| Dokumen | Isi |
|---|---|
| `docs/PRD.md` | requirement, scope P0/P1, acceptance criteria, design brief |
| `docs/TDD.md` | arsitektur, schema, API contract, test plan |
| `docs/SETUP.md` | bootstrap, environment, deployment, runbook |
| `AGENTS.md` | aturan kerja untuk coding agent di repo ini |
| `LEPAS - WBS dan Timeline TECHCOMFEST 2027.xlsx` | tracker task, PIC, milestone, gate |
| `Rulebook WEB APP Techcomfest 2027_2.pdf` | aturan resmi panitia |

Jika ada perbedaan requirement atau tanggal, konfirmasi ke Farros; WBS terbaru adalah acuan jadwal.

## Prasyarat

Node LTS yang dipin (`.node-version`) dan pnpm versi sama untuk semua anggota. Development
harian native Windows; Docker hanya untuk produksi/integrasi.

```sh
npm install -g pnpm
pnpm install --frozen-lockfile
pnpm dev
```

Script `dev`/`dev:web`/`dev:api`/`lint`/`typecheck`/`test`/`build` ditambahkan saat scaffold
(root `package.json`), sesuai `docs/SETUP.md` §2.

## Git

`main` = protected/release, `develop` = integrasi, `feature/<WBS-ID>-slug` untuk perubahan.
PR minimal satu reviewer selain author, CI hijau, perubahan schema/auth/payment/chat perlu
review Farros. Jangan commit secret atau data pengguna nyata; hanya data sintetis.

## Checklist submission (dari rulebook)

- [ ] Video demo (tautan Google Drive, akses viewer untuk panitia/juri)
- [ ] Tautan web yang sudah di-hosting dan dapat diakses publik
- [ ] Tautan repository GitHub (monorepo wajib jika backend dan frontend terpisah)
- [ ] Berkas administrasi panitia: KTM + surat keterangan aktif + screenshot Twibbon + follow @techcomfest, digabung `WebApplication-NamaTim.pdf`
- [ ] HTM dan verifikasi berkas panitia selesai (maks 7 hari setelah pengiriman)
- [ ] Akses repo untuk juri: repo masih **private** — tambahkan collaborator atau ubah visibility sebelum submit
- [ ] Konfirmasi finalis ke narahubung WA bila lolos (2–9 Jan 2027)
- [ ] Batas unggah karya: 18 Des 2026, 23.59 WIB

Batas produk yang tidak boleh dilanggar ada di `AGENTS.md` dan `docs/PRD.md` §3.
