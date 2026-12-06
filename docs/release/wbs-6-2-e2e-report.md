# WBS 6.2 — Laporan E2E Playwright P0

Tanggal: 7 Desember 2026
Branch: `dev-iqbal`
Acuan: `AGENTS 12.2` gerbang 6, `AGENTS 14`, `docs/release/wbs-7-1-production-readiness.md` gate 6.2, `TDD 11` (T06, T09, T12).

## Lingkungan

- Target: `https://dev.mulaipulih.my.id` (staging, hasil merge `develop` `dcf333f`).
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
PLAYWRIGHT_BASE_URL=https://dev.mulaipulih.my.id pnpm --filter @pulih/web test:e2e
                                     -> 23 lulus, 7 skip, 0 gagal, 19.0 detik
```

## Yang dibuktikan spec anonim

| Spec | Bukti |
|---|---|
| `public.spec.ts` | Beranda tampil dengan heading "bukan taruhan". Jeda tercapai satu klik dari beranda lalu `h1` "Jeda Sejenak" terlihat (`AGENTS 9`: maksimal dua tindakan). `/bantuan` memakai headline rujukan resmi, menampilkan ringkasan Healing119, tidak memuat `24/7`, `24 jam`, atau `pertama di dunia`, dan setiap tautan `target="_blank"` punya `rel="noopener noreferrer"`. |
| `screening.spec.ts` | Refleksi anonim dijalankan sampai ringkasan, memuat "Tanpa skor klinis". Semua request `POST`/`PUT`/`PATCH` direkam; tidak ada yang menuju path `screening`, dan tidak ada body yang memuat nilai jawaban (`urge_pattern`, `rare`, `situational`). Bukti langsung `T06`/`T09` dan `AGENTS 9`. |
| `auth.spec.ts` | Anonim yang membuka `/dashboard`, `/keuangan`, `/check-in`, `/admin`, `/moderation` mendarat di `/login` dengan `sesi=kedaluwarsa` dan `lanjut` berupa path same-origin. |
| `responsive.spec.ts` | `/`, `/bantuan`, `/jeda`, `/skrining`, `/edukasi` tanpa overflow horizontal (`scrollWidth <= clientWidth + 1`) pada 360, 768, dan 1440 px. |

## Yang di-skip

7 tes skip karena tidak ada akun E2E (`E2E_USER_EMAIL` dan `E2E_USER_PASSWORD` kosong):

- `auth.spec.ts`: login/logout lewat form, penolakan user biasa di `/admin` dan `/moderation`.
- `checkin.spec.ts`: form check-in tampil dengan dua streak terpisah.
- `keuangan.spec.ts`: tab Catatan, Utang, Tujuan dapat dibuka.
- `responsive.spec.ts`: `/keuangan` pada 360, 768, 1440 px.

Skip-guard sengaja eksplisit: `test.skip(!hasE2ECredentials(), "<alasan>")`, jadi run di mesin tanpa kredensial tetap hijau dan laporan menyebut jumlah skip, bukan mengaku lulus.

**Gate 6.2 belum tertutup penuh.** Enam alur P0 bersesi belum diuji end-to-end. Perlu akun sintetis staging (`E2E_USER_EMAIL`, `E2E_USER_PASSWORD`) dari Farros, lalu jalankan ulang perintah yang sama. Akun uji dev `uji.wbs19@pulih.test` tidak dipakai karena disisakan untuk seeding UAT 6.3.

## Privasi

`screenshot`, `video`, dan `trace` diset `off`. Halaman yang diuji memuat jawaban refleksi dan catatan keuangan privat, dan trace Playwright akan memutar ulang isi itu ke disk. Tidak ada tangkapan layar staging yang disimpan atau ditempel ke PR.

## Catatan

- `apps/web/Dockerfile` menyalin `apps/web` penuh lalu memasang devDeps di tahap builder, jadi `@playwright/test` dan `playwright-core` ikut terpasang di image builder Linux. Tidak masuk runtime karena `output: "standalone"`. Ini area `infra` (Satria); `.dockerignore` tidak diubah di PR ini.
- Playwright tidak jalan di CI. Root `pnpm test:e2e` tetap milik API (`--filter @pulih/api`). Menambah job Playwright adalah pekerjaan `infra` dan tidak termasuk gate submission.
- `workers: 1`, `retries: 0`, `forbidOnly: true`: mutasi data staging tidak boleh balapan, dan kegagalan flaky harus terlihat di laporan, bukan disembunyikan.
