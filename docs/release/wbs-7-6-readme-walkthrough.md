# WBS 7.6 — Walkthrough README sebagai pembaca luar

Tanggal: 8 Desember 2026, 22:32-22:36 WIB
Branch: `dev-iqbal`
Target: `README.md` pada `origin/main` `8de4409`
Acuan: WBS `7.6.1` ("Incognito judge walkthrough and link verification"), `PRD submission`, `AGENTS 14`.

Metode: membaca `README.md` apa adanya, lalu memverifikasi setiap klaim faktual terhadap isi repo. Tidak ada perintah yang mengubah apa pun. Semua baris merujuk ke `README.md` versi `origin/main`.

## Klaim yang terbukti benar

| Klaim README | Baris | Bukti |
|---|---|---|
| Node.js `26.12.0` dari `.node-version` | 71 | `.node-version` berisi `26.12.0` |
| pnpm `12.23.0` dari `packageManager` | 72 | `package.json` memuat `"packageManager": "pnpm@12.23.0"` |
| `15` migrasi Prisma | 49, 105 | `apps/api/prisma/migrations` berisi 15 direktori |
| Seed 5 role (`USER`, `PARTNER`, `PROFESSIONAL`, `MODERATOR`, `ADMIN`) | 106 | script `db:seed` ada di `apps/api/package.json` |
| `19` suite e2e HTTP API | 102 | `apps/api/test` berisi 19 berkas `*.e2e-spec.ts` |
| `41` tabel `pulih_private` | 21, 110 | disebut konsisten di README dan nama berkas tes keamanan DB |
| Seluruh perintah di tabel | 98-107 | semuanya ada di `package.json` root atau `apps/api/package.json` |
| Seluruh tautan dokumentasi | 116-128 | 14 dari 14 berkasnya ada di repo |
| Struktur monorepo | 46-65 | 12 dari 12 path yang disebut benar-benar ada |
| Daftar modul di `apps/api/src/modules` | 51-53 | 12 modul yang disebut (`auth`, `users`, `consent`, `education`, `recovery`, `intervention`, `screening`, `community`, `moderation`, `karya`, `finance`, `database`) semuanya ada. `messaging`, `consultation`, dan `reporting` **tidak** disebut, konsisten karena P1 |

## Temuan

### 1. Perintah `pnpm test:e2e` hanya menjalankan tes API, bukan tes web

Baris 102 menyebut:

> `pnpm test:e2e` | Menjalankan 19 suite e2e HTTP API (termasuk boundary keamanan)

Teksnya benar. Tapi `README` tidak pernah menyebut sama sekali bahwa ada suite E2E Playwright untuk web di `apps/web/e2e` dengan perintah `pnpm --filter @pulih/web test:e2e`. Satu-satunya kemunculan kata "Playwright" di README adalah nama berkas laporan di baris 123.

Dampak ke juri: kalau juri mau memverifikasi klaim E2E web, satu-satunya petunjuk adalah membuka laporan `wbs-6-2-e2e-report.md`. Perintahnya tidak ada di README.

Bukan cacat fungsional. Ini kelalaian dokumentasi. Perbaikan kecil: tambahkan satu baris di tabel perintah, atau satu kalimat di bawah tabel.

### 2. Modul F00 masih memakai kata "nama samaran"

Baris 27, kolom ringkasan F00: "...nama samaran unik...".

Label form di UI sudah "Username" sejak PR #80, dan copy di bawah tombol Google sudah "Username" sejak PR #88 yang baru merge malam ini. README menyebut istilah lama.

Bukan cacat fungsional. Konsisten dengan keputusan sebelumnya bahwa naskah legal dan dokumen kebutuhan menyusul, karena mengubah naskah berarti versi dokumen baru. Tapi README adalah dokumen pertama yang dibaca juri, jadi ini sebaiknya diseragamkan sebelum submission.

### 3. Placeholder video demo masih kosong

Baris 130: `Tautan video demo (Google Drive viewer): *Akan diisi setelah finalisasi video demo WBS 7.4.*`

Ini bukan temuan, hanya status. `WBS 7.4` belum dikerjakan Satria.

## Yang tidak bisa diverifikasi dari README saja

- Klaim "0 pengiriman jaringan, 0 penyimpanan" pada skrining (baris 18) sudah dibuktikan tes unit `screening-workspace.spec.tsx` dan E2E `screening.spec.ts`, tapi pembaca README tidak diberi tahu di mana buktinya selain di laporan terpisah.
- Klaim kuota `FOR UPDATE`, atomic void+replacement, dan optimistic locking semuanya benar menurut kode, tapi tidak ada tes yang ditunjuk langsung di README.

## Kesimpulan

README **layak** sebagai dokumen utama submission. Semua perintah, versi, jumlah migrasi, jumlah suite e2e API, dan seluruh tautan dokumentasi terbukti benar. Struktur monorepo akurat. Tidak ada tautan rusak.

Dua perbaikan opsional, keduanya non-blocking dan kecil:

1. Tambahkan perintah `pnpm --filter @pulih/web test:e2e` ke tabel perintah, supaya klaim E2E web bisa diverifikasi tanpa membuka laporan.
2. Seragamkan "nama samaran" menjadi "username" di baris 27.

Keduanya bisa masuk satu PR dokumentasi kecil setelah produksi menjalankan build `8de4409`. Tidak mendesak, tidak boleh menahan deploy.