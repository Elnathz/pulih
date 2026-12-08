# Aset Visual Pulih

Semua aset di bawah disediakan tim. Tidak ada aset berlisensi tidak jelas,
tidak ada template, dan tidak ada foto stok. Rujukan frame: file Figma
`W1G618brdZXX1Z6Gi2tMkI`.

## Merek

| Berkas | Isi | Sumber | Lisensi / pemilik |
|---|---|---|---|
| `apps/web/public/brand/pulih-mark.svg` | Mark "Jeda & Napas": ubin Forest Green, dua batang jeda, garis napas | Figma `385:282` (Konsep 2) | Dibuat tim, milik Pulih |
| `apps/web/public/brand/pulih-mark.png` | Ekspor PNG (40x40 transparan) dari `pulih-mark.svg` untuk footer email transaksional (Gmail memblokir SVG) | Turunan langsung Figma `385:282` / `399:16` | Dibuat tim, milik Pulih |
| `apps/web/public/brand/pulih-mark-inverse.svg` | Varian untuk permukaan gelap: ubin terang, batang hijau | Figma `385:282` | Dibuat tim, milik Pulih |
| `apps/web/public/brand/pulih-mark-inverse.png` | Ekspor PNG (40x40 transparan) dari `pulih-mark-inverse.svg` untuk header email transaksional | Turunan langsung Figma `385:282` / `399:3` | Dibuat tim, milik Pulih |
| `apps/web/public/brand/pulih-mark-mono.svg` | Varian monokrom untuk cetak atau latar campuran | Figma `385:282` | Dibuat tim, milik Pulih |
| `apps/web/public/brand/pulih-mark-mono.png` | Ekspor PNG (40x40 transparan) dari `pulih-mark-mono.svg` | Turunan langsung Figma `385:282` | Dibuat tim, milik Pulih |
| `apps/web/src/app/icon.svg` | Favicon, turunan mark 32px | Figma `385:282` | Dibuat tim, milik Pulih |

Mark juga digambar inline di `apps/web/src/components/shared/pulih-mark.tsx`
memakai token semantik, supaya header dan footer tidak bergantung pada permintaan
gambar tambahan. Varian `solid` dipakai di header, `inverse` di footer hijau.

## Merek pihak ketiga

| Berkas | Isi | Sumber | Lisensi / pemilik |
|---|---|---|---|
| `apps/web/src/components/shared/google-mark.tsx` | Glif "G" 4 warna untuk tombol "Lanjutkan dengan Google" | Google Identity, panduan merek "Sign in with Google" | Merek Google, dipakai sesuai panduan Google; bukan milik Pulih |

Glif Google digambar inline (bukan berkas aset) dan hanya muncul di
`GoogleAuthButton` sebagai dekorasi `aria-hidden`, supaya nama tombol tetap
terbaca dari teks labelnya. Warna 4 komponen glif adalah warna merek Google yang
tetap, bukan token tema Pulih.

## Ilustrasi

| Berkas | Isi | Sumber | Lisensi / pemilik |
|---|---|---|---|
| `apps/web/public/illustrations/app-screen.png` | Tangkapan layar aplikasi demo (Nyala, Jeda, keuangan) untuk mockup ponsel hero | Figma `362:728`, diekspor tim pada 3x (900x1920) | Dibuat tim, milik Pulih |

Mockup dipakai sebagai gambar dekoratif di hero beranda dengan teks alternatif
yang menjelaskan isinya. Isinya data sintetis, bukan data pengguna nyata. Bingkai
ponsel (bezel, notch, tombol samping) digambar di kode pada
`apps/web/src/features/public/hero-device.tsx`, tidak ikut di dalam berkas PNG.

Cover kartu artikel digambar di kode pada
`apps/web/src/features/education/article-card.tsx` memakai token: gradien
`secondary`→`accent` dengan cincin napas dan satu garis aksen terakota, tanpa
berkas gambar dan tanpa teks di dalamnya.

## Tipografi

| Keluarga | Berkas | Lisensi |
|---|---|---|
| Plus Jakarta Sans | dimuat `next/font/google` | SIL Open Font License 1.1 |

## Ikon

Ikon antarmuka memakai [Lucide](https://lucide.dev) lewat paket
`lucide-react` (lisensi ISC). Ikon tidak disalin sebagai berkas lepas.

## Catatan

- Tidak ada foto artikel dari Figma yang dipakai. Gambar pada frame Edukasi
  belum jelas lisensinya, jadi kartu artikel memakai cover token di dalam kode
  sebagai placeholder sampai aset berlisensi tersedia.
- Kepemilikan dan lisensi akhir aset merek menunggu konfirmasi Satria sebelum
  rilis (AGENTS 8.3 dan 17).
