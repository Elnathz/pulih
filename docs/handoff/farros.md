# Handoff: Farros

Pemilik: Farros (Project Lead dan Backend Engineer). Branch kerja: `dev-eln`.
Hanya Farros dan agennya yang menulis berkas ini. Aturan ada di AGENTS.md bagian 12.

Terakhir diperbarui: 28 Nov 2026

## Status terakhir

- WBS 1.5 (Checklist 1.5.1, status Berjalan): monorepo pnpm, `@pulih/api` (NestJS 12, health `/api/v1/health`, Swagger `/docs`, Prisma 7.10.1 tanpa model), `@pulih/web` (Next.js 16), `@pulih/contracts`. PR #3 sudah di-merge Iqbal ke `develop`. PR #4 `develop` ke `main` sudah di-merge Farros, jadi `main` memuat kerangka monorepo.
- Kriteria 1.5.1 di Linux: install, lint, typecheck, tes termasuk e2e health, dan build lulus di CI. `pnpm dev` belum dicoba di Linux. Query Prisma ke database diuji di WBS 1.7.
- Alur kerja agen tim ditetapkan (D-008): `docs/decisions.md`, berkas handoff ini, gerbang kerja di AGENTS 12.2. Graph Graphify pertama ada di `graphify-out/` (D-009).
- WBS: 1.1 Selesai, 1.7 dikembalikan ke Belum mulai, kolom bantu "Status checklist" ada di G (D-010, D-011).
- CI GitHub Actions (`ci.yml`) lulus di Linux pada run pertama (D-012), masuk di PR #5 yang menunggu review.

## Langkah berikutnya

1. WBS 1.7: buat proyek Supabase dev dan kompetisi, isi `apps/api/.env`, skema awal (profiles, roles, user_roles, consents, audit_logs), migrasi, seed sintetis. Uji query pertama di Node 26 (D-006).
2. WBS 1.8: verifikasi JWT Supabase lewat JWKS, guard role, kepemilikan resource, consent API.

## Blocker

- Proteksi branch `main` dan `develop` ditolak GitHub: repo privat di paket gratis. Pilihan: GitHub Pro lewat Student Developer Pack, atau repo publik (cek dulu ke panitia soal syarat "belum dipublikasikan").
- Setelan repo "hanya merge commit" belum diubah (D-007). Harus dilakukan pemilik repo lewat Settings.

## Butuh dari anggota lain

- Satria: review `ci.yml` di PR #5, lalu lanjutkan bagian deploy WBS 1.12.
- Iqbal dan Satria: review PR berikutnya dari `dev-eln`.
