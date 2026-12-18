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
| `apps/web/public/illustrations/karya-seed-copydesk.webp` | Sampul Periksa Ejaan Artikel Edukasi, meja dengan naskah dan tanda koreksi | ImageGen, diarahkan untuk Pulih | Ilustrasi sintetis untuk Pulih |
| `apps/web/public/illustrations/karya-seed-library.webp` | Sampul Buat Daftar Bacaan Perpustakaan, tumpukan buku di meja ruang baca | ImageGen, diarahkan untuk Pulih | Ilustrasi sintetis untuk Pulih |
| `apps/web/public/illustrations/karya-seed-{copydesk,dashboard,energy,library,schedule}-photo.webp` | Lima sampul editorial untuk pekerjaan Karya. Penyuntingan naskah, dashboard, panduan hemat energi, daftar bacaan, dan jadwal kegiatan | ImageGen, foto editorial sintetis dengan arahan latar kerja Indonesia, cahaya alami, dan palet Pulih | Aset sintetis untuk Pulih. Orang di dalam gambar adalah karakter sintetis |
| `apps/web/public/illustrations/professional-calendar.webp` | Kalender meja dan buku catatan untuk Workspace Profesional | ImageGen, diarahkan untuk Pulih | Ilustrasi sintetis untuk Pulih |
| `apps/web/public/illustrations/partner-workspace.webp` | Map pekerjaan untuk pembuka Mitra Karya | ImageGen, diarahkan untuk Pulih | Ilustrasi sintetis untuk Pulih |
| `apps/web/public/illustrations/app-screen.png` | Tangkapan layar sintetis tampilan mobile Beranda Pulih terbaru (`1560x3328` PNG Ultra-HD skala mobile `390px` × 4: sapaan `@raka`, filter 7/30/60/90 hari, kartu hero dengan maskot tenang Pulih, riwayat Nyala 7 hari warna solid, 4 kartu sorotan metrik, dan navigasi bawah) untuk fallback 2D serta bingkai 1 pratinjau ponsel 3D hero | Dirender lokal dari token & tata letak mobile `/dashboard` Pulih terbaru memakai data demo sintetis (tanpa data pengguna nyata) | Dibuat tim, milik Pulih |
| `docs/design/pulih-landing-preview.jpg` | Tangkapan halaman depan Pulih versi uji untuk README, menampilkan menu Lapor Judol dan pratinjau ponsel | Diambil dari [halaman depan versi uji](https://dev.mulaipulih.my.id/) pada 18 Desember 2026, desktop 1440 × 1020 dengan data sintetis bawaan | Tangkapan karya tim, milik Pulih |
| `docs/design/pulih-beranda-ponsel.jpg` | Tangkapan layar Beranda pengguna di ponsel dengan navigasi bawah terbaru (780 × 1880 JPEG) | Komponen Beranda asli dari `develop` pada `e08a4f6`, dirender di Chrome pada lebar 390 px dengan data uji sintetis | Tangkapan karya tim, milik Pulih |
| `apps/web/public/illustrations/app-screen-2.jpg` | Bingkai 2 tangkapan layar sintetis tampilan mobile Beranda Pulih (`1560x3328` JPEG Ultra-HD skala mobile `390px` × 4: Langkah hari ini, Rujukan bantuan resmi, dan pratinjau Karya) untuk transisi gulir berbasis scroll pengguna pada layar ponsel 3D hero tanpa autoplay | Dirender lokal dari token & tata letak mobile `/dashboard` Pulih terbaru memakai data demo sintetis (tanpa data pengguna nyata) | Dibuat tim, milik Pulih |
| `apps/web/public/illustrations/edukasi-kanal-bantuan-profesional.webp` | Cover editorial artikel `mengenali-kanal-bantuan-dan-kapan-menghubungi-profesional` (`dukungan`, 1376x768 WebP, dua cangkir teh terakota hangat dan teko keramik di atas meja kayu ruang tenang dekat jendela) | Dibuat tim (Satria) memakai generator gambar sintetis dengan arahan palet Pulih (Issue #70) | Aset sintetis buatan tim, milik Pulih (tanpa orang/wajah/watermark/simbol judi) |
| `apps/web/public/illustrations/edukasi-menata-ulang-cicilan.webp` | Cover editorial artikel `menata-ulang-cicilan-tanpa-menambah-utang` (`pemulihan`, 1376x768 WebP, meja kayu dengan buku catatan kosong, kalkulator meja polos, pena hijau, lipatan kertas catatan, dan tatakan terakota) | Dibuat tim (Satria) memakai generator gambar sintetis dengan arahan palet Pulih (Issue #70) | Aset sintetis buatan tim, milik Pulih (tanpa uang tunai/orang/wajah/watermark/simbol judi) |
| `apps/web/public/illustrations/edukasi-menghadapi-kekambuhan.webp` | Cover editorial artikel `menghadapi-kekambuhan-tanpa-rasa-bersalah` (`pemulihan`, 1376x768 WebP, tunas hijau dalam pot terakota di samping jurnal terbuka dan pena hijau) | Dibuat tim (Satria) memakai generator gambar sintetis dengan arahan palet Pulih (Issue #70) | Aset sintetis buatan tim, milik Pulih (tanpa orang/wajah/watermark/simbol judi) |
| `apps/web/public/illustrations/edukasi-mengenali-pemicu-pengalihan.webp` | Cover editorial artikel `mengenali-pemicu-rawan-dan-pengalihan` (`kenali-judol`, 1376x768 WebP, tangan meletakkan ponsel telungkup sambil mengambil cangkir teh hangat di atas meja kayu) | Dibuat tim (Satria) memakai generator gambar sintetis dengan arahan palet Pulih (Issue #70) | Aset sintetis buatan tim, milik Pulih (tanpa wajah/watermark/simbol judi) |
| `apps/web/public/illustrations/edukasi-kanal-bantuan-pelaporan-resmi.webp` | Cover editorial artikel `kanal-bantuan-resmi-dan-pelaporan-judi-online` (`dukungan`, 1376x768 WebP, tangan di atas laptop meja kerja tenang dengan tanaman pot terakota dan cangkir) | Dibuat tim (Satria) memakai generator gambar sintetis dengan arahan palet Pulih (Issue #70) | Aset sintetis buatan tim, milik Pulih (tanpa wajah/watermark/simbol judi) |
| `apps/web/public/illustrations/edukasi-cara-kerja-judi-online.webp` | Cover editorial artikel `memahami-pola-candu-judi-online` (`kenali-judol`, 1376x768 WebP, ponsel berlayar gelap, prisma kaca jernih, dan tali di atas meja kayu) | Dibuat tim (Satria) memakai generator gambar sintetis dengan arahan palet Pulih (Issue #70) | Aset sintetis buatan tim, milik Pulih (tanpa orang/wajah/watermark/simbol judi) |
| `apps/web/public/illustrations/edukasi-memberi-jeda-saat-dorongan.webp` | Cover editorial artikel `langkah-praktis-saat-dorongan-muncul` (`pemulihan`, 1376x768 WebP, kursi rotan tenang di dekat jendela berbalut tirai tipis dengan cangkir terakota hangat, ponsel telungkup, dan tanaman monstera) | Dibuat tim (Satria) memakai generator gambar sintetis dengan arahan palet Pulih (Issue #70) | Aset sintetis buatan tim, milik Pulih (tanpa orang/wajah/watermark/simbol judi) |
| `apps/web/public/illustrations/pulih-mascot-404.svg` | Ilustrasi maskot vektor Pulih dengan balon `?` untuk halaman tidak ditemukan (404, Issue #117) | Figma tim (`Error page Design` node `465:1258`) | Dibuat tim (Satria), milik Pulih |
| `apps/web/public/illustrations/pulih-mascot-error.svg` | Ilustrasi maskot vektor Pulih dengan balon `!` terakota untuk halaman galat 5xx (Issue #117) | Figma tim (`Error page Design` node `474:27`) | Dibuat tim (Satria), milik Pulih |
| `apps/web/src/components/shared/pulih-mascot-calm.tsx` | Varian tenang maskot vektor Pulih (inline SVG memakai token tema, tanpa balon galat, dengan animasi mengambang dan bayangan lembut) untuk hero Beranda `/dashboard` | Turunan langsung geometri `pulih-mascot-404.svg` milik Pulih | Dibuat tim, milik Pulih |
| `apps/web/src/components/shared/pulih-mascot-flame.tsx` | Varian Nyala maskot vektor Pulih membawa api terakota hangat (inline SVG memakai token tema, animasi melayang dan kelip api lembut) untuk hero Nyala `/check-in` | Turunan langsung geometri `pulih-mascot-404.svg` milik Pulih | Dibuat tim, milik Pulih |
| `apps/web/public/illustrations/karya-cover-text.jpg` | Thumbnail editorial kartu pekerjaan Karya tipe `TEXT` (`1344x756` JPEG, ~571 KB, meja kerja kayu hangat dengan buku catatan, pena hijau hutan, cangkir teh terakota, tanpa teks) | Dibuat tim (Iqbal) memakai generator gambar sintetis dengan arahan palet Pulih | Aset sintetis buatan tim, milik Pulih (menunggu review Satria) |
| `apps/web/public/illustrations/karya-cover-link.jpg` | Thumbnail editorial kartu pekerjaan Karya tipe `TEXT_AND_FILE` (`1344x756` JPEG, ~456 KB, ruang kerja minimalis dengan laptop tertutup, kaca pembesar, dan tanaman pot terakota, tanpa teks) | Dibuat tim (Iqbal) memakai generator gambar sintetis dengan arahan palet Pulih | Aset sintetis buatan tim, milik Pulih (menunggu review Satria) |
| `apps/web/public/illustrations/karya-cover-file.jpg` | Thumbnail editorial kartu pekerjaan Karya tipe `FILE` (`1344x756` JPEG, ~501 KB, lembaran dokumen rapi, label folder terakota, dan ranting botani hijau, tanpa teks) | Dibuat tim (Iqbal) memakai generator gambar sintetis dengan arahan palet Pulih | Aset sintetis buatan tim, milik Pulih (menunggu review Satria) |
| `apps/web/public/illustrations/konsultasi-counselor.jpg` | Ilustrasi potret editorial pendamping kategori psikolog/konselor untuk kartu direktori `/konsultasi` (`1024x1024` JPEG, ~592 KB, potret ilustratif bergaya editorial datar dengan palet `#fcf9f2`/`#e9f1ec`/`#184735`/`#8e4a1f`, bukan foto orang nyata) | Dibuat tim (Iqbal) memakai generator gambar sintetis dengan arahan palet Pulih | Aset sintetis buatan tim, milik Pulih (menunggu review Satria) |
| `apps/web/public/illustrations/konsultasi-portrait-rutinitas.webp` | Potret ilustrasi konsultan pemulihan rutinitas | [Divyank Sachdeva di Unsplash](https://unsplash.com/photos/a-man-with-glasses-smiling-for-the-camera-iQLqpFqzwnc) | [Unsplash License](https://unsplash.com/license) |
| `apps/web/public/illustrations/konsultasi-portrait-keuangan.webp` | Potret ilustrasi konsultan keuangan | [Allen Taylor di Unsplash](https://unsplash.com/photos/a-man-in-a-suit-and-glasses-smiling-SvAR-kiIgsw) | [Unsplash License](https://unsplash.com/license) |
| `apps/web/public/illustrations/konsultasi-portrait-kebiasaan.webp` | Potret ilustrasi psikolog kebiasaan digital | [Jadon Johnson di Unsplash](https://unsplash.com/photos/a-young-woman-with-dark-hair-smiles-broadly-WoGLaHIVoVA) | [Unsplash License](https://unsplash.com/license) |
| `apps/web/public/illustrations/konsultasi-portrait-keluarga.webp` | Potret ilustrasi psikolog dukungan keluarga | [Christina @ wocintechchat.com di Unsplash](https://unsplash.com/photos/573496527892-904f897eb744) | [Unsplash License](https://unsplash.com/license) |
| `apps/web/public/illustrations/konsultasi-finance.jpg` | Ilustrasi potret editorial pendamping keuangan untuk kartu direktori `/konsultasi` (`1024x1024` JPEG, ~600 KB, potret ilustratif bergaya editorial datar berkacamata dengan palet Pulih, bukan foto orang nyata) | Dibuat tim (Iqbal) memakai generator gambar sintetis dengan arahan palet Pulih | Aset sintetis buatan tim, milik Pulih (menunggu review Satria) |
| `apps/web/public/illustrations/nyala-checkin-journal.jpg` | Ilustrasi spot editorial jurnal terbuka, cangkir keramik terakota, dan tunas hijau di atas halo Soft Sage (`480x360` JPEG, ~18 KB, tanpa teks/wajah) untuk tajuk form Check-in Nyala `/check-in` | Dibuat tim (Iqbal) memakai generator gambar sintetis dengan arahan palet Pulih | Aset sintetis buatan tim, milik Pulih (menunggu review Satria) |

Mockup dipakai sebagai gambar dekoratif di hero beranda dengan teks alternatif
yang menjelaskan isinya. Isinya data sintetis, bukan data pengguna nyata. Bingkai
ponsel (bezel, notch, tombol samping) digambar di kode pada
`apps/web/src/features/public/hero-device.tsx`, tidak ikut di dalam berkas PNG.

Ketujuh berkas WebP editorial artikel edukasi (`edukasi-*.webp`, 1376x768,
51–117 KB per berkas, total ~572 KB, bebas EXIF/XMP, lokal tanpa hotlink
eksternal) dipetakan murni di sisi frontend secara 1-ke-1 berdasarkan
`article.slug`. Tidak ada fallback berbasis `category.slug` agar artikel baru
yang terbit lewat `D-023` tidak menerima gambar bertema spesifik yang keliru;
artikel di luar 7 slug terdaftar langsung memakai cover berbasis token di
`apps/web/src/features/education/article-card.tsx` sebagai fallback netral.

## Tipografi

| Keluarga | Berkas | Lisensi |
|---|---|---|
| Plus Jakarta Sans | dimuat `next/font/google` | SIL Open Font License 1.1 |

## Animasi Lottie dan Grafis Prosedural

| Berkas | Isi | Sumber | Lisensi / pemilik |
|---|---|---|---|
| `apps/web/src/components/shared/lottie-assets/pulih-jeda-breath.json` | Animasi vektor Lottie gelombang napas konsentris + mark jeda dua batang (palet `#184735`/`#d6e8dd`/`#8e4a1f`, 240 frame loop) untuk strip "Apa itu Jeda?" di beranda | Ditulis langsung oleh tim (Iqbal) dalam format Lottie v5.9.6 | Dibuat tim, milik Pulih |
| `apps/web/src/components/shared/lottie-assets/pulih-success-check.json` | Konfirmasi laporan tercatat dan sesi Jeda tersimpan. Animasi diputar sekali dengan bingkai statis untuk reduced motion. | Ditulis langsung oleh Iqbal dalam format Lottie v5.9.6 | Dibuat tim, milik Pulih |
| `apps/web/src/components/shared/lottie-assets/pulih-empty-calm.json` | Animasi vektor Lottie garis horizon tenang + titik tunas terakota mengambang lembut (240 frame loop) untuk `EmptyState` | Ditulis langsung oleh tim (Iqbal) dalam format Lottie v5.9.6 | Dibuat tim, milik Pulih |
| `apps/web/src/components/shared/vanta-fog-canvas.tsx` | Lapisan kabut gradien radial CSS murni memakai token semantik Pulih untuk banner utama (tanpa konteks WebGL tambahan) | Ditulis langsung oleh tim (Iqbal) | Dibuat tim, milik Pulih |

Pustaka runtime animasi: `lottie-web` (lisensi MIT, player SVG ringan lokal tanpa CDN/WASM) dan `rough-notation` (lisensi MIT).

## Ikon

Ikon antarmuka memakai [Lucide](https://lucide.dev) lewat paket
`lucide-react` (lisensi ISC). Ikon tidak disalin sebagai berkas lepas.

## Catatan

- Tidak ada foto artikel stok tanpa lisensi yang dipakai. Seluruh 7 gambar
  artikel edukasi di atas (`edukasi-*.webp`) adalah aset visual sintetis yang
  dibuat oleh tim (Satria) dengan bantuan alat generatif gambar sesuai arahan
  palet Pulih (transparansi alat AI sesuai AGENTS 13), tanpa wajah orang, tanpa
  uang tunai, tanpa watermark media, tanpa EXIF/XMP, dan tanpa tangkapan layar
  maupun simbol situs judi.
- Konfirmasi akhir kepemilikan dan lisensi aset merek (`pulih-mark*.svg/png`,
  `icon.svg`) serta ilustrasi/cover (`app-screen.png`, `edukasi-*.webp`) telah
  diverifikasi dan disetujui Satria pada 9 Desember 2026 (AGENTS 4, 8.3, dan 17).
- Kelima ilustrasi tambahan untuk workspace Karya (`karya-cover-*.jpg`) dan
  Konsultasi (`konsultasi-*.jpg`) dibuat dengan arahan palet Pulih tanpa teks,
  tanpa foto orang nyata, dan tanpa watermark; dicatat menunggu verifikasi akhir
  Satria pada PR polish UI workspace.
