# Rancangan WBS 3.1.1 Ruang Cerita (F02) dan Kill Switch Moderasi

Status: Disetujui Farros (3 Des 2026). Acuan: PRD F02 (`FR-02.1`, `FR-02.2`), PRD F14 (`FR-14.1`), TDD bagian 4.2, 4.4, 5.4, dan 6.2, serta AGENTS.md bagian 4, 9, dan 10.

## Cakupan PR 1 (WBS 3.1) dan pemisahan PR 2 (WBS 3.2)

- **PR 1 (WBS 3.1 — Ruang Cerita):** skema fondasi komunitas dan pengaman moderasi di schema `pulih_private` (`feature_flags`, `posts`, `comments`, `reactions`, `bookmarks`, `user_blocks`, `content_reports`, `sanctions`), normalisasi dan filter teks, rate limiting, serta seluruh endpoint `/api/v1/community/*` untuk pengguna (`USER`).
- **PR 2 (WBS 3.2 — Moderation Center):** tabel `moderation_actions`, antrean `/api/v1/moderation/queue`, keputusan moderator (`APPROVE`, `REJECT`, `REMOVE`, `HOLD`), penerbitan/pencabutan sanksi (`WARN`, `SUSPEND`), serta endpoint toggle kill switch untuk `ADMIN`/`MODERATOR`.

## Cara kerja Kill Switch (`community_write_enabled`)

Sesuai `AGENTS.md` bagian 9 dan `TDD 5.4` ("Bila moderator belum siap, fitur menulis dinonaktifkan"):
1. **Lokasi penyimpanan:** tabel `pulih_private.feature_flags` dengan pasangan unik `(key = 'community_write_enabled', environment = 'default')`.
2. **Nilai bawaan di migrasi:** `enabled = false` (*fail-closed*). Artinya setelah migrasi baru dipasang, fitur menulis Ruang Cerita otomatis tertutup sampai moderator/admin menyalakannya secara sadar.
3. **Perilaku saat `enabled = false`:**
   - **Tetap berjalan (baca & perlindungan diri):** `GET /community/status`, `GET /community/posts`, `GET /community/posts/mine`, `GET /community/posts/:id`, `GET /community/posts/:id/comments`, `PUT/DELETE /support`, `PUT/DELETE /bookmark`, `GET/PUT/DELETE /blocks`, dan `POST /reports`.
   - **Ditolak (`503`, `error.code = "COMMUNITY_WRITE_DISABLED"`):** `POST /community/posts`, `PATCH /community/posts/:id`, dan `POST /community/posts/:id/comments`.
   - `DELETE /community/posts/:id` (hapus kiriman milik sendiri) tetap diizinkan agar pengguna tidak pernah terhalang menghapus tulisannya sendiri.
4. **Deteksi oleh frontend (WBS 3.3):** frontend memanggil `GET /api/v1/community/status` (`{ data: { writeEnabled, suspendedUntil } }`) untuk langsung menampilkan banner mode baca-saja (`writeEnabled === false`) atau status pembatasan menulis (`suspendedUntil !== null`) tanpa menunggu gagal saat submit.
5. **Cara menyalakan / mematikan:**
   - Jalur operasional standar (disiapkan di WBS 3.2): endpoint moderator/admin dengan audit log.
   - Jalur sementara di lingkungan **dev saja** sebelum WBS 3.2 selesai (bukan untuk produksi tanpa izin):
     ```sql
     UPDATE pulih_private.feature_flags
     SET enabled = true, updated_at = CURRENT_TIMESTAMP
     WHERE key = 'community_write_enabled' AND environment = 'default';
     ```
     Untuk mematikan kembali, ganti `enabled = false`.

## Aturan filter teks dan pre-moderasi

- Semua post dan komentar baru wajib masuk status `PENDING` dan **tidak muncul** di `GET /api/v1/community/posts` maupun `GET /api/v1/community/posts/:id/comments` sebelum disetujui moderator.
- Pengguna tetap bisa memantau status kiriman miliknya sendiri (`PENDING`, `APPROVED`, `REJECTED`, `REMOVED`) melalui `GET /api/v1/community/posts/mine`.
- Edit post oleh pemilik (`PATCH /community/posts/:id` dengan `revision` cocok) mengembalikan status ke `PENDING` dan menaikkan `revision`.
- Filter teks (`community-text.ts`):
  - Normalisasi Unicode `NFKC` dan hapus karakter zero-width (`\u200B`, `\uFEFF`, soft hyphen, dll.).
  - Menolak (`422`) HTML mentah (`<`, `>`), tautan markdown, URL eksternal / domain, nomor telepon pribadi (9–15 digit, `08xx`, `+62`), handle kontak WA/Telegram (`@username`, `wa.me`, `t.me`), dan frasa promosi judi/deposit (`bonus deposit`, `slot gacor`, `link alternatif`, `joki balik modal`).
  - **Tidak memblokir** angka pendek/umum seperti `119` (Healing119), `14 hari`, `Rp50.000`, maupun kata pengalaman pemulihan biasa.

## Privasi, keamanan, dan batas laju

- Seluruh endpoint `/community/*` mewajibkan `@Roles('USER')`, profil `ACTIVE`, `adult_confirmed_at IS NOT NULL`, consent wajib `terms` dan `privacy` aktif, serta `Cache-Control: no-store`.
- `user_blocks` bersifat dua arah: jika A memblokir B, maka baik A maupun B tidak melihat post/komentar milik pihak lain dan tidak bisa berinteraksi (`404`). Blokir diri sendiri ditolak `422`.
- Batas balasan komentar maksimal 1 level (`parent.parentId === null`, jika tidak ditolak `422`).
- Rate limit berbasis indeks DB per user: maksimal 5 post per 10 menit dan 15 komentar per 10 menit (`429 RATE_LIMITED`).
- `content_reports.note_ciphertext` dienkripsi AES-256-GCM (`APP_ENCRYPTION_KEY`) dan tidak pernah dikembalikan di respons atau log audit. Partial unique index mencegah laporan `OPEN` ganda dari pelapor yang sama pada target yang sama (`409`).
- Role runtime `pulih_runtime` tidak memiliki hak `DELETE` pada `posts`, `comments`, `content_reports`, dan `sanctions` (penghapusan post oleh pemilik memakai status `REMOVED`).
