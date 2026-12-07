# WBS 6.2 — Laporan E2E Playwright P0

Tanggal: 7 Desember 2026
Branch: `dev-iqbal`
Acuan: `AGENTS 12.2` gerbang 6, `AGENTS 14`, `docs/release/wbs-7-1-production-readiness.md` gate 6.2, `TDD 11` (T06, T09, T12).

## Lingkungan

- Target: `https://dev.mulaipulih.my.id` (staging, hasil merge `develop` `dcf333f` untuk run pertama; `edba650` untuk run ulang 7 Desember).
- Peramban: Chromium headless 159.0.8154.6 (`@playwright/test` 1.65.2).
- Node lokal 26.12.0, Windows.
- `baseURL` diambil dari `PLAYWRIGHT_BASE_URL`, default staging.
- Tidak ada server lokal yang dijalankan. Ketiga URL publik diuji balas `200` sebelum run.

## Berkas

Baru:

- `apps/web/playwright.config.ts`
- `apps/web/e2e/helpers.ts`
- `apps/web/e2e/public.spec.ts`
- `apps/web/e2e/screening.spec.ts`
- `apps/web/e2e/auth.spec.ts`
- `apps/web/e2e/responsive.spec.ts`
- `apps/web/e2e/checkin.spec.ts` (bersesi, skip-guard)
- `apps/web/e2e/keuangan.spec.ts` (bersesi, skip-guard)

Diubah: `apps/web/package.json` (devDependency `@playwright/test` 1.65.2, skrip `test:e2e`), `pnpm-lock.yaml`.

## Perintah dan hasil nyata

```
pnpm --filter @pulih/web typecheck   -> exit 0
pnpm --filter @pulih/web lint        -> exit 0
pnpm --filter @pulih/web test        -> 67 berkas, 352 tes lulus
pnpm --filter @pulih/web build       -> exit 0 (setelah hapus apps/web/.next)
PLAYWRIGHT_BASE_URL=https://dev.mulaipulih.my.id \
  E2E_USER_EMAIL=... E2E_USER_PASSWORD=... \
  pnpm --filter @pulih/web test:e2e
                                     -> 30 lulus, 0 skip, 0 gagal, 40.5 detik
```

Akun E2E: `e2e.wbs62@pulih.test` (`username: e2e_wbs62`, role `USER`, consent `terms` + `privacy` `2026-11-30-v1` aktif), disiapkan Farros di `pulih-development`. Kata sandi tidak masuk repo.

## Yang dibuktikan spec anonim

| Spec | Bukti |
|---|---|
| `public.spec.ts` | Beranda tampil dengan heading "bukan taruhan". Jeda tercapai satu klik dari beranda lalu `h1` "Jeda Sejenak" terlihat (`AGENTS 9`: maksimal dua tindakan). `/bantuan` memakai headline rujukan resmi, menampilkan ringkasan Healing119, tidak memuat `24/7`, `24 jam`, atau `pertama di dunia`, dan setiap tautan `target="_blank"` punya `rel="noopener noreferrer"`. |
| `screening.spec.ts` | Refleksi anonim dijalankan sampai ringkasan, memuat "Tanpa skor klinis". Semua request `POST`/`PUT`/`PATCH` direkam; tidak ada yang menuju path `screening`, dan tidak ada body yang memuat nilai jawaban (`urge_pattern`, `rare`, `situational`). Bukti langsung `T06`/`T09` dan `AGENTS 9`. |
| `auth.spec.ts` | Anonim yang membuka `/dashboard`, `/keuangan`, `/check-in`, `/admin`, `/moderation` mendarat di `/login` dengan `sesi=kedaluwarsa` dan `lanjut` berupa path same-origin. |
| `responsive.spec.ts` | `/`, `/bantuan`, `/jeda`, `/skrining`, `/edukasi` tanpa overflow horizontal (`scrollWidth <= clientWidth + 1`) pada 360, 768, dan 1440 px. |

## Yang dibuktikan spec bersesi

Tujuh tes yang sebelumnya skip kini berjalan lawan staging dengan akun sintetis:

| Spec | Bukti |
|---|---|
| `auth.spec.ts` | Login lewat form asli membuka `/dashboard` dengan heading "Ringkasan Pemulihan"; tombol Keluar benar-benar mengakhiri sesi karena `/dashboard` kembali melempar ke `/login?sesi=kedaluwarsa`. |
| `auth.spec.ts` | User biasa ditolak di `/admin` dan `/moderation` dengan "Akses terbatas" (role `USER` tanpa admin/moderator). |
| `checkin.spec.ts` | `/check-in` menampilkan heading "Nyala · Check-in Harian", legend "Status kondisi hari ini", tombol "Tidak berjudi", dan tombol "Simpan". |
| `keuangan.spec.ts` | Tab `role="tab"` Catatan, Utang, dan Tujuan bisa dibuka satu per satu (`aria-selected="true"`), dan halaman menyatakan ledger "bukan saldo bank". |
| `responsive.spec.ts` | `/keuangan` tanpa overflow horizontal di 360, 768, dan 1440 px. |

Tidak ada tes yang menulis data: check-in hanya memeriksa form tampil, keuangan hanya membuka tab dan membaca teks.

**Gate 6.2 tertutup.** 30 tes P0 lulus penuh lawan staging tanpa skip.

## Jalankan ulang 7 Desember 2026 (consent privacy `2026-12-07-v2`)

Setelah `D-025` menaikkan versi privacy ke `2026-12-07-v2`, `CONSENT_CURRENT_VERSIONS` staging dinaikkan oleh Satria dan consent akun E2E diperbarui oleh Farros. Regresi penuh dijalankan ulang lawan staging dengan `develop` `edba650`:

```
pnpm --filter @pulih/web typecheck   -> exit 0
pnpm --filter @pulih/web lint        -> exit 0
pnpm --filter @pulih/web test        -> 69 berkas, 374 tes lulus
pnpm --filter @pulih/web build       -> exit 0
PLAYWRIGHT_BASE_URL=https://dev.mulaipulih.my.id \
  E2E_USER_EMAIL=... E2E_USER_PASSWORD=... \
  pnpm --filter @pulih/web test:e2e
                                     -> 39 lulus, 0 skip, 0 gagal, 50.7 detik
```

- Consent aktif akun E2E saat run: `terms 2026-11-30-v1`, `privacy 2026-12-07-v2`. `/me` dan `/finance/summary` balas `200`.
- Jumlah tes naik dari 30 ke 39 karena `responsive.spec.ts` kini juga menguji `/login`, `/register`, dan `/keuangan` di tiga lebar (`edba650` + PR #67).
- Tidak ada tes yang gagal sehingga tidak ada perbaikan selector baru.

## Perbaikan selector saat run bersesi

Run pertama dengan kredensial menghasilkan 29 lulus dan 1 gagal. Penyebabnya selector spec, bukan aplikasi: `getByRole("heading", { name: /Nyala/ })` cocok ke tiga heading sekaligus ("Nyala · Check-in Harian", "Kalender Nyala", "Milestone Nyala") sehingga Playwright strict mode menolak. Selector dipersempit ke `/Check-in Harian/`, lalu run ulang 30/30 lulus.

## Privasi

`screenshot`, `video`, dan `trace` diset `off`. Halaman yang diuji memuat jawaban refleksi dan catatan keuangan privat, dan trace Playwright akan memutar ulang isi itu ke disk. Tidak ada tangkapan layar staging yang disimpan atau ditempel ke PR.

## Catatan

- `apps/web/Dockerfile` menyalin `apps/web` penuh lalu memasang devDeps di tahap builder, jadi `@playwright/test` dan `playwright-core` ikut terpasang di image builder Linux. Tidak masuk runtime karena `output: "standalone"`. Ini area `infra` (Satria); `.dockerignore` tidak diubah di PR ini.
- Playwright tidak jalan di CI. Root `pnpm test:e2e` tetap milik API (`--filter @pulih/api`). Menambah job Playwright adalah pekerjaan `infra` dan tidak termasuk gate submission.
- `workers: 1`, `retries: 0`, `forbidOnly: true`: mutasi data staging tidak boleh balapan, dan kegagalan flaky harus terlihat di laporan, bukan disembunyikan.
