# Rancangan WBS 3.2 Moderation Center (F14)

Status: Disetujui Farros (3 Des 2026). Acuan: PRD F14 (`FR-14.1`, `FR-14.2`), TDD bagian 3.1, 3.3, 4.4, 5.4, 6.2, dan T02, serta kelanjutan dari [rancangan WBS 3.1](2026-12-03-wbs-3-1-community-design.md).

## Cakupan

WBS `3.2` (`3.2.1` dan `3.2.2`) melengkapi fondasi komunitas WBS `3.1` dengan pusat moderasi penuh:
1. Skema & migrasi `20261203090000_moderation_actions`:
   - Menambahkan tabel `pulih_private.moderation_actions` (append-only untuk `pulih_runtime`: hanya `SELECT, INSERT`, tanpa `UPDATE`/`DELETE`).
   - Menambahkan kolom nullable `issued_by` dan `revoked_by` pada `pulih_private.sanctions` (FK ke `pulih_private.profiles`, `ON DELETE RESTRICT`).
2. Penguatan filter teks (`apps/api/src/modules/community/community-text.ts`):
   - Menolak tautan tersamarkan (`hxxps://`, spasi di skema `h t t p s : //`, spasi di shortener `bit . ly /`, `wa . me /`, serta domain dengan spasi di kedua sisi titik seperti `situsgacor . bet`) tanpa memicu false positive pada angka desimal, tanda baca kalimat normal, atau nomor layanan singkat seperti `119`.
3. Modul `ModerationModule` (`/api/v1/moderation/*`, `@Roles('MODERATOR', 'ADMIN')`, `Cache-Control: no-store`):
   - `GET /moderation/queue`: antrean FIFO `(createdAt ASC, id ASC)` per `scope` (`POST`, `COMMENT`, `REPORT`). Untuk `COMMENT`, menyertakan konteks kiriman induk (`targetType`, `targetId`, `targetStatus`, `targetBody`, `targetAuthorId`, `targetAuthorUsername`) serta komentar induk jika balasan (`parentBody`, `parentAuthorUsername`) agar akun murni `MODERATOR` tidak bergantung pada `/community/posts/:id`. Untuk `REPORT`, mendekripsi `noteCiphertext` menjadi `reporterNote` tanpa pernah mengirim `reporterId` atau `reporterUsername`.
   - `POST /moderation/cases/:targetId/decision` (`Idempotency-Key` UUID): state machine ketat dengan row lock `FOR UPDATE`:
     - `APPROVE`: `PENDING -> APPROVED`
     - `HOLD`: `PENDING -> PENDING` (mencatat penahanan di `moderation_actions` dan `audit_logs`)
     - `REJECT`: `PENDING -> REJECTED` (otomatis menutup laporan `OPEN` terkait menjadi `RESOLVED`)
     - `REMOVE`: `PENDING | APPROVED -> REMOVED` (otomatis menutup laporan `OPEN` terkait menjadi `RESOLVED`)
     - Menolak self-moderation (`403`) dan konflik transisi (`409`). Replay idempoten mengembalikan `previousStatus`, `newStatus`, dan `resolvedReportsCount` asli dari jejak audit.
   - `POST /moderation/reports/:id/dismiss` (`Idempotency-Key` UUID): menutup laporan `OPEN -> DISMISSED` tanpa menghapus konten, menolak self-dismissal terhadap konten milik moderator sendiri (`403`).
   - Katalog resmi `reasonCode` (`moderationReasonCodes`, diekspor ke `@pulih/contracts` untuk sinkronisasi WBS 3.3 & 3.4): `APPROVED_SAFE`, `PROMO_GAMBLING`, `EXTERNAL_LINK_OR_CONTACT`, `HARASSMENT`, `SELF_HARM_CONCERN`, `SPAM`, `NEEDS_MORE_CONTEXT`, `POLICY_VIOLATION`, `NO_VIOLATION`, `APPEAL_ACCEPTED`, `MODERATOR_ON_DUTY`, `NO_MODERATOR_AVAILABLE`, `OTHER`.
   - `GET /moderation/sanctions`, `POST /moderation/sanctions`, `POST /moderation/sanctions/:id/revoke`:
     - `WARN` (`endsAt: null`) dan `SUSPEND` (wajib `durationHours` 1–720 jam agar selalu dapat ditinjau ulang).
     - Menolak sanksi ke diri sendiri (`422`), menolak moderator biasa menyanksi akun `ADMIN` (`403`), dan menolak pencabutan ganda (`409`).
   - `GET` & `PUT /moderation/feature-flags/community-write`: membaca dan mengubah kill switch `community_write_enabled` (`environment = 'default'`) oleh `MODERATOR` atau `ADMIN` dengan `reasonCode` wajib dan catatan audit (`oldEnabled`, `newEnabled`, `reasonCode`).
   - `GET /moderation/audit-logs`: daftar log audit khusus entitas moderasi (`post`, `comment`, `content_report`, `sanction`, `feature_flag`) tanpa teks post, komentar, atau catatan pelapor di `metadata`.
4. Visibilitas alasan penolakan untuk pemilik di Ruang Cerita:
   - `PostItemDto` menambahkan `latestModerationReasonCode: string | null`, diisi hanya untuk pemilik pada `GET /community/posts/mine` dan `GET /community/posts/:id` saat status `REJECTED` atau `REMOVED` (tanpa membocorkan identitas moderator).
