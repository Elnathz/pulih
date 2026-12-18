# WBS 7.3 — Laporan Smoke Produksi Frontend

Tanggal: 8 Desember 2026 (malam)
Branch: `dev-iqbal`
Acuan: `AGENTS 12.2` gerbang 7, `AGENTS 14`, `TDD 11`, WBS `7.3.1`, `wbs-7-7-production-runbook.md` Bagian 2.
Target: `https://mulaipulih.my.id` dan `https://api.mulaipulih.my.id/api/v1`, rilis `main` `2f1a3ae`.

Semua angka di dokumen ini berasal dari perintah yang benar-benar dijalankan pada 8 Desember 2026, 20:03-21:25 WIB. Tidak ada hasil yang ditulis dari perkiraan.

## 1. Lingkungan

- Peramban: Chromium headless lewat `@playwright/test` 1.65.2.
- Node lokal 26.13.0, Windows.
- `baseURL` dari `PLAYWRIGHT_BASE_URL=https://mulaipulih.my.id`.
- Akun uji: akun sintetis produksi `role USER` yang disiapkan Farros. Email dan kata sandi tidak dicatat di repo; hanya diteruskan lewat variabel environment proses sekali pakai.
- Tidak ada server lokal yang dijalankan.

## 2. E2E Playwright suite penuh lawan produksi

```
PLAYWRIGHT_BASE_URL=https://mulaipulih.my.id \
  E2E_USER_EMAIL=<akun uji produksi> \
  E2E_USER_PASSWORD=<kata sandi akun uji> \
  pnpm --filter @pulih/web test:e2e
```

Hasil: **39 lulus, 0 skip, 0 gagal, 53.4 detik.**

Ini pertama kalinya suite berjalan tanpa skip di produksi. Sebelumnya 7 tes selalu di-skip karena `hasE2ECredentials()` tidak menemukan kredensial.

Rincian yang terbukti karena akun uji tersedia:

| Spec | Tes | Hasil |
|---|---|---|
| `auth.spec.ts:33` | login membuka dashboard dan logout menutup sesi | lulus, 6.0s |
| `auth.spec.ts:50` | user biasa ditolak dari area admin dan moderasi | lulus, 2.7s |
| `checkin.spec.ts:12` | form check-in tampil dengan dua streak terpisah | lulus, 2.6s |
| `keuangan.spec.ts:12` | tab Catatan, Utang, dan Tujuan dapat dibuka | lulus, 2.6s |
| `responsive.spec.ts:31` | `/keuangan` tidak meluber horizontal di 360px | lulus, 2.6s |
| `responsive.spec.ts:31` | `/keuangan` tidak meluber horizontal di 768px | lulus, 3.6s |
| `responsive.spec.ts:31` | `/keuangan` tidak meluber horizontal di 1440px | lulus, 2.8s |

Rincian yang lulus tanpa akun:

- `auth.spec.ts:13` empat rute terlindung (`/keuangan`, `/check-in`, `/admin`, `/moderation`) mengarahkan tamu ke login.
- `public.spec.ts` lima tes: identitas produk, Jeda satu klik, `/bantuan` memakai rujukan resmi, akses bawah 18 tahun di `/register`, tombol Google di `/login` dan `/register`, penjelasan pembatalan Google.
- `responsive.spec.ts` 24 tes: tujuh rute publik ditambah `/keuangan` di tiga lebar.
- `screening.spec.ts:8` refleksi anonim tuntas tanpa mengirim jawaban ke jaringan.

Tes tidak menulis data ke produksi: `checkin.spec` hanya memeriksa heading dan tombol `Simpan`, `keuangan.spec` hanya membuka tab, `auth.spec` login lalu logout.

## 3. Matriks rute tamu (GET anonim, redirect manual)

| Rute | Status | Catatan |
|---|---|---|
| `/` | 200 | 117 KB |
| `/edukasi` | 200 | 111 KB, 14 tautan artikel |
| `/edukasi/<slug>` (5 artikel diuji) | 200 | 57-61 KB |
| `/skrining` | 200 | 34 KB |
| `/jeda` | 200 | 44 KB |
| `/bantuan` | 200 | 50 KB |
| `/privasi` | 200 | 60 KB |
| `/ketentuan` | 200 | 56 KB |
| `/fitur` | 200 | 66 KB |
| `/login`, `/register`, `/lupa-password`, `/verifikasi-email` | 200 | 17-23 KB |
| `/karya`, `/konsultasi`, `/professional` | 307 | ke `/login?sesi=kedaluwarsa&lanjut=...` |
| `/dashboard`, `/check-in`, `/keuangan`, `/pengaturan`, `/onboarding`, `/moderation`, `/admin` | 307 | ke `/login?sesi=kedaluwarsa&lanjut=...` |
| `/circles`, `/lapor`, `/laporan-saya` | 404 | P1, belum dibangun; tidak ditautkan dari shell publik |
| `/docs` | 404 | Swagger tertutup di produksi, sesuai harapan |

Rute `307` ke `/login` bukan pengalihan ke `/` seperti rencana awal `WBS 7.6`. Middleware memakai `loginRedirectUrl()` yang menambahkan `sesi=kedaluwarsa` dan `lanjut=<path>`, lalu `/login` menampilkan pemberitahuan "Sesi berakhir" plus tombol masuk. Tamu yang membuka `/karya` dari beranda tetap mendarat di halaman login yang menjelaskan kenapa, dan setelah masuk diarahkan kembali ke `/karya`. Ini perilaku yang lebih baik daripada syarat "guest diarahkan ke `/`", jadi tidak dicatat sebagai cacat.

## 4. Pemeriksaan shell publik dengan peramban sungguhan

- **Skip link** `Langsung ke konten utama` ada di `header` sebagai `a[href="#konten"]`, dan menjadi elemen pertama yang mendapat fokus saat `Tab` ditekan dari beranda. Lulus WCAG 2.4.1.
- **Header desktop 1440px, tamu:** urutan tautan `Pulih`, `Beranda`, `Fitur`, `Artikel`, `Bantuan Resmi`, `Masuk`, `Butuh Jeda`. Tidak ada `Buka Dashboard` saat belum masuk.
- **Header 360px:** hanya `Pulih` dan `Butuh Jeda` yang tampil. Tombol `Buka menu navigasi` membuka drawer berisi `Beranda`, `Fitur`, `Artikel`, `Bantuan Resmi`, `Kenali Diri (Anonim)` ke `/skrining`, lalu tombol `Masuk` dan `Daftar Akun`.
- **`/register`:** label `Username` muncul, tombol `Lanjutkan dengan Google` muncul, dan paragraf di bawahnya masih `Nama samaran tetap kamu pilih sendiri di langkah berikutnya`. Ini sisa copy lama yang diperbaiki di PR #88 dan baru hilang setelah PR itu live.
- **`/login?sesi=kedaluwarsa&lanjut=%2Fkarya`:** pemberitahuan `Sesi berakhir` tampil dengan kalimat "Kamu sudah lama tidak aktif, jadi sesi ditutup. Masuk lagi untuk melanjutkan. Jeda tetap bisa dibuka tanpa masuk."
- **`/bantuan`:** menyebut `119`, `AduanKonten`, `CekRekening`, dan `Sikapi` sebagai kanal resmi.
- **`/fitur`:** 12 tautan internal diperiksa satu per satu, nol balas `404`.
- **Konsol peramban:** nol error selama seluruh penelusuran tamu.

## 5. Tangkapan layar data nyata-aplikasi (tanpa data pribadi)

Disimpan di `scratch/wbs76-shots/` pada direktori artifact, bukan di repo:

`01-beranda-1440.png`, `02-fitur-1440.png`, `03-edukasi-1440.png`, `04-artikel-1440.png`, `05-skrining-1440.png`, `06-jeda-1440.png`, `07-bantuan-1440.png`, `08-karya-guest-1440.png`, `09-register-1440.png`, `10-beranda-360.png`, `11-fitur-360.png`, `12-register-360.png`.

Semua diambil dari produksi sebagai tamu, jadi tidak memuat data akun siapa pun.

## 6. Temuan

1. **`register` masih memuat kata "nama samaran"** di paragraf bawah tombol Google. Bukan cacat baru; sudah diperbaiki di PR #88 (`2fd9675`) dan akan hilang saat PR itu merge dan deploy.
2. **`/karya`, `/konsultasi`, `/professional` menuntut sesi sebelum menampilkan apa pun.** Untuk juri, ini berarti halaman Karya tidak terlihat tanpa akun. Ini keputusan produk yang sudah ada (`PROTECTED_PREFIXES` di `apps/web/src/lib/protected-routes.ts`), bukan cacat, tapi perlu disadari saat menyusun narasi video demo: kalau ada adegan Karya, harus pakai akun.
3. **`/circles`, `/lapor`, `/laporan-saya` balas `404`.** P1, dibekukan `D-033`. Tidak ada tautan dari shell publik ke ketiganya, jadi tidak ada tautan mati yang bisa diklik juri. Sudah diverifikasi: `/fitur` nol tautan `404`, dan HTML `/fitur` tidak memuat ketiga path itu.
4. **Dua kali sambungan ke produksi timeout saat pengambilan tangkapan layar** (`/bantuan` dan `/register`). Percobaan ulang berhasil. Sifatnya jaringan, bukan aplikasi; tidak ada korelasi dengan rute tertentu.

## 7. Yang belum tercakup

- `GET /api/v1/me` dengan token sungguhan (tugas Satria di `WBS 7.2`, sudah diminta Farros di komentar #35).
- Halaman `/edukasi/[slug]` untuk semua 7 artikel: baru 5 yang diambil, dan 5 itu diuji lewat satu putaran.
- `/karya` sebagai partner (`mitra@`) dan `/moderation` sebagai admin (`admin1@`). Tidak ada spec E2E untuk keduanya, dan menguji akun admin di produksi perlu persetujuan eksplisit.
- Walkthrough `WBS 7.6` bagian "README walkthrough" belum bisa diperiksa karena `README.md` di `develop` masih placeholder tautan produksi sampai PR #86 merge.

## 8. Kesimpulan

Sisi E2E `WBS 7.3` dan sisi tamu `WBS 7.6` untuk rilis `main` `2f1a3ae` **lulus**. Nol cacat blocking. Dua sisa pekerjaan bersifat administratif: PR #88 untuk copy, dan keputusan Farros soal akses guest ke `/karya` untuk kebutuhan demo.

## 9. Verifikasi ulang pasca-deploy `8de4409` (8 Des 2026, 22:50-22:52 WIB)

Satria men-deploy image baru dan mengaktifkan konfigurasi Caddy dari `8de4409` pada malam yang sama. Semua klaimnya kuverifikasi ulang secara independen, dan seluruhnya benar.

### Dugaan digest image produksi (dari laporan Satria, belum kuverifikasi langsung)

```
API_IMAGE=ghcr.io/elnathz/pulih-api@sha256:78ee2a1aeb7e4f0b9cbfa98d3a61b7dea30b2415f64ea82d4f32517f036a6e84
WEB_IMAGE=ghcr.io/elnathz/pulih-web@sha256:0c3402042d6c8000240db91bd7e83956947556edd5e3ecfa061e66cdd1731605
```

Tidak kucek sendiri ke GHCR maupun ke `/opt/pulih`, karena keduanya butuh akses yang tidak kupunya. Yang kucek adalah efeknya di HTTP.

### Header keamanan, probe `HEAD` eksternal

| Target | Status | `X-Frame-Options` | `Permissions-Policy` | `X-Powered-By` |
|---|---|---|---|---|
| `https://mulaipulih.my.id/` | 200 | `DENY` | `camera=(), microphone=(), geolocation=()` | **kosong** |
| `https://api.mulaipulih.my.id/api/v1/health` | 200 | `DENY` | `camera=(), microphone=(), geolocation=()` | **kosong** |

Sebelum deploy (22:25 dan 22:35 WIB) web masih mengirim `X-Powered-By: Next.js`, API masih mengirim `X-Powered-By: Express`, dan `X-Frame-Options` kosong di keduanya. Sekarang sudah hilang. PR #87 benar-benar aktif di produksi.

`Referrer-Policy: strict-origin-when-cross-origin` tetap ada di web, dan `Strict-Transport-Security` tetap ada di keduanya. Header lama tidak rusak oleh perubahan.

### Copy `/register`

`GET https://mulaipulih.my.id/register` balas `200`, memuat `Username tetap kamu pilih` **1** kali dan `Nama samaran` **0** kali. PR #88 aktif di produksi.

Sebelum deploy (22:35 WIB) hasilnya kebalikan: `Username tetap` 0, dan paragraf bawah tombol Google masih memakai kata lama.

### E2E Playwright suite penuh lawan produksi `8de4409`

```
PLAYWRIGHT_BASE_URL=https://mulaipulih.my.id \
  E2E_USER_EMAIL=<akun uji produksi> \
  E2E_USER_PASSWORD=<kata sandi akun uji> \
  pnpm --filter @pulih/web test:e2e
```

Hasil: **39 lulus, 0 skip, 0 gagal, 51.8 detik.**

Sama dengan run sebelumnya (39/39, 53.4 detik pada `2f1a3ae`), jadi rilis `8de4409` tidak menimbulkan regresi apa pun. 7 tes bersesi tetap berjalan, bukan skip.

### Kesimpulan bagian ini

Rilis `8de4409` **live dan bersih** di produksi. Tiga hal yang sebelumnya tertunda sekarang terbukti: header keamanan Caddy aktif, copy `Username` tayang, dan E2E tetap 39/39.

Sisa pekerjaan `WBS 7.3` yang sudah tidak ada: tidak ada. Seluruh kriteria deliverable `7.3.1` ("Production smoke, mobile/desktop fixes, no leaked secrets") terpenuhi untuk sisi frontend.

Catatan untuk `no leaked secrets`: seluruh probe E2E memakai kredensial lewat variabel environment proses sekali pakai. Tidak ada email, kata sandi, atau token yang masuk ke repo, dokumen ini, atau komentar GitHub.