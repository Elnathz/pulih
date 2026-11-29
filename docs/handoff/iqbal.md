# Handoff: Iqbal

Pemilik: Iqbal (Frontend Engineer). Branch kerja: `dev-iqbal`.
Hanya Iqbal dan agennya yang menulis berkas ini. Aturan ada di AGENTS.md bagian 12.

Terakhir diperbarui: 29 Nov 2026

## Status terakhir

- WBS 1.6 (Checklist 1.6.1 dan 1.6.2) **Selesai** dan sudah masuk `dev-iqbal` lewat PR #6 (`69aa094`) dan PR #7 (`127f21a`), keduanya sudah merge.
- WBS 1.9 (Login, registrasi, profil, consent, session UI) **Berjalan**. Sisi UI dikerjakan lebih dulu tanpa menunggu backend, karena WBS 1.8 baru berjalan.
  - Primitif baru di `apps/web/src/components/ui/`: `textarea`, `select`, `checkbox`, `label`, `field-message`, `form-field`, `progress`, `dialog`, `tabs`.
  - Fitur di `apps/web/src/features/auth/`: `schema.ts` (Zod), `login-form`, `register-form`, `password-reset-form`, `profile-form`, `consent-panel`, `confirm-dialog`, `settings-tabs`, `auth-backend-notice`.
  - Halaman: `/login`, `/register`, `/lupa-password`, `/verifikasi-email` di grup `(auth)`; `/pengaturan` di grup `(user)` sudah memakai tabs Profil / Persetujuan / Data saya.
  - Dependensi baru: `react-hook-form`, `zod`, `@hookform/resolvers` (diwajibkan AGENTS 7.1).
  - Tes: `schema.spec.ts`, `auth-forms.spec.tsx`, `tabs.spec.tsx`, `auth-extras.spec.tsx`, `auth-routes.spec.tsx` baru; total suite web 43 tes lulus (10 berkas).
  - Sisa 1.9 lanjutan sudah dikerjakan: halaman `/atur-ulang-password`, `SessionControls` di sidebar dan drawer shell, `SessionExpiredNotice` lewat `?sesi=kedaluwarsa`, dan `ApiErrorNotice` untuk 409/422/429/503.
  - WBS 1.9 di sheet sudah diubah ke `Berjalan` (WBS F13, Checklist J39/K39), dengan catatan bahwa pekerjaan masih lokal.

## Yang sengaja belum dikerjakan di 1.9

- Tidak ada panggilan jaringan. Setiap form valid menampilkan `AuthBackendNotice` yang menyebut WBS 1.8, bukan pura-pura berhasil (AGENTS 9).
- `CONSENT_VERSIONS` masih `2026-11-draft`. Nilai final dan teks Ketentuan/Privasi menunggu Farros.
- Tidak ada Klien Supabase, session hook, atau route guard klien. Guard tetap di backend.
- Warna masih token netral WBS 1.6. Palet final menunggu `docs/design/tokens.md` dari Satria (WBS 1.4) dan frame auth 2.11.2.

## Langkah berikutnya

1. Setelah WBS 1.8 siap: ganti `ponytail:` stub di `features/auth/*` dengan panggilan Supabase Auth dan `POST /me/bootstrap`, `POST /me/consents`, `PATCH /me`.
2. Setelah token Satria disetujui: ganti `globals.css` ke palet final, lalu cek ulang kontras di ketiga breakpoint.
3. Cek keyboard 360px untuk `/register` (7 field + 3 checkbox) dan trap focus dialog cabut consent.

## Blocker

- Integrasi nyata 1.9 menunggu backend auth (WBS 1.8, Farros) dan token/frame auth (WBS 1.4 dan 2.11.2, Satria).

## Butuh dari anggota lain

- Farros: kontrak `POST /me/bootstrap`, `POST /me/consents`, `PATCH /me` beserta versi consent dan teks Ketentuan/Privasi. Juga konfirmasi status WBS 1.6: sheet menulis Selesai, tetapi UI-UX-Brief bagian 3 mendaftar 20 komponen dan repo baru punya 14 primitif (12 dari daftar itu, ditambah helper form).
- Satria: review tampilan form auth dan `/pengaturan` (kesesuaian dengan frame 2.11.1 dan 2.11.2), lalu kirim `docs/design/tokens.md` dari WBS 1.4.