# Handoff: Iqbal

Pemilik: Iqbal (Frontend Engineer). Branch kerja: `dev-iqbal`.
Hanya Iqbal dan agennya yang menulis berkas ini. Aturan ada di AGENTS.md bagian 12.

Terakhir diperbarui: 30 Nov 2026

## Status terakhir

- WBS 1.6 (Checklist 1.6.1 dan 1.6.2) **Selesai** dan sudah masuk `dev-iqbal` lewat PR #6 (`69aa094`) dan PR #7 (`127f21a`), keduanya sudah merge.
- WBS 1.9 (Login, registrasi, profil, consent, session UI) **Berjalan**.
  - Primitif di `apps/web/src/components/ui/`: `select`, `checkbox`, `field-message`, `form-field`, `dialog`, `sheet`, `tabs`, `alert`, `badge`, `button`, `card`, `input`, `separator`, `skeleton`.
  - Fitur di `apps/web/src/features/auth/`: `schema.ts` (Zod), `field-errors.ts`, `login-form`, `register-form`, `password-reset-form`, `reset-password-form`, `profile-form`, `consent-panel`, `confirm-dialog`, `settings-tabs`, `auth-backend-notice`, `api-error-notice`, `session-controls`, `session-expired-notice`, `session-expired-slot`.
  - Halaman: `/login`, `/register`, `/lupa-password`, `/verifikasi-email`, `/atur-ulang-password` di grup `(auth)`; `/pengaturan` di grup `(user)` memakai tabs Profil / Persetujuan / Data saya.
  - Dependensi baru: `react-hook-form`, `zod`, `@hookform/resolvers`.
  - Tes: 66 lulus di 15 berkas. Diverifikasi 30 Nov 2026 lewat `pnpm --filter @pulih/web test`.
  - WBS 1.9 di sheet ada di `Berjalan` (WBS F13, Checklist J39/K39), catatan masih lokal.
- **Audit aksesibilitas 1.9 (30 Nov)**. Enam cacat diperbaiki, empat tes baru ditambah.
  - Switch consent: `data-state` dipindah ke track dan knob memakai `group-data-[state=on]:translate-x-5`. Sebelumnya knob tidak pernah bergeser karena varian dipasang pada elemen yang tidak membawa `data-state`.
  - Target sentuh switch naik dari 24px ke 44px; tombol tutup `dialog.tsx` dari 36px ke 44px.
  - `aria-describedby` kini mempertahankan hint saat error muncul (`register-form`, `profile-form`).
  - `AlertDescription` mewarisi warna induk, jadi isi alert destructive tidak lagi abu di dalam judul merah.
  - `autoFocus` dihapus dari `/login` dan `/register` supaya tidak memicu lompatan gulir di 360px.
  - `field-errors.ts` baru: `applyFieldErrors` memetakan `error.fields` ke react-hook-form dengan allowlist nama field dan batas panjang pesan.
- **Bug build ditemukan dan diperbaiki**: `crypto.randomUUID()` dipanggil saat render di `consent-panel.tsx` sehingga `next build` gagal di prerender `/pengaturan`. `consentId` sekarang `string | null`, UUID dibuat di handler `grant`.

## Yang sengaja belum dikerjakan di 1.9

- Tidak ada panggilan jaringan. Setiap form valid menampilkan `AuthBackendNotice` yang menyebut WBS 1.8, bukan pura-pura berhasil (AGENTS 9).
- `CONSENT_VERSIONS` masih seluruhnya `null`. Nilai final dan teks Ketentuan/Privasi menunggu Farros.
- Tidak ada Klien Supabase, session hook, atau route guard klien. Guard tetap di backend.
- Warna masih token netral WBS 1.6. Palet final menunggu `docs/design/tokens.md` dari Satria (WBS 1.4) dan frame auth 2.11.2.
- Kontras `--input` (`#d4d4d4` pada `#ffffff`, sekitar 1.5:1) masih di bawah 3:1 WCAG 1.4.11. Ditunda menunggu token Satria, keputusan pemilik 30 Nov.
- Skip link dan `id="konten"` pada landmark `main` ditunda ke WBS 2.2, keputusan pemilik 30 Nov.

## Langkah berikutnya

1. Setelah WBS 1.8 merge dan env Supabase terisi: ganti `ponytail:` stub di `features/auth/*` dengan panggilan Supabase Auth dan `POST /me/bootstrap`, `POST /me/consents`, `PATCH /me`, memakai `applyFieldErrors` untuk galat per field.
2. Setelah token Satria disetujui: ganti `globals.css` ke palet final, lalu cek ulang kontras di ketiga breakpoint.
3. Setelah sesi nyata ada: tombol Keluar di `session-controls.tsx` dan `queryClient.clear()` saat logout.

## Blocker

- Integrasi nyata 1.9 menunggu: `NEXT_PUBLIC_SUPABASE_URL` dan `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` di `apps/web/.env.local` (masih kosong), `@supabase/supabase-js` belum terpasang, akun demo belum ada, `CONSENT_CURRENT_VERSIONS` kosong sehingga consent grant dibalas 503, dan `packages/contracts/src/generated.ts` baru ada di PR #8.
- Token dan frame auth menunggu Satria (WBS 1.4 dan 2.11.2).

## Butuh dari anggota lain

- Farros: keputusan apakah `POST /me/consents` mewajibkan header `Idempotency-Key` (TDD 6.2) atau cukup `consentId` (D-020), lalu dicatat di `docs/decisions.md`. Juga `error.fields` di exception filter, versi consent final, akun demo, dan konfirmasi status WBS 1.6 (sheet menulis Selesai, UI-UX-Brief bagian 3 mendaftar 20 komponen, repo punya 14 primitif).
- Farros, temuan terbuka untuk WBS 2.10: `apps/web` tidak punya `middleware.ts` dan `(user)/layout.tsx` tidak punya gerbang auth, jadi `/dashboard` membalas 200 tanpa login dan `AppShell role="user"` di-hardcode. Belum membocorkan data karena masih `MOCK_USER_PROFILE`, tetapi menjadi kebocoran saat 2.10 menyambungkan data nyata dan melanggar F00 AC "User A tidak bisa membaca data user B".
- Satria: review tampilan form auth dan `/pengaturan` terhadap frame 2.11.1 dan 2.11.2, lalu kirim `docs/design/tokens.md` dari WBS 1.4.