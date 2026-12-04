# Token Desain Pulih

Sumber: Figma "PULIH TECHCOMFEST" file `W1G618brdZXX1Z6Gi2tMkI`.
Halaman palet: node `362:1059` ("Palet Warna — Pulih Digital Wellbeing").
Frame publik: `362:661` Beranda, `362:1590` Fitur, `362:1880` Bantuan,
`362:1322` Edukasi, `385:282` Logo.

Nilai di bawah adalah implementasi `apps/web/src/app/globals.css`. Komponen
memakai token semantik, bukan nilai heksadesimal langsung.

## Warna

| Token | Nilai | Peran |
|---|---|---|
| `--background` | `#fcf9f2` | Surface Cream, latar halaman |
| `--foreground` | `#1c1c18` | On Surface, teks utama |
| `--card` | `#ffffff` | Surface Container Lowest |
| `--muted` | `#f6f3ec` | Surface Container Low |
| `--muted-foreground` | `#5c5c54` | On Surface Variant, teks sekunder |
| `--surface-dim` | `#dcdad3` | Pembatas dan permukaan redup |
| `--primary` | `#184735` | Forest Green, aksi utama dan footer |
| `--primary-foreground` | `#ffffff` | On Primary |
| `--secondary` | `#e9f1ec` | Soft Sage, latar lembut |
| `--accent` | `#d6e8dd` | Soft Sage kuat, sorotan |
| `--warm-cta` | `#8e4a1f` | Warm Terracotta, tombol Butuh Jeda |
| `--warm-cta-foreground` | `#ffffff` | Teks di atas warm CTA |
| `--brand-mark-inverse` | `#e3f0eb` | Tile logo varian `inverse`, sama dengan `pulih-mark-inverse.svg` |
| `--device-shell` | `#0b0d0c` | Bezel ponsel hero |
| `--device-button` | `#2a2f2c` | Tombol samping ponsel hero |
| `--device-shadow` | `rgba(27, 59, 43, 0.22)` | Bayangan ponsel hero |
| `--destructive` | `#b3261e` | Galat |
| `--border` | `#dcdad3` | Garis dan pembatas |
| `--input` | `#6f7a74` | Garis input |
| `--ring` | `#184735` | Cincin fokus |

Kontras pasangan utama (dihitung dari nilai di atas, ambang WCAG AA):
teks utama pada latar 16.25:1, teks sekunder 6.41:1, teks putih pada primary
10.54:1, teks putih pada warm CTA 6.67:1, garis input pada latar 4.24:1,
Soft Sage pada primary 8.26:1.

Di permukaan `bg-primary`, `--ring` default (`#184735`) menyatu dengan latar
sehingga cincin fokus tidak terlihat. Kontainer hijau meng-override lokal
`[--ring:var(--primary-foreground)]` supaya cincin fokus jadi putih (10.54:1).
Slider kalkulator di atas hijau memakai `accent-secondary` (`#e9f1ec`, 9.17:1),
bukan `accent-warm-cta` yang cuma 1.58:1.

## Tipografi

| Token | Keluarga | Peran |
|---|---|---|
| `--font-sans` | Plus Jakarta Sans | Teks antarmuka dan isi |
| `--font-display` | Plus Jakarta Sans | Judul dan angka besar |

Frame publik Figma memakai Plus Jakarta Sans Bold untuk judul (misalnya
`362:697` memakai 56px Bold). Frame palet `362:1059` memakai Newsreader,
tetapi serif itu tidak dipakai di layar publik. Revisi 4 Des mengganti
Fraunces ke Plus Jakarta Sans supaya judul mengikuti frame publik, bukan
frame palet. Ini menunggu konfirmasi Satria sebelum final.

Font dimuat lewat `next/font/google` di `apps/web/src/app/layout.tsx` dengan
`display: swap`. Lisensi: SIL Open Font License 1.1.

## Radius dan spasi

| Token | Nilai | Dipakai untuk |
|---|---|---|
| `--radius` | `0.75rem` (12px) | Permukaan besar, kartu |
| `--radius-md` | `calc(--radius - 2px)` (10px) | Tombol, input, panel dalam |
| `--radius-sm` | `calc(--radius - 4px)` (8px) | Chip, elemen kecil |

Aturan: satu radius per tingkat. Permukaan luar 12px, panel di dalamnya 10px,
elemen kecil 8px. Tidak ada `rounded-full` kecuali chip filter, label status,
dan dua CTA di header (`Masuk` outline + `Butuh Jeda` terakota) yang mengikuti
frame header Figma. Header adalah chrome global, jadi pengecualiannya scoped
di `public-header.tsx`; tombol di dalam konten tetap `rounded-md`.
Tidak ada shadow pada kartu, hanya border 1px.

Spasi memakai satu skala {2, 3, 4, 6, 8, 12, 16, 24}:

| Bagian | Nilai |
|---|---|
| Jarak antar section halaman | `gap-16`, `sm:gap-24` (64/96px) |
| Judul ke paragraf | `gap-3` |
| Intro section ke konten | `gap-8` |
| Grid kartu | `gap-6` |
| Padding kartu | `p-6`, `sm:p-8` |
| Padding panel dalam | `p-5` atau `p-6` |
| Garis antar baris direktori | `py-6` |

## Gerak

Satu momen masuk di hero: `hero-rise` 700ms, lalu `hero-float` 9s dan glow
9s. Semua hanya `transform` dan `opacity`. `prefers-reduced-motion: reduce`
mematikan keempat animasi (`hero-enter`, `hero-float`, `hero-glow`,
`breath-ring`).

## Catatan

- Nilai ini hasil ekstraksi dari frame Figma, menunggu persetujuan resmi Satria
  sebelum dianggap final (AGENTS 8.3 dan 17).
- Sebelum frame disetujui, halaman tidak boleh menulis nilai heksadesimal atau
  nama font langsung.
