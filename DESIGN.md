# Desain Pulih Digital Wellbeing

Dasar visualnya adalah papan **Pulih Digital Wellbeing** yang diberikan Farros. Pulih membantu orang dewasa di Indonesia mencari dukungan saat dorongan berjudi muncul dan membangun rutinitas pemulihan. Tampilan publik memakai susunan editorial yang tenang, dengan tindakan yang mudah ditemukan dan bahasa sehari-hari.

## Palet dan tipografi

| Peran pada papan desain | Warna | Penggunaan |
|---|---|---|
| Primary | `#022448` | Biru tua untuk aksi utama dan area yang perlu penekanan |
| Secondary | `#466556` | Hijau redup untuk aksen pendukung |
| Tertiary | `#451300` | Cokelat tua untuk aksen hangat yang terbatas |
| Neutral | `#FCF9F2` | Krem terang untuk latar halaman |

Gunakan **Plus Jakarta Sans** untuk judul, isi, dan label. Dahulukan ukuran, bobot, dan jarak untuk membangun hierarki. Pakai teks gelap di area baca yang terang. Untuk permukaan gelap, cek kontras teks, ikon, dan indikator fokus.

Warna pada tabel adalah acuan desain. Token yang sedang dipakai aplikasi ada di [dokumen token](docs/design/tokens.md) dan [stylesheet tema](apps/web/src/app/globals.css). Saat mengerjakan desain, gunakan token semantik yang sudah tersedia. Penggantian palet bersama memerlukan perubahan token terpusat dan review Satria sesuai [AGENTS.md](AGENTS.md).

## Tata letak dan komponen

- Utamakan satu tindakan utama per bagian. Gunakan tombol isi untuk tindakan utama, outline atau tautan untuk tindakan pendamping, dan bentuk yang konsisten dengan komponen Pulih.
- Gunakan jarak dan perubahan permukaan untuk memisahkan bagian. Gunakan garis pembatas pada daftar yang perlu dipindai. Gunakan kartu bila isinya memang berdiri sendiri.
- Untuk ikon, gunakan Lucide dan pertahankan label teks pada tindakan yang perlu dipahami pengguna. Untuk foto dan ilustrasi, pakai aset Pulih yang tercatat di [daftar aset](docs/design/ASSETS.md).
- Pakai judul konkret dan instruksi singkat. Hindari badge dekoratif, gradien tanpa fungsi, tumpukan kotak, dan kontrol yang menjanjikan tindakan yang belum tersedia.

## Pola halaman publik

- **Jeda.** Tampilkan satu tahap aktif dalam alur **Napas → Pemicu → Panduan → Dukungan**. Latihan napas satu menit dimulai atas pilihan pengguna, bisa dijeda, dan bisa dilewati. Panel berwarna hijau ketika menarik napas, jingga ketika mengembuskan napas, dan cokelat gelap saat dijeda. Tulis instruksi di tengah dan sisa waktu di atas kontrol. Halaman Fitur menampilkan cuplikan yang mengarah ke Jeda. Pemicu bisa dilewati, skor bersifat opsional, dan bantuan dapat dibuka sejak awal. Saat tahap berganti, arahkan fokus ke judul tahap baru dan beri tombol kembali.
- **Artikel.** Halaman daftar berfokus pada bacaan. Kalkulator tersedia di `/kalkulator`. Tempatkan sampul lebar setelah judul dan pengantar. Gunakan satu kolom baca dan rata kiri di ponsel. Lipat lanjutan artikel panjang di batas paragraf bila memungkinkan. Rekomendasi memakai kartu bersampul dalam satu baris dengan geser manual jika diperlukan.
- **Privasi dan Ketentuan.** Tambahkan ringkasan bahasa sehari-hari di awal dan daftar isi untuk dokumen lengkap. Jelaskan tindakan yang tersedia beserta cara pengguna memulainya.

## Aksesibilitas dan review

- Periksa tampilan pada 360, 768, dan 1440 px, serta navigasi keyboard, fokus, kontras WCAG AA, dan target sentuh utama 44 × 44 px.
- Gerak singkat boleh menandai perubahan tahap atau pembukaan panel. Hormati `prefers-reduced-motion`. Hindari autoplay, hitung mundur wajib, dan efek yang menyerupai perjudian.
- Jalankan audit [Anti-Slop](https://github.com/miqdadbadjuber/anti-slop) saat mengerjakan dan meninjau UI. Gunakan [UI/UX Brief](docs/UI-UX-Brief.md) untuk kebutuhan desain lengkap dan [PRD Pulih](docs/PRD.md) untuk perilaku produk.

## Motion dan penekanan visual

- Pakai `LottieAnimation` (`lottie-web`) untuk konfirmasi, keadaan kosong, atau visual napas Jeda sesuai kebutuhan. Gunakan animasi `pulih-success-check.json`, `pulih-empty-calm.json`, dan `pulih-jeda-breath.json` yang sudah dicatat di [ASSETS.md](docs/design/ASSETS.md).
- Pakai `RoughHighlight` (`rough-notation`) untuk penekanan teks yang membantu pemindaian. Pakai `ParallaxLayer`, `ScrollScrub`, dan `VantaFogCanvas` pada bagian yang sesuai dengan gerak tersebut dan hormati reduced motion. Label, status, dan tindakan utama tetap terbaca tanpa animasi.
