# Handoff: Iqbal

Pemilik: Iqbal (Frontend Engineer). Branch kerja: `dev-iqbal`.
Hanya Iqbal dan agennya yang menulis berkas ini. Aturan ada di AGENTS.md bagian 12.

Terakhir diperbarui: 29 Nov 2026

## Status terakhir

- WBS 1.6 (Checklist 1.6.1 dan 1.6.2) selesai di `dev-iqbal` lokal (menunggu review dan persetujuan push/PR).
- `1.6.1`: route group `(public)`, `(auth)`, `(user)`, `(partner)`, `(professional)`, `(admin)` lengkap dengan layout `noindex` untuk area privat, navigasi role-aware (`src/lib/navigation.ts`), `PublicHeader`/`PublicFooter`, dan `AppShell` responsif (sidebar desktop + bottom navigation mobile 360px dengan maksimal 4 menu utama + drawer Lainnya).
- `1.6.2`: token netral sementara di `src/app/globals.css`, primitif `shadcn/ui` inti (`button`, `card`, `badge`, `input`, `skeleton`, `alert`, `separator`, `sheet`), komponen state bersama (`loading-state`, `empty-state`, `error-state`, `unavailable-state`, `help-cta`), `ApiClient` berbasis `@pulih/contracts`, `QueryProvider` + scoped `queryKeys`, helper format IDR/tanggal, typed mock sintetis, dan Vitest + React Testing Library (5 berkas, 15 tes lulus).
- Verifikasi native `localhost:3000` mengembalikan HTTP 200 untuk `/`, `/jeda`, `/login`, `/dashboard`, `/partner`, `/professional`, `/moderation`, dan `/admin`.

## Langkah berikutnya

1. Tinjau ulang perubahan WBS 1.6, commit, push ke `origin/dev-iqbal`, dan buka PR ke `develop` setelah persetujuan Iqbal.
2. Lanjut ke WBS 1.9 (Login, registrasi, profil, consent, session UI) setelah dependensi WBS 1.8 (Farros) dan WBS 1.3/1.4/2.11.2 (Satria) siap.

## Blocker

- WBS 1.9 belum dapat diintegrasikan penuh karena menunggu backend auth JWT/consent (WBS 1.8) serta token dan desain auth dari Satria (WBS 1.4 dan 2.11.2).

## Butuh dari anggota lain

- Satria: review shell, layout per role, dan navigasi mobile 360px (deliverable 1.6.1), serta kirim token final `docs/design/tokens.md` (WBS 1.4) dan frame auth/publik (WBS 2.11.1 dan 2.11.2).
- Farros: review API client, query scope, dan typed mock (deliverable 1.6.2). Catatan CI: `apps/web` saat ini menjalankan `pnpm --filter @pulih/contracts build` sebelum `eslint`, `typecheck`, dan `vitest` agar `packages/contracts/dist` tersedia sebelum tahap `pnpm build` di `.github/workflows/ci.yml`.
