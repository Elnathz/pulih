# Handoff: Iqbal

Pemilik: Iqbal (Frontend Engineer). Branch kerja: `dev-iqbal`.
Hanya Iqbal dan agennya yang menulis berkas ini. Aturan ada di AGENTS.md bagian 12.

Terakhir diperbarui: 30 Nov 2026

## Status terakhir

- WBS 1.6 (Checklist 1.6.1 dan 1.6.2) **Selesai** dan sudah masuk `dev-iqbal` lewat PR #6 (`69aa094`) dan PR #7 (`127f21a`), keduanya sudah merge.
- WBS 1.9 (Login, registrasi, profil, consent, session UI) **Berjalan**.
  - Primitif di `apps/web/src/components/ui/`: `select`, `checkbox`, `field-message`, `form-field`, `dialog`, `sheet`, `tabs`, `alert`, `badge`, `button`, `card`, `input`, `separator`, `skeleton`.
  - Fitur di `apps/web/src/features/auth/`: `schema.ts` (Zod), `field-errors.ts`, `auth-errors.ts`, `auth-error-notice.tsx`, `login-form`, `register-form`, `password-reset-form`, `reset-password-form`, `resend-verification-slot`, `profile-form`, `consent-panel`, `confirm-dialog`, `settings-tabs`, `api-error-notice`, `session-controls`, `session-expired-notice`, `session-expired-slot`, `use-session`.
  - Halaman: `/login`, `/register`, `/lupa-password`, `/verifikasi-email`, `/atur-ulang-password` di grup `(auth)`; `/pengaturan` di grup `(user)` memakai tabs Profil / Persetujuan / Data saya.
  - Tes: 100 lulus di 23 berkas. Diverifikasi 30 Nov 2026 lewat `pnpm --filter @pulih/web test` dan cek CI root penuh (`lint`, `typecheck`, `test`, `test:e2e`, `build`).
  - Dependensi baru 1.9: `react-hook-form`, `zod`, `@hookform/resolvers`, `@supabase/ssr`, `@supabase/supabase-js`.
  - Uji browser lokal (30 Nov):
    - Tanpa sesi: middleware mengarahkan `/dashboard` dan `/pengaturan` ke `/login?sesi=kedaluwarsa&lanjut=...`, `/` dan `/jeda` tetap terbuka, `360px` bebas overflow, dan `/login` memanggil Supabase Auth (`invalid_credentials` → `"Email atau kata sandi tidak cocok."`) tanpa galat konsol/CORS. Bug inline `process.env.NEXT_PUBLIC_*` di `lib/supabase/env.ts` ditemukan dan diperbaiki (`process.env` wajib dibaca statis untuk bundle browser).
    - `/register` & `/verifikasi-email`: `signUp` `@example.com` ditolak Supabase (`400 email_address_invalid`), memicu perbaikan pesan error `/register` dan penghapusan teks stale `WBS 1.8` di `/verifikasi-email`. Percobaan berulang mengenai batas laju email bawaan Supabase (`429`). Menindaklanjuti review Farros pada PR #9 (poin 3), query `?email=` dihapus dari redirect `/verifikasi-email` dan form kirim ulang meminta pengguna mengetik emailnya kembali.
    - Terautentikasi (akun uji sintetis dev `uji.wbs19@pulih.test` / `uji_wbs19`, dikonfirmasi lewat Admin API, lalu `POST /me/bootstrap` → `200`): `/login` berhasil → `/dashboard` tetap terbuka, `GET /me` → `200` menampilkan `uji_wbs19` di sidebar → `/pengaturan` memuat profil (`uji_wbs19`, `Asia/Jakarta`) dan `GET /me/consents` → `200` (6 switch nonaktif karena `CONSENT_VERSIONS` null) → `PATCH /me` ditolak `403` sesuai `D-019` (consent wajib belum aktif) dengan alert `"Akun belum boleh memakai fitur ini."` → `Keluar` membersihkan sesi sehingga `/dashboard` kembali redirect ke `/login?sesi=kedaluwarsa`.
    - Terakhir belum diuji live: `PATCH /me` sukses `200`, `POST /me/consents` (`201`/`409`), dan onboarding pasca-verifikasi email karena menunggu poin 1 & 2 dari Farros (`PROFILE_NOT_INITIALIZED` + dokumen & versi `CONSENT_CURRENT_VERSIONS`).
  - WBS 1.9 di sheet ada di `Berjalan` (WBS F13, Checklist J39 `Review`, K39 PR #9).
- **Audit aksesibilitas 1.9 (30 Nov)**. Enam cacat diperbaiki, empat tes baru ditambah.
  - Switch consent: `data-state` dipindah ke track dan knob memakai `group-data-[state=on]:translate-x-5`. Sebelumnya knob tidak pernah bergeser karena varian dipasang pada elemen yang tidak membawa `data-state`.
  - Target sentuh switch naik dari 24px ke 44px; tombol tutup `dialog.tsx` dari 36px ke 44px.
  - `aria-describedby` kini mempertahankan hint saat error muncul (`register-form`, `profile-form`).
  - `AlertDescription` mewarisi warna induk, jadi isi alert destructive tidak lagi abu di dalam judul merah.
  - `autoFocus` dihapus dari `/login` dan `/register` supaya tidak memicu lompatan gulir di 360px.
  - `field-errors.ts` baru: `applyFieldErrors` memetakan `error.fields` ke react-hook-form dengan allowlist nama field dan batas panjang pesan.
- **Bug build ditemukan dan diperbaiki**: `crypto.randomUUID()` dipanggil saat render di `consent-panel.tsx` sehingga `next build` gagal di prerender `/pengaturan`. `consentId` sekarang `string | null`, UUID dibuat di handler `grant`.

## Yang sengaja belum dikerjakan di 1.9

- `CONSENT_VERSIONS` masih seluruhnya `null`. Nilai final dan teks Ketentuan/Privasi menunggu Farros. Peta ini **tidak boleh dihapus**: `GET /me/consents` hanya mengembalikan consent aktif, jadi purpose yang belum pernah di-grant tidak punya versi, dan tidak ada endpoint yang mengekspos versi aktif (D-017).
- Warna masih token netral WBS 1.6. Palet final menunggu `docs/design/tokens.md` dari Satria (WBS 1.4) dan frame auth 2.11.2.
- Kontras `--input` (`#d4d4d4` pada `#ffffff`, sekitar 1.5:1) masih di bawah 3:1 WCAG 1.4.11. Ditunda menunggu token Satria, keputusan pemilik 30 Nov.
- Skip link dan `id="konten"` pada landmark `main` ditunda ke WBS 2.2, keputusan pemilik 30 Nov.
- Riwayat consent, ekspor data, dan hapus akun: endpoint belum ada (D-020), tombolnya tetap `disabled`.
- Socket.IO belum diputus saat logout karena socket baru ada di WBS 5.4/5.5.

## Langkah berikutnya

1. Setelah `/me/consent-versions` ada (atau versi disetujui resmi): isi `CONSENT_VERSIONS` dari situ dan hapus peta statis.
2. Setelah token Satria disetujui: ganti `globals.css` ke palet final, lalu cek ulang kontras di ketiga breakpoint.
3. E2E manual, baru mungkin setelah akun demo ada.

## Blocker

- Uji E2E penuh (login nyata → `/dashboard` → `/pengaturan` profil + consent → logout) masih menunggu akun demo di Supabase dev dan pengisian `CONSENT_CURRENT_VERSIONS` (tanpanya grant consent dibalas 503). Di laptop pengembang lain, salin `NEXT_PUBLIC_SUPABASE_URL` dan `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` ke `apps/web/.env.local`.
- Token dan frame auth menunggu Satria (WBS 1.4 dan 2.11.2).

## Butuh dari anggota lain

- Farros, status env `apps/api/.env`: `CORS_ORIGINS`, `SUPABASE_PUBLISHABLE_KEY`, `JWT_AUDIENCE`, dan `DATABASE_URL` (`pulih_runtime`) sudah beres dan API lokal bisa start; yang tersisa hanya `CONSENT_CURRENT_VERSIONS` (kosong, sehingga consent grant dibalas 503), `DIRECT_URL` masih memakai `*` mentah di password (perlu `%2A` jika CLI Prisma gagal parse), dan rotasi rahasia/password yang sempat ditempel di log sesi sebelum dipakai bersama/produksi.
- Farros: usul endpoint `GET /me/consent-versions` yang mengekspos versi aktif per purpose, atau konfirmasi bahwa peta statis di web memang cara resminya sampai versi dokumen ditetapkan (D-017). Tanpa salah satu, setiap perubahan versi jadi rilis web.
- Farros: akun uji dev pertama sudah dibuat (`uji.wbs19@pulih.test` / username `uji_wbs19` di Supabase dev; silakan dihapus lewat `DIRECT_URL` bila DB dev ingin dikosongkan lagi). Catatan penting: pengiriman email bawaan Supabase Free Tier (tanpa custom SMTP) terkena batas laju per jam (`429`) saat `/register` diuji — pertimbangkan custom SMTP atau menonaktifkan konfirmasi email di dev. Juga tinjau alur **post-verification bootstrap**: jika konfirmasi email Supabase aktif (`signUp` membalas tanpa sesi), `POST /me/bootstrap` belum pernah dipanggil saat daftar; ketika user terverifikasi lalu login via `/login`, `GET /me` membalas `403` (disatukan oleh `AuthGuard` bersama akun yang dilarang), sehingga perlu kode/respons yang membedakan "profil belum dibuat (`PROFILE_NOT_INITIALIZED`)" dari `403` agar web dapat mengarahkan user melengkapi profil tanpa mempercayai `user_metadata`.
- Farros: konfirmasi status WBS 1.6 (sheet menulis Selesai, UI-UX-Brief bagian 3 mendaftar 20 komponen, repo punya 14 primitif).
- Satria: review tampilan form auth dan `/pengaturan` terhadap frame 2.11.1 dan 2.11.2, lalu kirim `docs/design/tokens.md` dari WBS 1.4.