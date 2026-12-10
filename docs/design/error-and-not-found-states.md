# Desain & Handoff: Halaman Tidak Ditemukan (404), Galat 5xx, dan Respons Tak Terduga (3xx)

- **Acuan Issue:** https://github.com/Elnathz/pulih/issues/117
- **Pemilik Desain:** Satria (`@Jo9looo`, UI/UX Designer & DevOps)
- **Penerima Implementasi:** Iqbal (`@norelac`, Frontend Engineer)
- **Reviewer:** Farros (`@Elnathz`, Project Lead) dan Iqbal (`@norelac`)
- **Acuan Dokumen:** `AGENTS 8.2`, `AGENTS 8.3`, `AGENTS 9`, `PRD` bagian 162, `TDD 6.1`, `D-033`, `docs/design/tokens.md`, `apps/web/src/lib/api/client.ts`, `apps/web/src/components/shared/error-state.tsx`
- **Status:** Siap direview `@Elnathz` dan `@norelac` (implementasi menunggu persetujuan frame dan copy)
- **Tanggal:** 10 Desember 2026

---

## 1. Tautan Frame Figma (`PULIH-TECHOMFEST`)

Seluruh frame ditempatkan di file Figma `PULIH-TECHOMFEST` (`W1G618brdZXX1Z6Gi2tMkI`), halaman **`Error page Design`** (`node-id=465-1094`), di dalam satu section terpadu yang menyelaraskan maskot vektor orisinal Pulih dengan `PublicHeader`, `PublicFooter` hijau `#184735`, dan `AppShell` (User & Admin pasca PR #110 dan PR #118 tanpa menu `Rencana`):

- **Section Induk (`Issue #117 — Error & Not Found States (Fix Pulih Shell + Maskot)`):** https://www.figma.com/design/W1G618brdZXX1Z6Gi2tMkI/PULIH-TECHOMFEST?node-id=473-2

### Daftar 16 Frame (1440px, 768px, 360px)

| Baris | Kondisi | Desktop 1440px | Tablet 768px | Mobile 360px |
|---|---|---|---|---|
| Baris 1 | Halaman Tidak Ditemukan Publik (Guest — Maskot `?`) | [1440px (`465:1233`)](https://www.figma.com/design/W1G618brdZXX1Z6Gi2tMkI/PULIH-TECHOMFEST?node-id=465-1233) | [768px (`468:3`)](https://www.figma.com/design/W1G618brdZXX1Z6Gi2tMkI/PULIH-TECHOMFEST?node-id=468-3) | [360px (`465:1306`)](https://www.figma.com/design/W1G618brdZXX1Z6Gi2tMkI/PULIH-TECHOMFEST?node-id=465-1306) |
| Baris 2 | Halaman Tidak Ditemukan di `AppShell` Asli (User & Admin — Maskot `?`) | [User 1440px (`473:5`)](https://www.figma.com/design/W1G618brdZXX1Z6Gi2tMkI/PULIH-TECHOMFEST?node-id=473-5) / [Admin 1440px (`473:139`)](https://www.figma.com/design/W1G618brdZXX1Z6Gi2tMkI/PULIH-TECHOMFEST?node-id=473-139) | [User 768px (`473:245`)](https://www.figma.com/design/W1G618brdZXX1Z6Gi2tMkI/PULIH-TECHOMFEST?node-id=473-245) *(Admin 768px belum tersedia terpisah; mengikuti struktur `AppShell` yang sama)* | [User 360px (`473:378`)](https://www.figma.com/design/W1G618brdZXX1Z6Gi2tMkI/PULIH-TECHOMFEST?node-id=473-378) *(Admin 360px belum tersedia terpisah; mengikuti struktur `AppShell` yang sama)* |
| Baris 3 | Halaman Galat Penuh (5xx / Galat Render — `PublicHeader`, Maskot `!`, `Kode rujukan`, `PublicFooter` Hijau) | [1440px (`474:3`)](https://www.figma.com/design/W1G618brdZXX1Z6Gi2tMkI/PULIH-TECHOMFEST?node-id=474-3) | [768px (`474:129`)](https://www.figma.com/design/W1G618brdZXX1Z6Gi2tMkI/PULIH-TECHOMFEST?node-id=474-129) | [360px (`474:251`)](https://www.figma.com/design/W1G618brdZXX1Z6Gi2tMkI/PULIH-TECHOMFEST?node-id=474-251) |
| Baris 4 | Blok Galat Inline di `AppShell` Asli (`ErrorState` 3 Varian: A Retryable 5xx, B Non-Retryable 404/403 PR #116, C Rate-Limit 429) | [1440px (`474:368`)](https://www.figma.com/design/W1G618brdZXX1Z6Gi2tMkI/PULIH-TECHOMFEST?node-id=474-368) | [768px (`474:503`)](https://www.figma.com/design/W1G618brdZXX1Z6Gi2tMkI/PULIH-TECHOMFEST?node-id=474-503) | [360px (`474:638`)](https://www.figma.com/design/W1G618brdZXX1Z6Gi2tMkI/PULIH-TECHOMFEST?node-id=474-638) |
| Baris 5 | Koneksi Terputus / API Tidak Terjangkau (`NETWORK_UNAVAILABLE`) & Respons Tidak Valid (`INVALID_RESPONSE` / 3xx) dengan `PublicHeader` & `PublicFooter` Hijau | [1440px (`474:735`)](https://www.figma.com/design/W1G618brdZXX1Z6Gi2tMkI/PULIH-TECHOMFEST?node-id=474-735) | [768px (`474:841`)](https://www.figma.com/design/W1G618brdZXX1Z6Gi2tMkI/PULIH-TECHOMFEST?node-id=474-841) | [360px (`474:944`)](https://www.figma.com/design/W1G618brdZXX1Z6Gi2tMkI/PULIH-TECHOMFEST?node-id=474-944) |

Catatan aset maskot & penyelarasan:
- Maskot vektor orisinal (`pulih_mascot_kaget_vector_svg`) memakai balon `?` (untuk 404) dan `!` (untuk 5xx) tanpa menampilkan angka status HTTP mentah (`404`/`500`). Berkas SVG final sudah diekspor di `apps/web/public/illustrations/pulih-mascot-404.svg` dan `apps/web/public/illustrations/pulih-mascot-error.svg` serta dicatat di `docs/design/ASSETS.md` untuk menggantikan SVG sementara pada `StatusMascot` dan menyelaraskan tata letak terbuka dua kolom di `apps/web/src/components/shared/status-page.tsx`.
- Pada frame 404 publik (`465:1233`, `468:3`, `465:1306`), bila tim menyepakati judul yang lebih tenang saat review, ubah headline `"OOPS!"` menjadi `"Halaman ini tidak tersedia"` sesuai kamus copy Bagian 3 dan pastikan tombol header publik untuk tamu menampilkan `"Masuk"` (bukan `"Buka Dashboard"`).
- Seluruh 16 frame sudah diverifikasi secara visual pada ketiga ukuran layar (tidak ada teks terpotong, tidak ada luapan horizontal, dan kontras warna memenuhi WCAG AA).

---

## 2. Peta Keputusan (8 Kondisi)

Semua pola tampilan mengacu pada perilaku `ApiClientError` di `apps/web/src/lib/api/client.ts` dan boundary Next.js App Router.

| # | Kondisi | Sinyal Teknis (`ApiClientError` / Next.js) | Bentuk Tampilan | Tombol `Coba lagi` | Tampilkan `requestId`? | Aksi Navigasi Utama |
|---|---|---|---|---|---|---|
| 1 | **URL tidak dikenal** (termasuk rute P1 yang dibekukan `D-033` mis. `/circles` atau salah ketik `/notifkasi`) | `not-found.tsx` (root atau grup route) | **Halaman penuh** (publik memakai header publik; user/admin tetap di dalam `AppShell`) | **Tidak** (mengulang URL yang salah tidak menyelesaikan masalah) | **Tidak** | Publik: `Kembali ke Beranda` (`/`), `Butuh Jeda` (`/jeda`), tautan `Kenali Judol` (`/edukasi`) & `Bantuan Resmi` (`/bantuan`). User: `Kembali ke Dashboard` (`/dashboard`), `Butuh Jeda` (`/jeda`). Admin: `Kembali ke Panel Admin` (`/admin`), `Ke Dashboard` (`/dashboard`). |
| 2 | **API 404 / 403 untuk resource** (tugas, laporan, post, atau notifikasi tidak ada / milik akun lain) | `status === 404` atau `status === 403` pada fetch data halaman/detail | **Blok inline** (`ErrorState` Varian B — nada netral/hangat) | **Tidak** (resource tidak tersedia atau tidak boleh diakses) | **Tidak** (opsional disembunyikan agar tidak membocorkan detail internal) | Tautan kembali ke daftar induk (mis. `Kembali ke Notifikasi`, `Kembali ke Karya`, atau `Kembali ke Ruang Cerita`). |
| 3 | **API 5xx** (`500`, `502`, `503`, `504`) atau **Galat render fatal** | `status >= 500` (bukan `NETWORK_UNAVAILABLE`) atau `error.tsx` / `global-error.tsx` | **Blok inline** (`ErrorState` Varian A) jika hanya panel/daftar yang gagal; **Halaman penuh** (`error.tsx` / `global-error.tsx`) jika seluruh rute atau layout gagal render | **Ya** (`onRetry` / `reset()`) | **Ya, hanya jika berasal dari server** (bukan nilai sentinel klien) | Inline: `Coba lagi`. Halaman penuh: `Coba lagi` + `Kembali ke Beranda` (atau `/dashboard` / `/admin` sesuai shell) + `Butuh Jeda` (`/jeda`). |
| 4 | **Koneksi terputus / API tidak terjangkau** | `code === "NETWORK_UNAVAILABLE"` (`fetch` lempar galat; dibedakan antara API tidak terjangkau saat web masih bisa dibuka vs perangkat benar-benar *offline* tanpa koneksi) | **Blok inline** di dalam halaman, atau **Panel penuh** jika halaman belum punya data tersimpan | **Ya** (`onRetry`) | **Tidak** (client sentinel `"client-network-error"` wajib disembunyikan) | `Coba lagi` + instruksi napas tenang singkat langsung di dalam blok (tanpa menjanjikan navigasi rute baru saat *offline* penuh); tombol `Buka Jeda` (`/jeda`) hanya sebagai pintasan saat layanan web masih dapat dijangkau (tanpa klaim `(Luring)` karena belum ada *service worker* / PWA *precache*). |
| 5 | **3xx tak terduga** (`300`, `301`, `302`, `307`, `308` tanpa `Location` atau redirect loop) | `status >= 300 && status < 400` di `ApiClientError` | **Blok inline** (atau **Halaman penuh** jika memblokir pemuatan rute utama), disamakan dengan pola `INVALID_RESPONSE` | **Ya** (`onRetry`) | **Ya, hanya jika berasal dari server** (sembunyikan `"client-parse-error"` / `"unknown"`) | `Coba lagi` + `Kembali ke Beranda` (atau `/dashboard`). |
| 6 | **Body bukan JSON** (mis. halaman HTML dari proxy/CDN saat gangguan) | `code === "INVALID_RESPONSE"` | **Blok inline** (sama dengan kondisi #5) | **Ya** (`onRetry`) | **Ya, hanya jika berasal dari server** (sembunyikan `"client-parse-error"`) | `Coba lagi` + `Kembali ke Beranda` (atau `/dashboard`). |
| 7 | **Rate limit (429)** | `status === 429` dengan `retryAfterSeconds?: number` | **Blok inline** (`ErrorState` Varian C — nada hangat/peringatan lembut) | **Ya** (`onRetry`, tanpa animasi hitung mundur menekan) | **Opsional** (boleh disembunyikan; hanya tampil jika server mengirim ID valid) | `Coba lagi` setelah jeda singkat (sebut durasi `retryAfterSeconds` secara statis bila ada). |
| 8 | **Sesi habis (401)** | `status === 401` dengan `redirectOnUnauthorized = true` | **Pengalihan langsung** ke `/login?sesi=kedaluwarsa` dengan banner tenang di halaman masuk (sudah berjalan); rute publik dukungan darurat (`redirectOnUnauthorized: false`) tidak dialihkan keluar | **Tidak** | **Tidak** | `Masuk kembali` (`/login?sesi=kedaluwarsa`). |

### Aturan Filter `requestId` (Wajib di Helper FE)

`apps/web/src/lib/api/client.ts` mengisi sentinel lokal ketika galat terjadi di sisi klien (`"client-network-error"`, `"client-parse-error"`, `"unknown"`). Helper tampilan wajib menyaring nilai-nilai ini sebelum dikirim ke prop `requestId` milik `ErrorState`:

```ts
const CLIENT_SENTINEL_REQUEST_IDS = new Set([
  "",
  "unknown",
  "client-network-error",
  "client-parse-error",
]);

export function getDisplayRequestId(requestId?: string | null): string | undefined {
  const trimmed = requestId?.trim();
  if (!trimmed || CLIENT_SENTINEL_REQUEST_IDS.has(trimmed)) {
    return undefined;
  }
  return trimmed;
}
```

---

## 3. Kamus Copy Seragam (Bahasa Indonesia)

Aturan copy (`antislop-copywriting` & Batasan Issue #117):
- **Dilarang** menampilkan angka status HTTP mentah (`404`, `500`, `502`, `503`, `504`, `301`, `302`, `3xx`, `429`), *stack trace*, nama kelas galat (`ApiClientError`, `TypeError`), atau pesan mentah `error.message` dari `fetch`/proxy.
- **Dilarang** memakai frasa `"server sedang sibuk"` karena penyebab gangguan belum tentu beban server.
- **Dilarang** memakai nada menyalahkan (`"Anda salah memasukkan alamat"`, `"Kesalahan pengguna"`) atau janji palsu (`"Akan segera pulih dalam 1 menit"`).
- Seluruh copy memakai kalimat tenang, langsung, dan berorientasi langkah berikutnya.

| Kondisi | Label Kategori (Eyebrow) | Judul (`h1` / `AlertTitle`) | Deskripsi | Aksi Utama / Sekunder |
|---|---|---|---|---|
| **1a. 404 Publik** | `Halaman tidak ditemukan` | `Halaman ini tidak tersedia` | `Alamat yang dibuka tidak cocok dengan halaman aktif di Pulih, atau sudah dipindahkan. Anda tetap bisa kembali ke beranda atau membuka Jeda kapan saja.` | `Kembali ke Beranda` · `Butuh Jeda` · Tautan: `Kenali Judol`, `Bantuan Resmi` |
| **1b. 404 Shell User** | `Halaman tidak ditemukan` | `Halaman ini tidak tersedia` | `Tautan yang dibuka mungkin sudah berubah atau fitur tersebut belum diaktifkan. Navigasi di samping tetap bisa dipakai untuk melanjutkan.` | `Kembali ke Dashboard` · `Butuh Jeda` |
| **1c. 404 Shell Admin** | `Rute tidak ditemukan` | `Halaman admin tidak ditemukan` | `Alamat ini tidak terdaftar di panel admin atau moderasi. Gunakan menu di samping untuk membuka antrean moderasi, artikel, atau pengaturan.` | `Kembali ke Panel Admin` · `Ke Dashboard` |
| **2a. API 404/403 Resource (Umum)** | `Data tidak tersedia` | `Catatan ini tidak tersedia` | `Data yang diminta tidak ditemukan atau tidak dapat diakses dari akun ini. Kembali ke halaman sebelumnya untuk melihat daftar yang aktif.` | Tautan kembali kontekstual (tanpa `Coba lagi`) |
| **2b. API 404 Notifikasi (Selaras Review PR #116)** | `Pemberitahuan tidak tersedia` | `Pemberitahuan ini tidak tersedia` | `Pemberitahuan yang dipilih sudah tidak ada atau tidak dapat diakses dari akun ini. Kembali ke daftar notifikasi untuk melihat pembaruan lain.` | `Kembali ke Notifikasi` (tanpa `Coba lagi`) |
| **3a. Halaman Galat Penuh (`error.tsx` / `global-error.tsx`)** | `Kendala sementara` | `Halaman ini belum bisa dibuka` | `Terjadi kendala saat menyiapkan tampilan halaman. Coba muat ulang halaman, atau kembali ke beranda.` | `Coba lagi` · `Kembali ke Beranda` (atau `/dashboard`) · `Butuh Jeda` + `Kode rujukan: {requestId}` (bila ada) |
| **3b. Blok Galat Inline 5xx (Varian A)** | `Kendala pemuatan` | `Bagian ini belum bisa dimuat` | `Terjadi kendala saat mengambil data dari layanan Pulih. Silakan coba muat ulang beberapa saat lagi.` | `Coba lagi` + `Kode rujukan: {requestId}` (bila ada) |
| **4. Koneksi Terputus / API Tidak Terjangkau (`NETWORK_UNAVAILABLE`)** | `Kendala koneksi` | `Tidak dapat terhubung saat ini` | `Sambungan ke layanan Pulih terputus. Periksa internet Anda lalu tekan Coba lagi. Jika sedang merasa terdesak, tarik napas perlahan 4 detik, tahan 4 detik, lalu embuskan 6 detik sambil menunggu koneksi kembali.` | `Coba lagi` · `Buka Jeda` (hanya untuk akses tanpa API saat halaman web masih terjangkau; **dilarang** memberi label `(Luring)` atau menjanjikan navigasi rute saat perangkat benar-benar *offline*) |
| **5 & 6. 3xx Tak Terduga / Body Non-JSON (`INVALID_RESPONSE`)** | `Respons tidak sesuai` | `Data halaman tidak dapat dibaca` | `Tanggapan yang diterima tidak sesuai format yang diharapkan. Coba muat ulang halaman atau kembali ke beranda.` | `Coba lagi` · `Kembali ke Beranda` + `Kode rujukan: {requestId}` (bila dari server) |
| **7. Rate Limit (`429`) (Varian C)** | `Terlalu banyak permintaan` | `Beri jeda sebentar sebelum mencoba lagi` | Jika `retryAfterSeconds` tersedia: `Permintaan dikirim terlalu cepat. Tunggu sekitar {detik} detik, lalu tekan Coba lagi.` Jika tidak tersedia: `Permintaan dikirim terlalu cepat. Tunggu beberapa saat, lalu tekan Coba lagi.` | `Coba lagi` (tanpa *countdown timer* berdetak) |
| **8. Sesi Habis (`401`)** | `Sesi berakhir` | `Sesi masuk sudah berakhir` | `Demi menjaga keamanan akun, silakan masuk kembali untuk melanjutkan aktivitas Anda.` | `Masuk kembali` (`/login?sesi=kedaluwarsa`) |

### Penghapusan Fallback `error.message` Mentah

Selaras dengan temuan di Issue #117, lima berkas API fitur berikut saat ini masih berisiko menampilkan `error.message` mentah:
1. `apps/web/src/features/admin/admin-api.ts` (sekitar baris 402)
2. `apps/web/src/features/community/community-api.ts` (sekitar baris 424)
3. `apps/web/src/features/finance/finance-api.ts` (sekitar baris 664)
4. `apps/web/src/features/karya/karya-api.ts` (sekitar baris 250)
5. `apps/web/src/features/moderation/moderation-api.ts` (sekitar baris 338)
6. Ditambah `apps/web/src/features/notifications/notifications-api.ts` (PR #116) untuk menyelaraskan copy 404 notifikasi, serta `apps/web/src/features/karya/messaging-api.ts` (PR #120) untuk mengganti fallback `error.message`.

Rekomendasi: buat satu helper terpusat di `apps/web/src/lib/api/error-copy.ts` (`mapApiErrorToUiCopy(error, context?)`) yang memetakan `ApiClientError` (berdasarkan `code` dan rentang `status`: `NETWORK_UNAVAILABLE`, `INVALID_RESPONSE`, `3xx`, `404/403`, `429`, `5xx`) langsung ke objek `{ variant, title, description, canRetry, requestId, showJedaShortcut }` sesuai kamus di atas. Pesan validasi domain `400`/`422` dari backend tetap boleh ditampilkan untuk field form spesifik, tetapi `3xx`, `404`, `429`, `5xx`, `NETWORK_UNAVAILABLE`, dan `INVALID_RESPONSE` **tidak boleh** menampilkan `error.message` mentah.

---

## 4. Aturan Navigasi & Invarian Produk (`AGENTS 9`)

1. **Akses Jeda & Edukasi Maksimal 2 Tindakan (`AGENTS 9`):**
   - Pada `app/not-found.tsx`, `app/error.tsx`, dan `app/global-error.tsx` (publik), tombol `Butuh Jeda` (`/jeda`) selalu tampak di atas lipatan (*above the fold*) bersama `Kembali ke Beranda` (`/`), disertai tautan langsung ke `Kenali Judol` (`/edukasi`) dan `Bantuan Resmi` (`/bantuan`).
   - Pada keadaan `NETWORK_UNAVAILABLE`, bedakan dengan jujur antara **API tidak terjangkau saat web masih bisa diakses** (navigasi ke `/jeda` tetap berjalan karena `JedaWorkspace` tidak membutuhkan API setelah halaman dan JS termuat) dengan **perangkat benar-benar *offline*** (karena baseline `3f3dcfe` tidak memiliki *service worker* atau PWA *precache*, navigasi rute baru ke `/jeda` saat *offline* penuh belum terjamin; jangan menambah scope PWA, cukup sertakan langkah napas tenang singkat langsung di dalam teks galat dan hindari klaim `"Buka Jeda (Luring)"`).
2. **Keamanan & Privasi (`AGENTS 0.6` & Batasan Issue #117):**
   - Halaman 404, 5xx, dan blok galat tidak boleh merender data kesehatan (riwayat check-in, skrining, pemicu), data keuangan (utang, saldo, transaksi), email pengguna, ataupun URL internal API.
   - Tidak ada tautan keluar ke situs eksternal pada halaman galat (hanya rute internal Pulih: `/`, `/jeda`, `/edukasi`, `/bantuan`, `/dashboard`, `/admin`, `/login`).
3. **Kemandirian `app/global-error.tsx`:**
   - Karena `global-error.tsx` aktif saat `app/layout.tsx` gagal, komponen ini wajib merender `<html lang="id"><body>...</body></html>` sendiri dengan gaya token warna Pulih (`#fcf9f2` latar, `#1c1c18` teks, `#184735` tombol utama, `#8e4a1f` tombol Butuh Jeda) secara inline/mandiri tanpa memanggil `QueryProvider`, `useSession`, atau API.

---

## 5. Spesifikasi Aksesibilitas & Responsif (`antislop-human`, `antislop-layoutmobile`)

### 5.1 Kontras Warna WCAG AA (Terverifikasi Matematis)

Semua komponen menggunakan token semantik `docs/design/tokens.md` (tidak menulis nilai hex mentah di halaman, kecuali fallback darurat `global-error.tsx`):

| Elemen | Token Teks / Ikon | Token Latar | Rasio Kontras | Status WCAG AA |
|---|---|---|---|---|
| Teks judul & isi utama | `--foreground` (`#1C1C18`) | `--background` (`#FCF9F2`) | `16.25:1` | Lulus (AAA) |
| Teks isi pada kartu | `--foreground` (`#1C1C18`) | `--card` (`#FFFFFF`) | `17.16:1` | Lulus (AAA) |
| Teks sekunder & `Kode rujukan` | `--muted-foreground` (`#5C5C54`) | `--background` (`#FCF9F2`) | `6.41:1` | Lulus (AA) |
| Teks sekunder pada kartu | `--muted-foreground` (`#5C5C54`) | `--card` (`#FFFFFF`) | `6.77:1` | Lulus (AA) |
| Tombol utama (`Beranda`/`Dashboard`/`Coba lagi`) | `--primary-foreground` (`#FFFFFF`) | `--primary` (`#184735`) | `10.54:1` | Lulus (AAA) |
| Tombol `Butuh Jeda` | `--warm-cta-foreground` (`#FFFFFF`) | `--warm-cta` (`#8E4A1F`) | `6.67:1` | Lulus (AA) |
| Tombol outline / teks aksen hijau | `--primary` (`#184735`) | `--card` (`#FFFFFF`) | `10.54:1` | Lulus (AAA) |
| Label chip Soft Sage | `--primary` (`#184735`) | `--secondary` (`#E9F1EC`) | `9.17:1` | Lulus (AAA) |
| Judul & ikon galat destruktif | `--destructive` (`#B3261E`) | `#FFF6F5` (permukaan alert lembut) | `6.09:1` | Lulus (AA) |
| Judul & ikon peringatan hangat (429 / luring) | `--warm-cta` (`#8E4A1F`) | `--muted` (`#F6F3EC`) | `6.04:1` | Lulus (AA) |

### 5.2 Fokus Keyboard, ARIA, dan Gerak

- **Fokus awal ke judul (`<h1>`):** Pada `not-found.tsx`, `error.tsx`, dan `global-error.tsx`, pasang `ref` ke `<h1>` dengan `tabIndex={-1}` dan panggil `.focus()` pada `useEffect` mount (dengan `focus:outline-none` atau cincin fokus lembut saat terfokus programatis, sambil tetap menampilkan `focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2` untuk semua tombol/tautan interaktif).
- **Landmark & Live Region:**
  - Kondisi galat (`5xx`, `NETWORK_UNAVAILABLE`, `INVALID_RESPONSE`, `429`): kontainer memakai `role="alert"` (`aria-live="assertive"` otomatis pada `<Alert>`).
  - Kondisi tidak ditemukan (`404` resource inline): memakai `role="status"` dan `aria-live="polite"` agar pembaca layar mengabarkan secara tenang tanpa memotong pembacaan secara agresif.
- **Tidak hanya mengandalkan warna:** Setiap kondisi dibedakan lewat kombinasi 4 penanda: (1) ikon spesifik Lucide (`Compass` / `FileQuestion` untuk 404, `AlertCircle` untuk 5xx/invalid, `WifiOff` untuk luring, `Clock` untuk 429), (2) garis aksen kiri `border-l-4`, (3) label kategori teks, dan (4) deskripsi tekstual.
- **Target sentuh & Responsif:**
  - Seluruh tombol aksi (`Coba lagi`, `Kembali ke Beranda`, `Butuh Jeda`, `Buka Jeda`) wajib punya tinggi minimal `44px` (`min-h-11`).
  - **360px:** CTA bertumpuk vertikal penuh (`w-full`), padding luar `px-4`, panjang baris teks nyaman dibaca, tidak ada *horizontal overflow*, dan pada shell user bottom navigation bar tetap tampil.
  - **768px:** Kartu terpusat (`max-w-xl`), tombol berjajar horizontal (`sm:flex-row`).
  - **1440px:** Kartu terpusat (`max-w-2xl`) di dalam container utama atau `AppShell` tanpa ruang kosong janggal dan tanpa shadow kartu (hanya `border border-border` `1px`, radius `rounded-xl` / `12px` luar dan `rounded-md` / `10px` tombol sesuai `docs/design/tokens.md`).
- **Reduced Motion (`prefers-reduced-motion: reduce`):** Nol animasi memantul, berdenyut, atau hitung mundur. Jika ikon `RotateCcw` pada tombol `Coba lagi` diberi transisi rotasi saat sedang retry, hentikan penuh di bawah `motion-reduce:animate-none motion-reduce:transition-none`.

---

## 6. Serah Terima Implementasi untuk `@norelac`

### 6.1 Pemetaan Komponen

| Komponen / Modul | Sumber | Peran & Penyesuaian |
|---|---|---|
| `ErrorState` | `apps/web/src/components/shared/error-state.tsx` | Sudah mendukung `title`, `description`, `requestId`, `onRetry`. **Saran penyesuaian kecil:** (1) tambah prop opsional `tone?: "destructive" | "neutral" | "warm"` (default `"destructive"`, `"neutral"` untuk 404 resource, `"warm"` untuk 429 & kendala koneksi), (2) tambah prop opsional `secondaryAction?: { label: string; href: string }` (untuk pintasan `Buka Jeda` saat web masih terjangkau atau tautan kembali ke daftar), (3) ganti tombol `size="sm"` ke tinggi minimal `min-h-11` (`44px`), dan (4) saring `requestId` lewat `getDisplayRequestId`. |
| `StatusPageLayout` / `NotFoundView` / `ErrorPageView` | Baru di `apps/web/src/components/shared/` | Komponen presentasional bersama yang dipakai oleh `not-found.tsx` dan `error.tsx` di berbagai route group (menerima props `context: "public" | "user" | "admin" | "partner" | "professional"`, `reset?`, `requestId?`). Mengatur fokus `<h1>` (`tabIndex={-1}`), CTA kontekstual, dan tautan Jeda/Edukasi. |
| `mapApiErrorToUiCopy` | Baru di `apps/web/src/lib/api/error-copy.ts` | Memetakan `ApiClientError` (`NETWORK_UNAVAILABLE`, `INVALID_RESPONSE`, `3xx`, `404/403`, `429`, `5xx`) ke copy seragam Bahasa Indonesia pada Bagian 3 agar tidak ada lagi fallback `error.message` mentah. |
| `AppShell` / `PublicHeader` | Sudah ada | Dipertahankan pada `(user)/not-found.tsx`, `(user)/error.tsx`, `(admin)/not-found.tsx`, `(admin)/error.tsx`, dan `(public)` agar pengguna tidak kehilangan orientasi navigasi. |

### 6.2 Daftar Berkas Target Implementasi (`@norelac`)

1. `apps/web/src/lib/api/error-copy.ts` (+ `error-copy.spec.ts`)
2. `apps/web/src/components/shared/error-state.tsx` (perluasan varian `tone`, `secondaryAction`, `min-h-11`, filter sentinel `requestId`)
3. `apps/web/src/components/shared/not-found-view.tsx` dan `apps/web/src/components/shared/error-page-view.tsx` (atau satu berkas `status-page.tsx`)
4. `apps/web/src/app/not-found.tsx` (publik / root fallback)
5. `apps/web/src/app/error.tsx` (root error boundary)
6. `apps/web/src/app/global-error.tsx` (standalone fallback `<html><body lang="id">` tanpa `QueryProvider`)
7. `apps/web/src/app/(user)/not-found.tsx` dan `apps/web/src/app/(user)/error.tsx`
8. `apps/web/src/app/(admin)/not-found.tsx` dan `apps/web/src/app/(admin)/error.tsx`
9. Opsional selaras shell: `apps/web/src/app/(partner)/error.tsx` dan `apps/web/src/app/(professional)/error.tsx` (memakai komponen bersama yang sama dengan CTA kembali ke `/partner` atau `/professional`)
10. Penyelarasan fallback copy pada `apps/web/src/features/admin/admin-api.ts`, `community/community-api.ts`, `finance/finance-api.ts`, `karya/karya-api.ts`, `moderation/moderation-api.ts`, dan `notifications/notifications-api.ts` (termasuk copy 404 notifikasi dari review PR #116).
11. Tes render & aksesibilitas: verifikasi 404 (publik & shell), 5xx (`error.tsx`), 3xx/`INVALID_RESPONSE`, `NETWORK_UNAVAILABLE`, 429, fokus `<h1>`, `role="alert"`, ketiadaan angka status mentah/stack trace, dan tangkapan layar data sintetis pada 360px, 768px, serta 1440px.

### 6.3 Fixture Data Sintetis untuk Pengujian & Screenshot

Gunakan fixture sintetis berikut (bebas data pengguna nyata, bebas rahasia):

```ts
export const ERROR_STATE_FIXTURES = {
  server5xxWithRequestId: {
    status: 503,
    code: "INTERNAL_ERROR",
    message: "raw backend message should never render",
    requestId: "req-7f9a2c41",
  },
  resourceNotFound404: {
    status: 404,
    code: "NOT_FOUND",
    message: "Notification not found",
    requestId: "req-8a2b4d10",
  },
  rateLimit429: {
    status: 429,
    code: "TOO_MANY_REQUESTS",
    message: "Rate limit exceeded",
    requestId: "req-3c1e9b04",
    retryAfterSeconds: 30,
  },
  networkOffline: {
    status: 503,
    code: "NETWORK_UNAVAILABLE",
    message: "Failed to fetch",
    requestId: "client-network-error", // wajib disembunyikan di UI
  },
  unexpected3xxOrHtmlBody: {
    status: 302,
    code: "INVALID_RESPONSE",
    message: "Unexpected token < in JSON at position 0",
    requestId: "client-parse-error", // wajib disembunyikan di UI
  },
} as const;
```
