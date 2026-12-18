# Handoff: Farros

Pemilik: Farros (Project Lead dan Backend Engineer). Branch kerja: `dev-eln`.
Hanya Farros dan agennya yang menulis berkas ini. Aturan ada di AGENTS.md bagian 12.

Terakhir diperbarui: 18 Des 2026 (Issue #139).

## Pembaruan 18 Des 2026: Pusat Moderasi di Panel Admin

- Handoff ke Iqbal dan Satria. Akun dengan `ADMIN` membuka `/admin`, lalu **Pusat Moderasi** di `/admin/moderasi`. Bookmark `/moderation` tetap mengarah ke halaman tersebut setelah login. Untuk uji staging gunakan `uat.admin1@pulih-uat.example.com` setelah migrasi diterapkan.
- Semua rute `/api/v1/moderation/*` tetap memakai path yang sama dan mensyaratkan `ADMIN`. Role lama dicabut tanpa promosi. Riwayat aktor, nama kolom historis, dan kode alasan moderasi tetap bisa dibaca.

## Pembaruan 17 Des 2026: Polish publik, workspace, dan data demo (#139)

- P0 mencakup tata baca detail artikel, kalkulator publik mandiri, pembuka napas dan panduan Jeda, serta ringkasan Privasi dan Ketentuan. Aset Lottie dari PR #141 diputar sekali saat penyimpanan sesi Jeda berhasil. Rough Notation menandai judul dokumen lengkap dengan versi statis untuk reduced motion.
- P1 menyeragamkan header Mitra, Profesional, Moderator, dan Admin. Keterangan sandbox ditempatkan di bawah workspace Profesional seperti pada Konsultasi.
- Seeder `db:seed:dev-demo` membatasi target ke Supabase development dan menambah data sintetis untuk skenario demo. Seeder awal sudah berjalan di staging. Perluasan diuji terisolasi dengan 21 migrasi dan simulasi Auth. Fitur tulis Ruang Cerita mengikuti keputusan moderasi yang berlaku di staging.
- Handoff ke Iqbal dan Satria: saat mengintegrasikan PR #141, pertahankan rute `/kalkulator`, daftar Artikel tanpa panel tambahan, dan latihan napas interaktif di `/jeda`. Periksa hasil gabungan sebelum UI freeze.

## Pembaruan 10 Des 2026 (Sore): F06 Expiry & State Machine Concurrency + Verifikasi Rilis (#107, #96, #117, #121)

- **F06 Booking Konsultasi (`apps/api/src/modules/consultation/consultation.service.ts`, #107)**:
  - Menemukan 3 celah konkurensi/expiry sebelum lazy sweep: `confirmAppointment` bisa meng-confirm `REQUESTED` yang sudah melewati `expiresAt` atau membalap `sweepExpiredHolds`; `rescheduleAppointment` memanggil `sweepExpiredHolds` setelah mengecek `oldRow.status` sehingga state basi `oldRow` bisa menimpa `EXPIRED` menjadi `CANCELLED` dan melepas slot lagi; `cancelAppointment` tanpa row lock berisiko double release saat concurrent dengan `rescheduleAppointment`.
  - Perbaikan: menambahkan `lockAppointment` (`SELECT ... FOR UPDATE`) di `confirmAppointment`, `cancelAppointment`, `rescheduleAppointment`, dan `completeAppointment`; menerapkan helper `isHoldExpired` + `expireHoldInTx` (`EXPIRED`, lepas slot ke `OPEN`/`CLOSED`, dan conversation `READ_ONLY` di dalam `$transaction` sebelum melempar `ConflictException` `409`); deterministic ascending UUID lock order pada `rescheduleAppointment`; serta guard status slot `'HELD'|'BOOKED'` saat rilis dan sweep `conversation` menjadi `READ_ONLY` saat hold kedaluwarsa.
  - Verifikasi: `test/consultation.concurrency.integration.spec.ts` (`CONSULTATION_CONCURRENCY_TEST=1`, 17 skenario pada PostgreSQL `pulih-development` + barrier `pg_backend_pid()`) dan `test/consultation.e2e-spec.ts` (4/4) lulus penuh.
- **F13 Monotonic Read Receipt**: PR #130 sudah `MERGED` ke `develop` (`4efedf4`).
- **D-036 (#96) & F08 (#121) & Issue #117**:
  - Issue #117 disetujui di level produk berbasis dokumentasi (`docs/design/error-and-not-found-states.md`), menunggu QA visual & implementasi.
  - Issue #121 (Network A 5x 201 -> ke-6 429 `Retry-After: 3594` + spoofing `X-Forwarded-For` tetap 429, record sintetis dibersihkan) tercatat **partial**, menunggu probe Network B dari `@Jo9looo`.
  - Issue #96 D-036 (`hideStreak`, F05 Payday Checklist, `user_skills` & `skillMatch` + promosi `VERIFIED_WORK` pasca-`PAID`) terverifikasi lulus lewat E2E dan integration test PostgreSQL `test/d036.database.integration.spec.ts`.

## Pembaruan 10 Des 2026 (Sore): Monotonic Read Receipt Backend F13 (Issue #107)

- Perbaikan konsistensi read receipt pada `MessagingService` (`apps/api/src/modules/messaging/messaging.service.ts`) dan helper urutan kronologis (`apps/api/src/modules/messaging/messaging-rules.ts`):
  - Menambahkan `isMessagePositionAfter(candidate, anchor)` yang membandingkan posisi `(createdAt, id)` secara deterministik (tie-breaker UUID untuk milidetik identik), selaras dengan ordering timeline pesan dan `countUnread`.
  - `markRead` sekarang berjalan di dalam `$transaction`, mengunci baris `pulih_private.conversation_members` memakai `SELECT ... FOR UPDATE`, memastikan target pesan berada di conversation yang sama dan `removedAt IS NULL`, lalu memajukan `last_read_message_id` hanya bila target lebih baru (atau anchor lama null/terhapus).
  - `sendMessage` memakai helper `advanceMemberReadAnchor` (`FOR UPDATE`) yang sama saat memperbarui `last_read_message_id` pengirim, mencegah race condition antara tab `sendMessage` vs `markRead`.
  - Event Socket.IO `message:read` hanya dipancarkan bila anchor benar-benar maju (`advanced === true`); permintaan stale atau berulang bersifat idempoten dan mengembalikan `lastReadMessageId` aktual dari DB.
- Verifikasi & bukti tes:
  - Unit `messaging-rules.spec.ts` (5/5), E2E REST `messaging.e2e-spec.ts` (1/1) & Socket `messaging-socket.e2e-spec.ts` (7/7), serta integration test konkurensi PostgreSQL nyata `test/messaging.concurrency.integration.spec.ts` (`MESSAGING_CONCURRENCY_TEST=1` pada `pulih-development`, 10 skenario regresi + barrier 2 sesi `pg_backend_pid()`, fixture dibersihkan di `finally`) lulus penuh.

## Pembaruan 10 Des 2026 (Sore): Unblock Staging QA F13 Messaging (Issue #107)

- PR #119 (`3196915`, `WBS 5.4` Socket.IO + transactional outbox) dan PR #120 (`3f3dcfe`, UI F13 REST-first) sudah merged ke `develop` dan terdeploy di staging (`API`: `3196915a1528ab3c21e36bcf2445c85532b777cb`, `Web`: `85abe3fe443fcb1617929d5ec0a377b73031b32d`, terverifikasi menunjuk `pulih-development` `lbxwayciquyjskufsyjv`).
- Fixture Karya Mode Sandbox Terlabel untuk membuka blocker smoke testing F13 Iqbal disiapkan lewat endpoint resmi staging API (`https://api-dev.mulaipulih.my.id/api/v1`) tanpa perubahan source code dan tanpa menyentuh `pulih-production`:
  - Mitra: `Mitra Sandbox UAT` (`57bf2182-095a-41c5-8c02-ddc3cbaf2ee4`, `uat_partner`).
  - Job: `e09a6bca-c841-4646-b527-e41edfb70251` (`[QA F13] Ringkas Panduan Literasi Keuangan Rumah Tangga (Sandbox)`, `OPEN`, `SANDBOX_FUNDED`, `demoOnly: true`, kuota `3`, tersisa `2`, tenggat `2026-12-17T16:59:00.000Z`, disetujui `uat_admin1`).
  - Assignment: `4ce1758f-bd90-4ca2-9f68-1f834e090b46` (`ASSIGNED`, pekerja `e2e_wbs62`, URL `https://dev.mulaipulih.my.id/karya/saya/4ce1758f-bd90-4ca2-9f68-1f834e090b46`).
  - Conversation: `3da28390-0874-4632-a25f-dbccb5410aa9` (`OPEN`, `canWrite: true`, `2` anggota: `e2e_wbs62` & `uat_partner`).
- Verifikasi staging lulus: akses `/karya/assignments` + detail untuk `USER` & `PARTNER`, idempotensi `POST /conversations/for-assignment/:id`, komunikasi sintetis dua arah + replay `clientMessageId` + `POST /read` (`unreadCount=0`), verifikasi DB (`all_encrypted_v1=true`, `outbox_published=2/2`, `notif_neutral=true`, `6/6` audit log bebas plaintext), isolasi `404` penuh untuk partner lain (`e2e_karya`, setelah consent privasi `2026-12-07-v2` diperbarui lewat `POST /me/consents`) dan user asing (`uat_user2`), `POST /conversations` `404`, serta rerun idempoten tanpa duplikasi.
- Handoff lengkap ke `@norelac` dan `@Jo9looo` sudah dikirim di Issue #107: `https://github.com/Elnathz/pulih/issues/107#issuecomment-7579035654`.
- Langkah berikutnya: pastikan Iqbal & Satria memegang kredensial `uat_partner` lewat kanal privat tim, biarkan fixture aktif sampai smoke QA F13 + QA visual selesai, lalu tutup job lewat `POST /api/v1/partner/jobs/e09a6bca-c841-4646-b527-e41edfb70251/close` (`PARTNER_CLOSED`). Perbaikan monotonic read receipt backend tetap dikerjakan terpisah di `dev-eln`.

## Pembaruan 10 Des 2026 (Siang): F13 Messaging Realtime Socket.IO (WBS 5.4, D-039)

- `D-039` mengubah klausul "murni REST-first tanpa Socket.IO" pada `D-038` butir (2). Kontrak REST F13 tidak berubah; socket hanya menambah kanal petunjuk realtime. Track: `WBS 5.4`, `TDD 5.5`, `TDD 6.2`, `T13`.
- Yang dibangun (masih belum di-commit, belum di-push):
  - Migrasi aditif `20261210090000_wbs54_messaging_outbox` (57 -> 58 tabel): enum `MessagingOutboxEvent`, tabel `pulih_private.messaging_outbox` (identifier saja: `conversation_id`, `message_id`, `event_type`, `attempts`, `published_at`), unique `(message_id, event_type)`, partial index `WHERE published_at IS NULL`, `REVOKE ALL` + `GRANT SELECT, INSERT, UPDATE` ke `pulih_runtime`. Nol env baru.
  - `sendMessage` sekarang menulis pesan, baris outbox, notifikasi netral, `lastReadMessageId`, dan audit dalam satu transaksi. Setelah commit, service memanggil `MessagingGateway.publishPending(conversationId)` dan kegagalan drain tidak mengubah respons 201.
  - `markRead` mengirim `message:read` setelah update commit; kegagalan socket tidak menggagalkan permintaan.
  - `MessagingGateway` (`apps/api/src/modules/messaging/messaging.gateway.ts`): handshake dari `handshake.auth.token` lewat `AuthService.authenticateSocket`, origin browser wajib cocok `CORS_ORIGINS`, role `USER`/`PARTNER`/`PROFESSIONAL`, consent lengkap, maks 10 koneksi aktif per pengguna (slot direservasi di middleware supaya dua handshake paralel tidak overshoot), 20 join/menit/socket, putus saat `exp`, room `conversation:{id}`, ack `NOT_FOUND` generik untuk "tidak ada" dan "bukan anggota".
  - Gateway ditandai `@Public()` karena `AuthGuard` global memakai `switchToHttp()` dan tidak bisa membaca request di konteks socket; autentikasi socket ada di middleware sendiri, dan join memeriksa keanggotaan.
  - Kontrak tipe di `packages/contracts/src/socket.ts` (nama event, kode ack, payload `message:new` dan `message:read`).
- Perintah yang dijalankan dan hasil sebenarnya (10 Des 2026, Windows lokal):
  - `pnpm --filter @pulih/api lint` exit 0.
  - `pnpm --filter @pulih/api typecheck` exit 0.
  - `pnpm --filter @pulih/api build` exit 0.
  - `pnpm --filter @pulih/api test` 36 file lulus, 9 skipped; 220 tes lulus, 30 skipped.
  - `pnpm exec vitest run --config ./vitest.config.e2e.ts` 26 file, 95 tes lulus.
  - Suite socket dijalankan 3 kali berturut-turut, 7/7 lulus tiap kali.
  - `prisma migrate diff --from-empty --to-schema prisma/schema.prisma` dipakai untuk memastikan nama unique index dan tipe kolom outbox sama dengan schema.
- Belum teruji:
  - Migrasi belum dijalankan ke database mana pun. Belum ada `db:migrate` ke Supabase dev/staging dari sesi ini, jadi belum ada bukti constraint asli, grant, dan partial index di PostgreSQL.
  - Belum ada smoke socket di staging atau produksi, dan belum ada klien web yang memakai kanal ini.
  - Multi-instance API belum didukung (adapter in-memory). Kalau instance ditambah, room dan drain outbox harus lewat adapter bersama dulu.
  - Jalur pencabutan keanggotaan saat runtime belum ada di produk. `evictConversation` sudah tersedia tapi belum dipanggil siapa pun.
- Urutan rilis: `db:migrate` dulu (aditif, aman untuk API versi lama), baru deploy image API. Production butuh `CORS_ORIGINS` yang benar-benar memuat origin web karena nilai yang sama sekarang menjadi gerbang handshake socket; bila kosong, semua origin browser ditolak (default deny).
- Butuh dari anggota lain:
  - Iqbal: panel chat F13 belum ada di `apps/web`. Pakai `MESSAGING_SOCKET_EVENTS` dari `@pulih/contracts`, koneksi `io(baseUrl, { path: '/socket.io', auth: { token } })`, `conversation:join` sebelum menampilkan room, dedupe `message:new` berdasarkan `id` (at-least-once), turunkan `isMine` dari `senderId`, refetch riwayat lewat REST saat connect/reconnect, dan tetap sediakan fallback polling bila handshake gagal (`UNAUTHORIZED`, `TOO_MANY_CONNECTIONS`). Jangan kirim data kesehatan atau isi pesan ke analytics.
  - Satria: tidak ada env baru. Cek `CORS_ORIGINS` di staging dan produksi memuat origin web sebelum rilis API ini.
- Blocker: PR belum dibuka dan belum ada commit karena menunggu instruksi Farros.

## Pembaruan 10 Des 2026: Backend WBS 5.5 Notifications & D-038 (F06 Booking Konsultasi + F13 Messaging)

- PR #111 (`D-038` backend `F06` + `F13`) sudah `APPROVED` oleh Satria & Iqbal, lulus CI, dan di-merge ke `develop` (`09054a5`), bersama PR #104, PR #110, dan PR #112.
- Tindak lanjut `WBS 5.5` (menutup celah menu `/notifikasi` di sidebar agar tidak menjadi `ModuleShellPage` kosong saat penjurian):
  - Migrasi aditif `20261209183000_wbs55_notifications` menambahkan enum `NotificationType` dan 1 tabel `pulih_private.notifications` (56 -> 57 tabel, indeks `(recipient_id, created_at DESC, id DESC)` + partial index belum terbaca `WHERE read_at IS NULL`, `CHECK` `action_href LIKE '/%'`, hak `SELECT, INSERT, UPDATE` tanpa `DELETE` untuk `pulih_runtime`, nol env baru VPS).
  - Kontrak baru di `@pulih/contracts` dan `TDD 6.2` (`no-store`, 100% aditif non-breaking terhadap `apps/web`):
    - `GET /api/v1/notifications?limit=20&cursor=...&unreadOnly=true` (`@Roles('USER','PARTNER','PROFESSIONAL','MODERATOR','ADMIN')`): daftar notifikasi privat berteks netral tanpa isi sensitif, urutan `(createdAt DESC, id DESC)`, `meta: { unreadCount, hasMore, nextCursor? }`.
    - `POST /api/v1/notifications/:id/read`: idempoten menandai satu notifikasi milik sendiri (`404` bila asing).
    - `POST /api/v1/notifications/read-all`: idempoten menandai seluruh notifikasi belum terbaca milik sendiri sekaligus.
  - Trigger netral transaksional (`emitNeutralNotification`) sudah terpasang pada seluruh 9 jenis notifikasi di `MessagingService.sendMessage` (`MESSAGE_RECEIVED`), `ConsultationService` (`CONSULTATION_REQUESTED`, `CONSULTATION_CONFIRMED`, `CONSULTATION_CANCELLED`, `CONSULTATION_COMPLETED`), `KaryaService` (`KARYA_SUBMISSION_REVIEWED`, `KARYA_PAYMENT_CLAIMED`, `KARYA_PAYMENT_CONFIRMED`), dan `ReportingService.transitionReport` (`REPORT_STATUS_UPDATED`) tanpa pernah menyalin isi pesan, nominal sensitif, maupun catatan privat.
  - Iqbal: `/notifikasi` kini bisa langsung mengambil `GET /api/v1/notifications`, tombol tandai baca via `POST /api/v1/notifications/:id/read` dan `POST /api/v1/notifications/read-all`, serta tautan internal dari `actionHref`.
- Keputusan Project Lead `D-038` (Issue #107, mencabut pembekuan P1 tersisa dengan batas keras rilis tetap 14 Desember 2026 pukul 23.59 WIB dan nol variabel env baru di VPS):
  - Migrasi aditif tunggal `20261209173000_d038_consultation_and_messaging` menambahkan 7 enum dan 6 tabel di `pulih_private` (`professionals`, `availability_slots`, `appointments`, `conversations`, `conversation_members`, `messages`, membawa skema dari 50 -> 56 tabel) dengan partial unique index anti-double-booking (`appointments_active_slot_uidx`), partial unique index percakapan unik per assignment/appointment (`conversations_assignment_id_uidx`, `conversations_appointment_id_uidx`), seed awal 2 profesional Sandbox sintetis + 4 slot uji masa depan (`demo_only = true`), serta hak akses least-privilege `pulih_runtime` tanpa `DELETE` pada seluruh 6 tabel (`security-database.integration.spec.ts` diperbarui).
  - Kontrak baru di `@pulih/contracts` dan `TDD 6.2` (`no-store`, 100% aditif dan non-breaking terhadap `apps/web` eksisting):
    - `F06 Booking Konsultasi` (`WBS 5.7`, Mode Sandbox Terlabel `demoOnly: true`, tanpa proses pembayaran, tanpa klaim terapi/diagnosis medis):
      - `GET /api/v1/professionals`, `GET /api/v1/professionals/:id/slots` (`@Roles('USER', 'PROFESSIONAL', 'ADMIN')`).
      - `POST /api/v1/professional/slots` (`@Roles('PROFESSIONAL', 'ADMIN')`, durasi 15-180 menit, anti-bentrok slot, diaudit; `ADMIN` dapat mengisi ulang slot Sandbox `user_id IS NULL` lewat `professionalId` termasuk untuk jadwal penjurian hingga 31 Januari 2027 tanpa SQL manual).
      - `POST /api/v1/appointments`, `GET /api/v1/appointments` (`USER`/`PROFESSIONAL`/`ADMIN` untuk antrean Sandbox), `POST /api/v1/appointments/:id/confirm`, `POST /api/v1/appointments/:id/cancel`, `POST /api/v1/appointments/:id/reschedule`, `POST /api/v1/appointments/:id/complete` (`Idempotency-Key` UUID wajib pada mutasi, lazy sweep atomik `REQUESTED` lewat `expiresAt -> EXPIRED` dan pelepas slot `HELD -> OPEN/CLOSED`, `FOR UPDATE` pada slot, catatan topik pra-sesi dibagikan ke pemesan & profesional/reviewer Sandbox serta terenkripsi AES-256-GCM terikat `(userId, appointmentId)`, reschedule atomik melepas slot lama dan menautkan `supersedesId`).
    - `F13 Messaging` (`WBS 5.4`, REST-first tanpa Socket.IO `wss://` demi stabilitas VPS DEPA, nol DM antar-pengguna, ketat untuk konteks assignment Karya `JOB` dan janji konsultasi `CONSULTATION`):
      - `POST /api/v1/conversations/for-assignment/:assignmentId` (`@Roles('USER', 'PARTNER')`, idempotent, hanya pekerja/mitra pemilik, `404` untuk pihak asing).
      - `GET /api/v1/conversations`, `GET /api/v1/conversations/:id/messages` (muatan awal tanpa `cursor`/`before` mengembalikan `limit` pesan terbaru urutan kronologis + `meta: { hasMore, prevCursor?, nextCursor? }`, `before` untuk riwayat lebih lama, `cursor` untuk polling pesan baru), `POST /api/v1/conversations/:id/messages` (idempoten lewat `clientMessageId` UUID, isi pesan teks biasa non-HTML `<`/`>` terenkripsi AES-256-GCM terikat `(conversationId, messageId)`, rate limit 20 pesan/menit per pengguna per percakapan -> `429` + `Retry-After`, otomatis `READ_ONLY` / `409` bila assignment `PAID`/`CANCELLED`/`EXPIRED` atau janji konsultasi selesai/batal), dan `POST /api/v1/conversations/:id/read`.
  - Catatan operasional rilis produksi (`WBS 7.7`): setelah cutover produksi, jalankan penambahan slot Sandbox hingga 31 Januari 2027 memakai akun `admin1@mulaipulih.my.id` ke `POST /api/v1/professional/slots` dengan `professionalId` masing-masing profil Sandbox; dan jangan ubah `APP_ENCRYPTION_KEY`/`KEY_VERSION` tanpa migrasi ulang ciphertext karena v1 memakai satu kunci aktif tanpa multi-key keyring.
  - Iqbal: semua endpoint sudah tersedia lewat `@pulih/contracts`. Untuk F06 di `/konsultasi`, wajib tampilkan badge Sandbox dan notice non-klinis dari field `sandboxNotice` & `nonClinicalNotice` serta jangan menghapus direktori bantuan resmi Healing119. Untuk F13 di workspace Karya/Konsultasi, gunakan REST polling berkala (tanpa WebSocket) dan kirim `clientMessageId` UUID unik per tombol kirim untuk proteksi double-submit.
  - Satria (DevOps): nol env baru di VPS (`APP_ENCRYPTION_KEY` & `KEY_VERSION` sudah terpasang); migrasi `db:migrate` ke `pulih-development` dijalankan Farros lebih dulu, lalu 1x rilis gabungan + backup drill (`56/56` tabel) ke `main` sebelum 14 Des 23.59 WIB.

## Pembaruan 9 Des 2026 (Larut Malam): Backend D-037 (F07 Recovery Circles), PR #97-#102 Merged

- PR #97 (`D-036` backend, `b9d99bc`), PR #98 (`F08` polish, `b3b0005`), PR #99 (`TDD.md` + `graphify`, `ef6eb21`), dan PR #102 (`D-036` FE Paket 1 `hide_streak` + `Payday Checklist`, `a0aa0dc`) seluruhnya sudah merged dan live di staging.
- Keputusan konsensus bulat `D-037` (Issue #103, disepakati Farros, Iqbal, dan Satria): membuka khusus **`F07 Recovery Circles`** (`PRD FR-07.1`, `TDD 4 / 5.4 / 6.2 / T07`) dengan batas keras tetap **14 Desember 2026 pukul 23.59 WIB** dan nol variabel env baru di VPS (`F06` booking & `F13` Messaging WSS tetap dibekukan).
- Implementasi backend `F07 Recovery Circles` di `dev-eln`:
  - Migrasi aditif `20261209163000_d037_recovery_circles` menambah `pulih_private.circles` (tanpa `DELETE` runtime, 4 circle dasar: `pemulihan`, `keluarga`, `keuangan`, `produktivitas`), `pulih_private.circle_members` (toggle `SELECT/INSERT/DELETE`), dan kolom opsional `posts.circle_id` (48 -> 50 tabel, `security-database.integration.spec.ts` diperbarui).
  - Kontrak baru di `@pulih/contracts` dan `TDD 6.2` (`no-store`, non-breaking terhadap `apps/web` eksisting):
    - `GET /api/v1/community/circles` (`@Roles('USER')`): daftar circle aktif dengan `memberCount` dan `joined`.
    - `POST /api/v1/community/circles/:id/join` & `DELETE /api/v1/community/circles/:id/join`: join/leave idempotent (`404` bila circle tidak ditemukan/nonaktif).
    - `GET /api/v1/community/posts?circleId=<uuid>`: filter post `APPROVED` per circle (tanpa `circleId` dan tanpa `bookmarkedOnly`, tetap menampilkan feed umum `circle_id IS NULL`; `bookmarkedOnly=true` tetap menampilkan semua bookmark milik sendiri).
    - `POST /api/v1/community/posts`: opsional `circleId` (wajib anggota circle aktif -> `403` jika belum join, `404` jika circle tidak ditemukan/nonaktif; tetap `PENDING`, tunduk pada kill switch `community_write_enabled`, filter NFKC/URL/kontak/promo, dan antrean `/moderation`).
    - `PostItemDto` dan `ModerationQueueItemDto` menyertakan opsional `circle?: { id, slug, title } | null`.
  - Iqbal: UI dipasang sebagai sub-tampilan/tab di `/cerita` lebih dulu setelah Paket 2 `D-036` (`user_skills`), Issue #100/#101, dan integrasi aset Issue #70 tuntas; kontrak bersifat non-breaking terhadap semua test fixture web eksisting.
  - Satria (DevOps): nol env baru VPS, migrasi `pulih-development` dijalankan oleh Farros sebelum deploy staging, lalu 1x rilis gabungan + backup drill (`50/50` tabel) ke `main` sebelum 14 Des 23.59 WIB.

## Pembaruan 9 Des 2026 (Malam): Backend D-036 (F05 Payday Checklist + WBS 5.1 hide_streak & user_skills), PR #94-#95 Merged

- `F08 Lapor Judol` (`D-035`, Issue #91) tuntas di sisi backend (`PR #94`, `7b81682`) dan frontend (`PR #95`, `11e6602`, setelah perbaikan 3 temuan review pada `3e112ea`), keduanya sudah `APPROVED`, lulus CI, dan di-merge ke `develop` (staging).
- Keputusan konsensus bulat `D-036` (Issue #96, disepakati Farros, Iqbal, dan Satria): membuka khusus **F05 Payday Checklist** (`PRD FR-05.3`) dan **WBS 5.1 / F12 ringan** (`hide_streak` `FR-12.1` / `D-028` + `user_skills` `FR-12.2`) dengan batas keras tetap **14 Desember 2026 pukul 23.59 WIB** dan nol variabel env baru di VPS. Modul P1 lain (`F06` booking, `F07` Circles, `F13` Messaging) tetap dibekukan.
- Implementasi backend `D-036` di `dev-eln`:
  - Migrasi aditif `20261209140000_d036_payday_and_progressive_benefits` menambah kolom `profiles.hide_streak BOOLEAN NOT NULL DEFAULT false`, enum `UserSkillSource`, dan 4 tabel di `pulih_private` (`user_skills`, `payday_plans`, `payday_plan_items`, `payday_check_completions`, 44 -> 48 tabel) dengan `CHECK` constraint lengkap, tanpa `DELETE` runtime pada `payday_plans`/`payday_plan_items` (`security-database.integration.spec.ts` diperbarui).
  - Kontrak baru di `@pulih/contracts` dan `TDD 6.2` (`no-store`):
    - `hide_streak`: `PATCH /api/v1/me` menerima opsional `hideStreak?: boolean`; `GET /api/v1/me` dan `GET /api/v1/dashboard` (`recovery.hideStreak`) mengembalikan `hideStreak: boolean` tanpa menghapus hitungan streak maupun milestone permanen di backend.
    - `user_skills`: `GET /api/v1/karya/my-skills`, `PUT /api/v1/karya/my-skills/:skillCode` (`level` 1..2 `SELF_DECLARED`, tolak >2 `422`, tolak menimpa `VERIFIED_WORK`/`ADMIN_VERIFIED` `409`), `DELETE /api/v1/karya/my-skills/:skillCode` (tolak `VERIFIED_WORK`/`ADMIN_VERIFIED` `409`), promosi otomatis `VERIFIED_WORK` saat assignment Karya dikonfirmasi `PAID` (kekambuhan tidak pernah menurunkan level), serta `skillMatch: { matchedCount, totalRequired, eligible }` non-blocking di `GET /api/v1/karya/jobs` & `GET /api/v1/karya/jobs/:id`.
    - `F05 Payday Checklist`: `GET /api/v1/finance/payday?cycleMonth=YYYY-MM` (default bulan lokal timezone profil, `isPaydayWindow` H-1 s.d. H+2 dengan clamping akhir bulan, `disclaimer` checklist manual non-transfer), `PUT /api/v1/finance/payday` (`Idempotency-Key`, `paydayDay` 1..31, `reminderOptIn`, `note?` AES-256-GCM, 1..15 item `label` + `targetIdr` string integer positif, soft-deactivate item lama via `active = false`), dan `PUT /api/v1/finance/payday/cycles/:cycleMonth/items/:itemId` (`Idempotency-Key`, `{ checked: boolean }`, tolak item asing `404`, tolak centang item nonaktif `409`).
  - Iqbal: PR ini juga menyelaraskan 1 baris fixture mock `hideStreak: false` di `apps/web/src/features/dashboard/dashboard-workspace.spec.tsx` agar typecheck monorepo tetap hijau; mohon ikut direview. UI disepakati bertahap: `hide_streak` + `Payday Checklist` dulu, lalu `user_skills`.
  - Satria (DevOps): nol env baru di VPS; migrasi `db:migrate` ke `pulih-development` dijalankan oleh Farros sebelum deploy staging, lalu rilis tunggal gabungan (`F08` + `D-036`) ke `main` sebelum 14 Des 23.59 WIB.

## Pembaruan 9 Des 2026: Backend F08 Lapor Judol (`D-035`), PR #86-#93 Merged

- Seluruh PR pasca-cutover P0 sudah `APPROVED`, lulus CI, dan di-merge: PR #86 (`4f490dd`), PR #87 (`0a17810`, header Caddy & guard monitor), PR #88 (`7e9db92`, copy `Username` + smoke `WBS 7.3`), PR rilis #89 (`8de4409` ke `main`, terdeploy di produksi dengan header Caddy aktif & `39/39` E2E lulus), PR #90 (`8510566`, verifikasi pasca-deploy & walkthrough README `WBS 7.6`), PR #92 (`eb97b95`, checklist WBS `7.1` 100% tercentang), dan PR #93 (`05fca65`, auto-bootstrap profil, menutup Issue #78).
- Keputusan konsensus `D-035` (Issue #91, disepakati Farros, Iqbal, dan Satria): membuka khusus 1 modul P1 yaitu **F08 Lapor Judol** dengan batas keras **14 Desember 2026 pukul 23.59 WIB**.
- Implementasi backend `F08 Lapor Judol` di `dev-eln` (`apps/api/src/modules/reporting/`):
  - Migrasi aditif `20261209090000_reporting_lapor_judol` menambahkan 4 enum (`GamblingReportCategory`, `GamblingReportStatus`, `GamblingReportChannel`, `GamblingReportReasonCode`) dan 3 tabel di `pulih_private` (`gambling_reports`, `report_evidences`, `report_status_histories`, 41 -> 44 tabel) dengan constraint XOR user/guest, tanpa `DELETE` runtime, dan `report_evidences`/`report_status_histories` append-only (`security-database.integration.spec.ts` diperbarui).
  - Kontrak baru di `@pulih/contracts` dan `TDD 6.2` (`no-store`, nol perubahan DTO Karya):
    - `POST /api/v1/reports/upload-sign` (`@Roles('USER')`, `PDF`/`JPEG`/`PNG` maks 5 MiB, 20/10 menit -> `429` + `Retry-After`)
    - `POST /api/v1/reports/:id/evidences/:evidenceId/sign-download` (`@Roles('USER', 'MODERATOR', 'ADMIN')`, pemilik atau moderator, TTL 300 dtk)
    - `POST /api/v1/reports` (`@OptionalAuth()`, header `Idempotency-Key` UUID; Guest teks saja tanpa lampiran menerima `guestTrackingToken` 256-bit sekali saja bila `enableTracking !== false`; User opsional maks 3 bukti terverifikasi `Storage.info()`; rate limit Guest 5/jam/IP, User 10/jam/profil -> `429` + `Retry-After`)
    - `GET /api/v1/reports/mine` (`@Roles('USER')`, cursor pagination maks 50)
    - `GET /api/v1/reports/:id` (`@OptionalAuth()`: pemilik, Moderator/Admin, atau Guest via header `X-Report-Token`; brute force dibatasi `(IP + reportId)` 10/15 menit & IP 30/15 menit -> `429` + `Retry-After`; ID asing atau token salah sama-sama `404`)
    - `GET /api/v1/moderation/gambling-reports` (`@Roles('MODERATOR', 'ADMIN')`, filter `status?`, menyertakan `duplicateCount` berbasis `HMAC-SHA256(REPORT_HMAC_KEY)` tanpa membuka pelapor lain, dan `isOwnReport`)
    - `POST /api/v1/moderation/gambling-reports/:id/transition` (`@Roles('MODERATOR', 'ADMIN')`, header `Idempotency-Key`, optimistic lock `revision` `409`, anti-self-moderation `403`, wajib `forwardingChannel` + `officialReference` pada `FORWARDED`/`EXTERNAL_UPDATE`).
  - Iqbal (UI `/lapor`, `/laporan-saya`, dan tab antrean laporan judol di `/moderation`): render `targetDisplay` dan `safeSummary` murni sebagai teks biasa non-klik (sudah di-defang server tanpa `http://`/`https://` aktif maupun HTML), tampilkan tombol salin ringkasan serta tautan resmi dari objek terpisah `officialChannel` (`https://aduankonten.id/` atau `https://cekrekening.id/`), kirim token pelacakan Guest lewat header `X-Report-Token` (jangan pernah di URL/query string), baca header `Retry-After` pada `429`, dan tampilkan tombol unduh bukti lewat `POST /reports/:id/evidences/:evidenceId/sign-download`.
  - Satria (DevOps): setelah PR backend ini di-merge ke `develop`, tidak ada variabel env baru di VPS (`REPORT_HMAC_KEY` dan `APP_ENCRYPTION_KEY` sudah terpasang di staging & produksi); migrasi `db:migrate` ke `pulih-development` dijalankan oleh Farros sebelum deploy staging, lalu ke `pulih-production` saat rilis `main` sebelum 14 Des 23.59 WIB.

## Pembaruan 8 Des 2026 (Sore): Cutover Produksi WBS 7.2 LIVE, Konten Awal, Penutupan Issue #35, dan PR #85

- Rilis produksi `WBS 7.2` resmi live di `https://mulaipulih.my.id` dan `https://api.mulaipulih.my.id/api/v1` (terhubung ke `pulih-production` Singapura `eblintpbhbzmifkswgxd`):
  - PR #82 (`c692a40`), PR #84 (`a1f8ff1`), dan PR rilis #83 (`2f1a3ae`, `develop -> main`) seluruhnya `APPROVED`, lulus CI, dan di-merge; seluruh workflow `main` (`CI`, `Release API Image`, `Release Web Image`) berstatus `SUCCESS`.
  - Issue #73, #74, #58 (persetujuan resmi WBS `7.1`), dan #35 (`D-034`, uji live Google OAuth produksi yang terverifikasi baik oleh Farros maupun Iqbal) seluruhnya resmi ditutup.
- Penyiapan operasional dan konten awal produksi (tanpa menyimpan kredensial di repository):
  - Penyelarasan kredensial runtime `pulih_runtime` di `pulih-production` menyelesaikan galat `503` awal sehingga `/dashboard` dan seluruh endpoint terautentikasi normal.
  - Empat akun operasional produksi (2 akun `ADMIN`, 1 akun mitra Sandbox, dan 1 akun uji `USER`) disiapkan dengan profil `ACTIVE` serta consent aktif (`terms 2026-11-30-v1`, `privacy 2026-12-07-v2`).
  - Konten awal produksi diterbitkan melalui endpoint resmi API produksi (bukan seed dev dan bukan insert SQL mentah, tercatat 14 baris audit operasional di `pulih_private.audit_logs`): 7 artikel edukasi `PUBLISHED` lintas 3 kategori via dual-review `D-023` (`author_id <> editorial_reviewer_id`), 1 mitra terverifikasi `Studio Sintetis Aksara (Sandbox)` (`demoOnly: true`, peran otomatis `["PARTNER", "USER"]`), dan 2 pekerjaan Karya Mode Sandbox Terlabel (`KRY-01`, `KRY-02`) berstatus `OPEN` dengan `fundingStatus: SANDBOX_FUNDED`, sementara `feature_flags.community_write_enabled` tetap `false` (`D-026`).
- PR #85 (`9e3c344`, Satria: penyaringan `uselibpqcompat` pada `infra/scripts/backup-and-restore-drill.sh` + tes unit `8/8 PASS` + bukti lengkap cutover `WBS 7.2` di `docs/release/wbs-7-7-production-runbook.md`) sudah `APPROVED` oleh Farros dan Iqbal serta di-merge ke `develop`.
- Langkah berikutnya:
  - Iqbal menuntaskan 7 tes Playwright bersesi `WBS 7.3` (memakai akun uji produksi lewat jalur privat) dan walkthrough Incognito `WBS 7.6`, serta PR minor copy `google-auth-button.tsx` dan Issue #78.
  - Satria menuntaskan Issue #70 (3 ilustrasi SVG lokal + `docs/design/ASSETS.md`), `WBS 6.3.1` (`Tester-04` dan `Tester-05`), video demo `WBS 7.4`, serta perpanjangan VPS DEPA sebelum 20 Desember 2026.
  - Farros menyelaraskan keputusan tim terkait cakupan akhir sebelum rekaman demo, memfinalisasi `README.md` (`WBS 7.5`, tautan video demo Google Drive), dan mengoordinasikan submission sebelum 18 Desember 2026 pukul 23.59 WIB.

## Pembaruan 8 Des 2026: Finalisasi Pra-Cutover WBS 7.1, 12 Template Email Figma, dan PR #68-#81

- Seluruh PR pra-cutover sudah `APPROVED`, lulus CI, dan di-merge ke `develop` (`7e8c426`):
  - PR #67 (`c7d839`, kartu & header auth + copy Google OAuth akurat), PR #68 (`edba650`, readiness Tahap B produksi Singapura), PR #69 (`925ec8f`, focus ring auth + E2E staging `39/39`), PR #71 (`67ac24e`, focus ring consent), PR #72 (`fbc2381`, laporan Design QA `51/51`, UAT 6 peran, dan runbook produksi `wbs-7-7`), PR #75 (`f32bd47`, penanganan galat layanan `/lupa-password`).
  - PR #77 (`5053c3b`, Issue #76 ditutup): backend `UsernameTakenException` (`HTTP 409`, `code: "USERNAME_TAKEN"`, `fields: [{ field: "username", ... }]`) pada `POST /api/v1/me/bootstrap` dan `PATCH /api/v1/me` tanpa membocorkan nilai input atau nama indeks DB.
  - PR #79 (`2d82fc4`): ekspor PNG (`40x40` transparan) dari trio SVG logo resmi Pulih (`pulih-mark.png`, `pulih-mark-inverse.png`, `pulih-mark-mono.png`) di `apps/web/public/brand/` dan pencatatan di `docs/design/ASSETS.md` karena Gmail memblokir SVG dan `data:image/png`.
  - PR #80 (`a070845`, Iqbal): perbaikan redirect konfirmasi email langsung ke `/onboarding` (menghilangkan kedipan `/dashboard`), penyeragaman label UI `Username`, dan perbaikan tata letak header auth/footer desktop. Keputusan Project Lead: naskah legal tetap pada `terms 2026-11-30-v1` dan `privacy 2026-12-07-v2` tanpa bump versi agar tidak memicu consent ulang menjelang WBS `7.2`.
  - PR #81 (`7e8c426`): penyelarasan pesan `409 USERNAME_TAKEN` di `api-exception.filter.ts` (dan 3 file tes) menjadi `"Username sudah dipakai."`.
- Pengaturan Supabase Auth & Email (`pulih-development` & `pulih-production`):
  - Memperbaiki Issue #74 (`Site URL` dev -> `https://dev.mulaipulih.my.id`, `Confirm signup` dev memakai `{{ .RedirectTo }}?token_hash={{ .TokenHash }}&type=email`, prod terkunci ke `{{ .SiteURL }}/auth/callback?...`).
  - Memverifikasi live Google OAuth staging (`Issue #35`, `auth.identities` terverifikasi), 6 akun UAT sintetis `@pulih.test` untuk Satria, 4 variabel `NEXT_PUBLIC_*` pada GitHub Actions Environment `production` menunjuk `eblintpbhbzmifkswgxd`, dan seluruh 12 template email autentikasi (`Confirm sign up`, `Invite user`, `Magic link`, `Change email address`, `Reset password`, `Reauthentication` di dev dan prod) mengikuti desain Figma `399:2` dengan logo PNG resmi yang sudah teruji masuk Primary Inbox Gmail di staging.
- Kesepakatan jadwal Issue #78 (auto-bootstrap profil pasca konfirmasi email): disetujui bersama Iqbal dikerjakan sesudah cutover produksi WBS `7.2` dan smoke test `7.3` tuntas (target sebelum rekaman video demo `WBS 7.4` tanggal 14 Desember) agar cutover produksi tidak menanggung risiko regresi pada jalur auth dan OAuth.
- `graphify update .` dijalankan ulang pada baseline `develop` `7e8c426` (`D-009`): `4.518` node, `12.893` edge, `233` komunitas (`graphify-out/graph.json` dan `graphify-out/GRAPH_REPORT.md` diperbarui).
- Langkah berikutnya: menunggu verifikasi silang Satria untuk menutup Issue #73 dan #74 serta konfirmasi jadwal di Issue #58, mengirim paket 16 baris `/opt/pulih/api.env` produksi Singapura lewat jalur privat, menandatangani approval WBS `7.1`, merge `develop -> main` untuk cutover `WBS 7.2`, lalu mengisi konten awal produksi (2 akun `ADMIN`, artikel edukasi dual-review `D-023`, dan 1-2 tugas Karya Mode Sandbox Terlabel `demoOnly=true`) sebelum smoke `7.3`, uji live Google OAuth produksi `#35`, video demo `7.4`, dan submission `7.5`.

## Pembaruan 7 Des 2026 (Sore): Tahap B Produksi Selesai, PR #63-#66 Merged, dan Review PR #67

- PR #62 (`WBS 6.2`, `35efdf1`), PR #63 (`D-034` & graphify, `0520258`), PR #64 (`#56` onboarding & akses bawah 18 tahun, `a7171c9`), PR #65 (`WBS 6.4` backup/restore, rollback digest, uptime monitor), dan PR #66 (`#35` Google OAuth opsional + callback batal/gagal + privasi `2026-12-07-v2`, `bf2c6f5`) seluruhnya sudah `APPROVED` dan merged ke `develop`.
- Keputusan `D-025` untuk #35: versi Kebijakan Privasi dinaikkan ke `2026-12-07-v2` (sementara `terms` tetap `2026-11-30-v1`). Update consent `e2e_wbs62` di `pulih-development` sengaja ditahan sampai Satria menaikkan `CONSENT_CURRENT_VERSIONS` staging ke `2026-12-07-v2` karena unique index `consents_one_active_per_purpose` hanya mengizinkan satu versi aktif per tujuan.
- Google Cloud Console (`pulih-516718`, status Audience `In production` External): perbaikan typo Authorized redirect URI dev (`callbac` -> `callback`) dan pendaftaran redirect URI produksi Singapura (`https://eblintpbhbzmifkswgxd.supabase.co/auth/v1/callback`) sudah disimpan.
- Tahap B pada `pulih-production` (`eblintpbhbzmifkswgxd`, Singapura) selesai dan terverifikasi penuh via `supabase_mcp`: `41/41` tabel `pulih_private`, `15/15` migrasi Prisma (`0` rollback), `5/5` role dasar ter-seed, `feature_flags.community_write_enabled = false`, least-privilege `pulih_runtime` terverifikasi (`audit_logs` & `consents` tanpa `DELETE`, `profiles` tanpa `DELETE`, `0` akses `anon`/`authenticated`/`PUBLIC`), `get_advisors(security)` = `0` ERROR / `0` WARN, password `postgres` dirotasi, `Confirm email` aktif, `Minimum password length = 8`, `URL Configuration` `https://mulaipulih.my.id`, template email anti-prefetch `token_hash`, Custom SMTP Brevo, dan provider Google OAuth produksi aktif. `Leaked Password Protection` terkonfirmasi terkunci Pro Plan pada Free Tier (`D-033`). Laporan dikirim ke Issue #58 dan #35 agar Satria siap masuk WBS `7.2`.
- PR #67 (Iqbal, `[F00]` kartu dan header halaman auth) sudah direview dengan `CHANGES_REQUESTED` pada 1 kalimat copy di `google-auth-button.tsx` (`"tidak disimpan"` -> `"tidak dipakai untuk profil Pulih"` agar akurat terhadap `auth.users.raw_user_meta_data` dan `docs/legal/privacy-v1.md`).

## Pembaruan 7 Des 2026: Produksi Singapura, D-034, PR #60-#62, dan Refresh Graphify

- PR #60 (`WBS 4.10` Keuangan UI) dan PR #61 (`WBS 4.11` copy `/bantuan`) sudah `APPROVED` dan merged ke `develop` (`dcf333f`); `dev-iqbal-followup` sudah dihapus bersih sehingga repo kembali 5 branch standar.
- PR #62 (`WBS 6.2` Playwright E2E P0 lawan staging): akun sintetis `e2e.wbs62@pulih.test` disiapkan di `pulih-development`, Iqbal menjalankan 30/30 lulus / 0 skip / 0 gagal (`fd202ff`), 3 CI hijau, dan PR #62 sudah `APPROVED` menunggu merge Iqbal.
- Proyek produksi Supabase baru `pulih-production` (`eblintpbhbzmifkswgxd`) sudah aktif di `ap-southeast-1` (Singapura, proyek Tokyo lama dihapus). Tahap A selesai & terverifikasi: role login `pulih_runtime` produksi aktif, `REVOKE EXECUTE ON FUNCTION public.rls_auto_enable() FROM PUBLIC, anon, authenticated` menghasilkan `0` temuan Security Advisor, dan bucket privat `pulih-private-uploads` terbuat. Menunggu Tahap B (`db:migrate` 15 migrasi + `db:seed` 5 role oleh Farros memakai `DIRECT_URL` sementara) serta aktivasi `Leaked Password Protection`.
- `D-034` dicatat di `docs/decisions.md` dan Issue #35: membuka khusus Google OAuth (#35) setelah PR #62 dan #56 dengan batas keras teruji live sebelum 13 Des 2026, sementara 6 item P1 berat menunggu P0 tuntas penuh.
- `graphify update .` dijalankan ulang pada `dcf333f` (`D-009`, memuat seluruh P0 termasuk F05 Keuangan UI): `4.412` node, `12.672` edge, `243` komunitas.

## Persiapan WBS 7.1 Kesiapan Produksi dan Penutupan WBS 6.5

- PR #55 (WBS 6.5, Opsi B, `D-031`, `D-032`) sudah `APPROVED` oleh Iqbal dan Satria serta di-merge ke `develop` (`c099c6f`) bersama PR #52 dan PR #53; `Release API Image`, `Release Web Image`, dan `CI` pada `develop` seluruhnya lulus.
- Pengukuran ulang live staging pasca-deploy `c099c6f` (`https://api-dev.mulaipulih.my.id`, 20 VU x 10s, `2026-12-05T18:26:50Z`, 0% error, 0 baris sisa) tercatat di `docs/performance/wbs-6-5-load-test-report.md`:
  - `public_reads_mix`: `192,0 rps` (+64%), `p95 = 232,6 ms` (-44%, lulus `< 500 ms`).
  - `authed_reads_mix`: `32,6 rps` (+196%), `p50 = 444,6 ms` (-74%), `p95 = 1.348,6 ms` (-45%).
  - `authed_finance_mutation`: `13,0 rps` (+113%), `p50 = 1.270,9 ms` (-58%), `p95 = 2.129,3 ms` (-44%).
- PR #57 (hasil ukur ulang WBS 6.5 dan checklist WBS 7.1) sudah `APPROVED` Satria dan di-merge ke `develop` (`79d4c47`); Issue #42 dan Issue #44 sudah ditutup dan WBS `1.9` disetujui ke `Selesai` untuk diperbarui Iqbal di sheet.
- Tindak lanjut WBS `7.1` dan `7.5` pada `dev-eln`:
  - `D-033` dicatat di `docs/decisions.md` (Scope Freeze P1 + keputusan pindah `pulih-production` ke `ap-southeast-1` Singapura berdasarkan RTT nyata VPS DEPA di Issue #58: Sydney `124 ms`, Tokyo `98 ms`, Singapura `30 ms`).
  - `docs/release/wbs-7-1-production-readiness.md` diperbarui dengan angka RTT nyata dan perbaikan nama env (`REPORT_HMAC_KEY`, `CORS_ORIGINS`, `DIRECT_URL` tidak masuk runtime).
  - Naskah legal (`docs/legal/terms-v1.md`, `docs/legal/privacy-v1.md`, `apps/web/src/features/legal/legal-documents.ts`) difinalisasi dari status draf ke aktif kompetisi TECHCOMFEST 2027 (selaras `D-026` dan `TDD 8.1`) dengan tes sinkronisasi otomatis baru di `apps/web/src/app/(public)/legal-routes.spec.tsx`.
  - `README.md` root diperbarui menyeluruh dari versi WBS 1.5 menjadi dokumentasi siap-juri (`WBS 7.5`, dengan placeholder jujur untuk URL produksi WBS 7.2 dan video demo WBS 7.4).
- Checklist kesiapan produksi, audit 15 migrasi Prisma, audit `pulih-production` (`nhcyqfrwahpmjenxcdbp`), tindak lanjut Security Advisor, dan gerbang scope freeze P0 untuk WBS `7.1` ditulis di `docs/release/wbs-7-1-production-readiness.md`.
- Keputusan tim di GitHub:
  - Issue #54 (Gagasan Asisten FAQ AI): ditutup dengan konsensus bulat ditunda ke pasca-final (setelah 27 Januari 2027).
  - Issue #56 (Tindak lanjut #44): konsensus bulat memilih Pilihan A (pertahankan `18+` untuk akun + copy ramah jalur tanpa akun di `/register`) dan usulan bersih Iqbal (prefill nama samaran dari `user_metadata`, auto-detect zona waktu IANA tanpa dropdown jam, consent tetap eksplisit `D-025`, dikerjakan sesudah WBS `4.10` Keuangan UI dan uji live #44).

## Serah terima WBS 6.5 Load Test, Review Query/Index, dan Gate G03

- PR #50 (WBS 6.1) sudah di-merge ke `develop` (`8960d36`), `dev-eln` sudah disinkronkan ke `8960d36`, dan WBS `6.1` / `6.1.1` / `6.1.2` sudah ditandai `Selesai`.
- WBS `6.5` (`6.5.1`, handoff ke Satria) selesai diukur secara nyata pada staging live (`https://api-dev.mulaipulih.my.id`) dan database `pulih-development`:
  - Skrip beban reproduktif baru: `apps/api/scripts/load-test-p0.mjs` (`LOAD_TEST_BASE_URL`, `LOAD_TEST_VUS`, `LOAD_TEST_DURATION_SEC`, opsional `LOAD_TEST_BEARER_TOKEN`).
  - Laporan lengkap dan jujur: `docs/performance/wbs-6-5-load-test-report.md`.
  - Ringkasan hasil nyata (`20 VU x 10s`, 6 Des 2026, 0 baris sisa):
    - `public_reads_mix`: `1.207` req, `117,2 rps`, `0%` error, `p95 = 415,7 ms` (LULUS `PRD NFR-04 < 500 ms`).
    - `authed_reads_mix`: `129` req, `11,0 rps`, `0%` error, `p95 = 2.468,7 ms` (MELEBIHI target `< 500 ms`).
    - `authed_finance_mutation`: `80` req, `6,1 rps`, `0%` error, `p95 = 3.824,4 ms` (MELEBIHI target `< 1.000 ms`).
  - Audit `EXPLAIN (ANALYZE, BUFFERS)` memastikan 4 query baca P0 utama (`articles`, `jobs`+`partners`, `transactions`, `posts`) seluruhnya memakai `Index Scan` / `Bitmap Index Scan` (`0,102 ms` sampai `6,897 ms`, tanpa `Seq Scan`). Akar masalah latensi terautentikasi ada pada pool default `PrismaPg` (`max: 10`), beberapa round-trip WAN berurutan di `AuthGuard` (`profile` + `roles` + `consents` + panggilan HTTPS `supabase.auth.getUser()` di setiap mutasi), serta jarak wilayah VPS DEPA ke Supabase Sydney (`ap-southeast-2`).
  - Optimasi backend Opsi B diterapkan di `dev-eln` (tanpa migrasi DB dan tanpa perubahan kontrak API): pool `PrismaPg` default `max: 20` (`DATABASE_POOL_MAX`), konsolidasi `AuthService.authenticate` menjadi 1 `$queryRaw` untuk `profiles` + `roles` + consent wajib aktif (`terms`, `privacy`), serta cache memori `EmailVerifier` 60 detik (`EMAIL_VERIFIER_CACHE_TTL_MS`, key `SHA-256(token + "\0" + subject)`, gagal tidak pernah di-cache). Pengukuran ulang ke live staging dilakukan setelah PR di-merge dan di-deploy ke VPS DEPA.
  - Satria (WBS `6.3` / `6.4` / `7.1`): jalankan `docker stats --no-stream` saat menembak ulang `apps/api/scripts/load-test-p0.mjs` ke staging setelah deploy untuk melengkapi baseline RAM/CPU VPS dan memverifikasi penurunan p95, periksa RTT dari VPS DEPA ke `pulih-production` (`ap-northeast-1` Tokyo) sebelum migrasi produksi pertama, serta tindak lanjuti peringatan platform Supabase (`auth_leaked_password_protection` dan `public.rls_auto_enable()`) pada WBS `7.1`.
- Pembersihan minor dan keputusan gate yang ikut dirapikan di branch yang sama:
  - Catatan review Satria PR #45: `canImport` pada `GET /finance/import-karya` kini ikut memeriksa `payment.amountIdr > 0n`, dan `FinanceKaryaImportItemDto.importedTransactionId` memakai `@ApiProperty` nullable (kontrak `@pulih/contracts` diregenerasi).
  - Catatan review Satria PR #50: flag tes opt-in `WBS61_SECURITY_DB_TEST=1` dan `WBS61_CONCURRENCY_TEST=1` (serta env tuning WBS 6.5) didokumentasikan di `docs/SETUP.md`.
  - Gate G03 resmi dicatat sebagai `D-031` di `docs/decisions.md` (mode Sandbox Terlabel untuk submission 18 Des).
  - Gate G02 (`WBS 2.7` / `2.12`) resmi dikunci pada jalur fallback `REFLECTION_ONLY` tanpa skor klinis sesuai konfirmasi Satria di Issue #51 dan dicatat sebagai `D-032` di `docs/decisions.md` (Issue #51 ditutup).

## Sinkronisasi develop dan refresh graphify

- PR #45 (WBS 4.9) sudah di-merge ke `develop` sebagai merge commit `df7a16f` setelah APPROVED oleh Satria dan Iqbal serta tiga CI hijau. `dev-eln` di-fast-forward ke `df7a16f`, jadi sekarang sama dengan `develop` (termasuk PR #46 dan PR #47 yang sudah masuk).
- `graphify update .` dijalankan pada `df7a16f`: 4178 node, 11768 edge, 240 komunitas. `graphify-out/graph.json` dan `graphify-out/GRAPH_REPORT.md` sudah di-commit di PR #50. Ekstraksi semantik dokumen belum diulang karena tidak ada kunci Gemini, jadi nama komunitas baru memakai nama hub.
- WBS 6.1.1 dan 6.1.2 masuk PR #50 (`[6.1] Security hardening suites and P0 concurrency verification`) dengan tiga suite baru di `apps/api/test/`: `security-hardening.e2e-spec.ts`, `security-database.integration.spec.ts`, dan `p0.concurrency.integration.spec.ts`. Hasil yang benar-benar dijalankan: e2e keamanan 4 tes lulus, integrasi P0 dan database 7 tes lulus dalam 34,68 detik pada Supabase dev, `lint` dan `typecheck` exit 0. Status PR masih menunggu review dan CI.

## Serah terima F04+F05 Impor Opsional Pembayaran Karya ke Keuangan WBS 4.9

- WBS 4.9.1 (impor opsional pembayaran Karya `PAID` ke ledger keuangan pribadi dengan konfirmasi eksplisit dan idempotensi sumber) selesai diimplementasikan di `dev-eln` sesuai `PRD FR-04.4 / FR-05.1 / AC-05` dan `TDD 4.5 / 4.6 / 5.2 / 6.2` (tanpa migrasi DB baru; memakai indeks unik parsial `transactions_active_source_uidx` dan kategori sistem `KARYA` dari migrasi `20261204033000_finance_ledger`):
  - Kontrak API baru di `@pulih/contracts` (`@Roles('USER')`, `no-store`):
    - `GET /finance/import-karya`: daftar pembayaran Karya terkonfirmasi (`CONFIRMED` / `PAID`) milik pekerja sendiri (maks 50) beserta `demoOnlySnapshot`, `canImport`, dan `importedTransactionId` (`null` jika belum diimpor atau sudah di-void). Privat per pekerja dan tidak pernah dibuka ke mitra.
    - `POST /finance/import-karya/:paymentId` (`Idempotency-Key` UUID): body `confirmImport: true` (wajib `true`, selain itu `422`), opsional `occurredOn` (default tanggal lokal `confirmedAt` sesuai timezone profil, tolak masa depan `422`), dan opsional `note` (dienkripsi AES-256-GCM, default `Impor Karya: <titleSnapshot>`). Kunci `job_payments` `FOR UPDATE`, tolak asing (`404`), tolak sandbox `demoOnlySnapshot = true` (`422`), tolak belum `CONFIRMED`/`PAID` (`409`). Retry dengan `Idempotency-Key` sama maupun key baru saat transaksi masih aktif mengembalikan transaksi yang sama dengan `alreadyImported: true` tanpa duplikasi.
  - Hardening tambahan dari catatan review PR #38 dan PR #39:
    - `POST /finance/transactions/:id/void` kini menolak `replacement` pada transaksi bersumber `KARYA` (`422`) untuk mencegah hitung ganda jika pekerja mengimpor ulang `paymentId` yang sama setelah void polos.
    - Replay idempotency pada `recordDebtPayment` dan `voidDebtPayment` kini ikut memeriksa kecocokan `payment.debtId === debt.id`.
  - Iqbal (WBS 4.6 & 4.10 UI): di `/keuangan` (atau panel konfirmasi bayar `/karya/saya`), panggil `GET /finance/import-karya` untuk menampilkan daftar pembayaran Karya terkonfirmasi milik user; nonaktifkan tombol impor untuk item `demoOnlySnapshot === true` (beri label jujur bahwa pekerjaan sandbox tidak masuk catatan keuangan nyata) dan item yang sudah punya `importedTransactionId`; selalu minta centang/konfirmasi eksplisit user sebelum mengirim `{ confirmImport: true }` ke `POST /finance/import-karya/:paymentId`; bila ingin memperbaiki tanggal/catatan transaksi bersumber `KARYA`, arahkan user void tanpa `replacement` lalu impor ulang.
- Seluruh backend P0 Karya dan Keuangan (WBS 4.1–4.4, 4.7–4.9) selesai. Lanjutan berikutnya: hardening, review PR frontend/infra, dan kesiapan M3 / M4 (termasuk tes konkurensi PostgreSQL nyata di `6.1.2`).

## Serah terima F05 Keuangan Debt Planner, Pembayaran Atomik, Proyeksi, dan Goal WBS 4.8

- WBS 4.8.1 (F05 Keuangan — utang terenkripsi, pembayaran utang atomik tanpa pengurangan ganda, proyeksi jujur, dan alokasi tujuan dana) selesai diimplementasikan di `dev-eln` sesuai [rancangan 2026-12-04](../superpowers/specs/2026-12-04-wbs-4-8-finance-debts-goals-design.md), `PRD FR-05.2 / FR-05.3 / AC-05`, dan `TDD 4.6 / 5.3 / 6.2`:
  - Migrasi `20261204204500_finance_debts_goals` menambahkan 2 enum (`DebtStatus`, `FinancialGoalStatus`) dan 4 tabel di `pulih_private` (`debts`, `debt_payments`, `financial_goals`, `goal_allocations`) dengan constraint konsistensi nominal/status dan hak `pulih_runtime` tanpa `DELETE`.
  - Kontrak API baru di `@pulih/contracts` (`@Roles('USER')`, `no-store`): `GET/POST /finance/debts`, `POST /finance/debts/:id/payments`, `POST /finance/debts/:id/payments/:paymentId/void`, `GET /finance/debts/:id/projection`, `GET/POST /finance/goals`, `PATCH /finance/goals/:id`, `POST /finance/goals/:id/allocations`, dan `POST /finance/goals/:id/allocations/:allocationId/void`.
  - Iqbal (WBS 4.10 Keuangan UI): kirim nominal `principalIdr`, `interestIdr`, `feeIdr`, `targetIdr`, `amountIdr` sebagai string integer bulat; pakai `POST /finance/debts/:id/payments/:paymentId/void` (bukan `/finance/transactions/:id/void`) untuk membatalkan pembayaran utang; pada kalkulator proyeksi utang, selalu tampilkan `label` dan `disclaimer` dari backend (tampilkan `supportReferral` saat `isDeficit === true` dan jangan menampilkan estimasi bulan saat `projectionKind === "INTEREST_NOT_PROJECTED"`); pada kartu tujuan dana, pakai `displayPercent` untuk progress bar dan tampilkan `rawPercent` + `goal.disclaimer` secara eksplisit (bukan saldo rekening bank).
- Lanjutan berikutnya: WBS 4.9 (impor opsional pembayaran Karya `PAID` ke ledger keuangan dengan consent eksplisit dan idempotensi sumber).

## Serah terima F05 Keuangan Ledger Transaksi IDR dan Summary WBS 4.7

- WBS 4.7.1 (F05 Keuangan — ledger transaksi IDR, kepemilikan ketat, void+replacement atomik, dan summary periode) selesai diimplementasikan di `dev-eln` sesuai [rancangan 2026-12-04](../superpowers/specs/2026-12-04-wbs-4-7-finance-ledger-design.md), `PRD FR-05.1 / FR-05.4 / AC-05`, dan `TDD 4.6 / 5.3 / 6.2`:
  - Migrasi `20261204033000_finance_ledger` menambahkan 2 enum (`TransactionDirection`, `TransactionSourceType`) dan 2 tabel di `pulih_private` (`transaction_categories` dengan 10 kategori sistem awal termasuk `GAMBLING_LOSS` privat; `transactions` dengan `BIGINT amount_idr > 0`, enkripsi catatan, partial unique index sumber & replacement, serta tanpa `DELETE` runtime).
  - Kontrak API baru di `@pulih/contracts` (`@Roles('USER')`, `no-store`): `GET /finance/categories`, `GET /finance/transactions`, `POST /finance/transactions` (`Idempotency-Key`), `POST /finance/transactions/:id/void` (`Idempotency-Key`, mendukung `replacement` atomik), dan `GET /finance/summary`.
  - Iqbal (WBS 4.10 Keuangan UI): kirim `amountIdr` sebagai string integer positif tanpa titik/koma (`"250000"`), kirim `Idempotency-Key` UUID pada tambah transaksi dan void/koreksi, tampilkan `summary.disclaimer` secara eksplisit (bukan saldo rekening bank/dompet), tampilkan defisit negatif jujur saat `summary.isDeficit === true`, serta tampilkan `gamblingExpenseIdr` hanya pada kartu privat pengguna sendiri. Untuk koreksi nominal/kategori, panggil `POST /finance/transactions/:id/void` dengan `reason` + objek `replacement` agar transaksi lama di-void dan pengganti tercatat atomik tanpa double-counting.
- Lanjutan berikutnya: WBS 4.8 (Debt planner, pembayaran utang atomik tanpa pengurangan ganda, proyeksi jujur, dan alokasi goal) serta WBS 4.9 (impor opsional pembayaran Karya `PAID` ke ledger).

## Serah terima Karya Signed Upload Privat, Bukti Bayar, dan Konfirmasi Pekerja WBS 4.4 (F04)

- WBS 4.4.1 (F04 Karya — signed upload/download privat, bukti pembayaran mitra, dan konfirmasi pekerja) selesai diimplementasikan di `dev-eln` sesuai [rancangan 2026-12-04](../superpowers/specs/2026-12-04-wbs-4-4-karya-payments-uploads-design.md), `PRD FR-04.4 / AC-04`, `TDD 4.5 / 5.2 / 6.2 / 8`, dan `D-029` (tanpa migrasi DB baru; memakai tabel `pulih_private.job_payments` dari WBS 4.3):
  - Kontrak API baru di `@pulih/contracts` (`no-store`): `POST /uploads/sign` (rate limit 20/10 menit `429`), `POST /uploads/sign-download` (peserta atau admin pada sengketa `OPEN`), `POST /karya/assignments/:id/payment-proof` (`Idempotency-Key`), dan `POST /karya/assignments/:id/confirm-payment` (`Idempotency-Key`).
  - Allowlist disempitkan ketat sesuai `TDD 8` (`D-029`, tanpa WEBP, DOCX, XLSX, ZIP): submission menerima PDF/JPEG/PNG/TXT/CSV (maks 10 MiB); bukti bayar menerima PDF/JPEG/PNG (maks 5 MiB).
  - `StorageService` memakai `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, dan `STORAGE_PRIVATE_BUCKET` (default `pulih-private-uploads`, fail-closed `503` saat belum dikonfigurasi atau terjadi error transport/timeout, TTL download maks 300 detik, tanpa menulis URL/token ke log).
  - `createSubmission` dan `submitPaymentProof` memverifikasi objek nyata di luar transaksi DB lewat `Storage.info()` (keberadaan objek `NoSuchKey`/404 -> `422`, ukuran byte aktual `1..maxBytes`, serta kecocokan `contentType` terhadap allowlist dan ekstensi). Magic-byte sniffing, strip EXIF, dan pembersihan upload yatim dicatat sebagai agenda hardening pasca-MVP (`D-029`).
  - Iqbal (WBS 4.6 Karya UI): batasi pemilih file (`accept`) ke PDF/JPEG/PNG/TXT/CSV (submission) dan PDF/JPEG/PNG (bukti bayar); selalu mulai unggahan dari `POST /uploads/sign` (`expiresInSeconds: 120` hanyalah petunjuk UI) -> `PUT` file langsung ke `uploadUrl` (atau SDK `uploadToSignedUrl` dengan `token`) -> kirim `objectKey` hasil server ke `POST /karya/assignments/:id/submissions` atau `POST /karya/assignments/:id/payment-proof` (`amountIdr` persis sama dengan `rewardSnapshot`). Untuk mengunduh/pratinjau lampiran privat, panggil `POST /uploads/sign-download` dan jangan pernah menyimpan `downloadUrl` ke state permanen/URL. Tombol konfirmasi terima bayar worker memanggil `POST /karya/assignments/:id/confirm-payment` saat status `PROOF_SUBMITTED`.
  - Satria (staging/prod VPS): tambahkan `STORAGE_PRIVATE_BUCKET=pulih-private-uploads` bersama `SUPABASE_SERVICE_ROLE_KEY` proyek terkait pada `/opt/pulih/staging/api.env` (pastikan bucket `pulih-private-uploads` berstatus Private dengan allowlist MIME diselaraskan ke PDF, JPEG, PNG, TXT, CSV).
- Seluruh backend P0 Karya (WBS 4.1–4.4) selesai. Lanjutan berikutnya: WBS 4.7 (F05 Keuangan — ledger transaksi IDR, ownership, summary).

## Serah terima Karya Submission, Review, Revisi Terbatas, dan Dispute WBS 4.3 (F04)

- WBS 4.3.1 (F04 Karya — submission berversi, review mitra, batas revisi, dan alur sengketa) selesai diimplementasikan di `dev-eln` sesuai [rancangan 2026-12-03](../superpowers/specs/2026-12-03-wbs-4-3-karya-submissions-disputes-design.md), `PRD FR-04.3`, dan `TDD 4.5 / 5.2 / 6.2`:
  - Migrasi `20261203173000_karya_submissions_disputes` menambahkan 3 enum (`JobReviewDecision`, `JobPaymentStatus`, `JobDisputeStatus`) dan 5 tabel di `pulih_private` (`job_submissions`, `job_submission_files`, `job_reviews` append-only; `job_payments`, `job_disputes` tanpa `DELETE` runtime + partial unique index `job_disputes_open_assignment_uidx`).
  - Kontrak API baru di `@pulih/contracts` (`no-store`, `Idempotency-Key` UUID pada semua mutasi `POST`): `POST /karya/assignments/:id/submissions`, `POST /karya/submissions/:id/review`, `POST /karya/assignments/:id/disputes`, `GET /admin/disputes`, dan `POST /admin/disputes/:id/resolve`. `GET /karya/assignments/:id` kini juga mengembalikan `submissions` (beserta `files` dan `review`), ringkasan `payment`, dan `disputes`.
  - Poles minor PR #29 (catatan Satria): `POST /karya/jobs/:id/claim` sekarang mengembalikan `404` untuk pekerjaan `DRAFT`/`REVIEW`/`UNFUNDED` atau mitra non-`VERIFIED` agar konsisten dengan `GET /karya/jobs/:id`.
  - Iqbal (WBS 4.5 & 4.6 Karya UI): tampilkan seluruh riwayat versi submission di workspace assignment (`/karya/saya` dan `/partner`), cek `revisionsUsed < revisionLimitSnapshot` untuk menonaktifkan opsi `REVISE` saat jatah revisi habis (backend tetap menolak `422`), wajibkan input `reason` minimal 5 karakter saat mitra memilih `REVISE`/`REJECT`, dan tampilkan status `payment` (`AWAITING`/`DISPUTED`) serta panel sengketa bila assignment sedang `DISPUTED`. Untuk file lampiran, format `objectKey` privat adalah `karya/assignments/<assignmentId>/submissions/<nama-file>` (endpoint signed upload menyusul di WBS 4.4).
- Lanjutan berikutnya: WBS 4.4 (signed upload privat, upload bukti bayar mitra `POST /karya/assignments/:id/payment-proof`, dan konfirmasi pembayaran pekerja `POST /karya/assignments/:id/confirm-payment`).

## Koordinasi Gate G02 dan WBS 2.12 (Skrining Kenali Diri — F09)

- Untuk Satria (`WBS 2.12` / Gate G02, tenggat keputusan keras **6 Des 2026**):
  - Jika berkonsultasi ke psikolog berizin untuk meninjau skrining, gunakan instrumen baku **PGSI** (Problem Gambling Severity Index, 9 pertanyaan, skala 0–3, rentang 0 / 1–2 / 3–7 / 8+, sitasi Ferris & Wynne 2001) dalam terjemahan Bahasa Indonesia — jangan meminta skor numerik untuk 6 pertanyaan refleksi buatan sendiri.
  - Minta 3 hal tertulis dari psikolog: (1) ketepatan terjemahan Bahasa Indonesia 9 item PGSI agar tidak menghakimi, (2) keamanan teks interpretasi 4 rentang skor agar murni non-diagnostik dan mengarah ke bantuan resmi (Healing119 / profesional), serta (3) sekalian cek cepat 6 pertanyaan refleksi fallback `/skrining` dan 5 panduan bantu diri `/jeda`.
  - Batas waktu keputusan: bila catatan persetujuan tertulis masuk paling lambat **6 Des 2026**, Farros lanjutkan WBS `2.7` Tahap B (`APPROVED_INSTRUMENT` + `POST/GET /screening/attempts`) setelah jalur kritis Karya P0 selesai. Jika lewat 6 Des belum ada persetujuan tertulis, submission lomba 18 Des resmi dikunci pada mode aman `REFLECTION_ONLY` tanpa skor klinis (akan dicatat sebagai keputusan di `docs/decisions.md`).

## Serah terima Karya Atomic Claim & Assignment Workspace WBS 4.2 (F04)

- WBS 4.2.1 (F04 Karya — atomic claim, kuota slot terakhir, dan immutable assignment snapshot) selesai diimplementasikan di `dev-eln` sesuai [rancangan 2026-12-03](../superpowers/specs/2026-12-03-wbs-4-2-karya-claim-design.md) dan TDD 4.5, 5.2, 6.2:
  - Migrasi `20261203163000_karya_assignments` menambahkan enum `JobAssignmentStatus` (12 status penuh TDD 5.2), tabel `pulih_private.job_assignments` (seluruh kolom snapshot immutable + `UNIQUE (job_id, worker_id)`), dan tabel append-only `pulih_private.job_status_events` (`SELECT, INSERT` saja untuk `pulih_runtime`).
  - Kontrak API baru di `@pulih/contracts` (`no-store`): `POST /karya/jobs/:id/claim` (`Idempotency-Key`, error `409 SLOT_UNAVAILABLE` saat kursi penuh/kedaluwarsa, tolak self-claim `403`), `GET /karya/assignments` (`roleView?`, `jobId?`, `status?`, cursor), `GET /karya/assignments/:id` (peserta saja, beserta `events`), dan `POST /karya/assignments/:id/start` (`ASSIGNED -> IN_PROGRESS`).
  - Poles minor PR #27 ikut masuk: filter `referral berbayar`, tolak `\u0000` pada `note` admin, row lock `FOR UPDATE OF j, p`, dan query pencarian `q?` pada `GET /karya/jobs`.
  - Iqbal (WBS 4.5 & 4.6 Karya UI): tangani error `409` dengan `error.code === "SLOT_UNAVAILABLE"` pada tombol klaim untuk menampilkan info kuota penuh dan muat ulang detail job; selalu baca `rewardSnapshot`, `deadlineSnapshot`, `criteriaSnapshot`, `demoOnlySnapshot`, dan `nonEscrowNotice` di workspace `/karya/saya` dan `/partner` (bukan dari objek job aktif).
- Lanjutan berikutnya: WBS 4.3 (submission versi, review, revisi terbatas, dan dispute) dan WBS 4.4 (bukti bayar privat, konfirmasi pekerja, signed upload).

## Serah terima Karya Foundation WBS 4.1 (F04)

- WBS 4.1.1 (F04 Karya — partner verification, funding review, job draft & publish) selesai diimplementasikan di `dev-eln` sesuai [rancangan 2026-12-03](../superpowers/specs/2026-12-03-wbs-4-1-karya-design.md), `PRD FR-04.1`, `TDD 4.5 / 5.2 / 6.2`, dan Gate G03:
  - Migrasi `20261203150000_karya_foundation` menambahkan 4 tabel di `pulih_private` (`partners`, `skills` dengan 6 seed kompetensi awal, `jobs`, `job_skill_requirements`) beserta hak minimal `pulih_runtime`.
  - Kontrak API baru di `@pulih/contracts` (`no-store`, `rewardIdr` string integer tanpa float): `GET /karya/skills`, `GET /karya/jobs`, `GET /karya/jobs/:id`, `GET/POST /partner/profile`, `GET/POST /partner/jobs`, `GET/PATCH /partner/jobs/:id`, `POST /partner/jobs/:id/submit-review`, `POST /partner/jobs/:id/close`, `GET /admin/partners`, `POST /admin/partners/:id/decision`, `GET /admin/jobs`, dan `POST /admin/jobs/:id/decision`.
  - Pengajuan mitra melalui `POST /partner/profile` (`@Roles('USER')`, status `PENDING`) otomatis memberikan role `PARTNER` saat disetujui Admin (`APPROVE`), menolak self-verification/self-approval (`403`), dan otomatis menutup semua job `OPEN` ke `CLOSED` saat mitra di-`SUSPEND`.
  - Publikasi job (`APPROVE`) mewajibkan konsistensi `demoOnly` vs `fundingStatus` (`SANDBOX_FUNDED` untuk sandbox, `CONFIRMED` untuk live), melarang job `UNFUNDED` tayang, dan menyertakan `fundingLabel` + `nonEscrowNotice` eksplisit.
  - Iqbal (WBS 4.5 Karya UI): tampilkan badge `demoOnly` / `fundingLabel` dan `nonEscrowNotice` di daftar dan detail `/karya`, kirim `rewardIdr` sebagai string integer (`"20000"`), kirim `revision` saat `PATCH /partner/jobs/:id` (hanya status `DRAFT`), dan kirim `Idempotency-Key` UUID untuk seluruh aksi `POST`.
- Lanjutan berikutnya: WBS 4.2 (atomic claim, kuota slot terakhir, dan immutable assignment snapshot).

## Serah terima Moderation Center WBS 3.2 (F14)

- WBS 3.2.1 dan 3.2.2 (F14 Moderation Center) selesai diimplementasikan di branch `dev-eln-3-2` (dipisah dari `dev-eln` agar PR #23 WBS 3.1 tetap bersih) sesuai [rancangan 2026-12-03](../superpowers/specs/2026-12-03-wbs-3-2-moderation-design.md) dan TDD 4.4, 5.4, 6.2:
  - Migrasi `20261203090000_moderation_actions` menambahkan tabel `pulih_private.moderation_actions` (`SELECT, INSERT` append-only untuk `pulih_runtime`) dan kolom `issued_by`/`revoked_by` pada `pulih_private.sanctions`.
  - Filter teks komunitas diperkuat terhadap tautan tersamarkan (`hxxps://`, spasi di `bit . ly /`, `wa . me /`, `domain . bet`) tanpa false positive angka desimal, tanda baca kalimat, atau `119`.
  - Kontrak API baru di `@pulih/contracts` (`@Roles('MODERATOR', 'ADMIN')`, `no-store`): `GET /moderation/queue`, `POST /moderation/cases/:targetId/decision`, `POST /moderation/reports/:id/dismiss`, `GET/POST /moderation/sanctions`, `POST /moderation/sanctions/:id/revoke`, `GET/PUT /moderation/feature-flags/community-write`, dan `GET /moderation/audit-logs`.
  - `PostItemDto` menambahkan `latestModerationReasonCode: string | null` (diisi hanya untuk pemilik pada `/community/posts/mine` dan detail milik sendiri saat `REJECTED`/`REMOVED`, tanpa membuka identitas moderator).
  - Iqbal (WBS 3.4 Moderation workspace UI): pakai `scope=POST|COMMENT|REPORT` untuk tab antrean (`scope=COMMENT` sudah menyertakan `targetBody`/`targetStatus` post induk dan `parentBody` jika balasan), kirim `Idempotency-Key` UUID dan `reasonCode` dari union enum resmi di `@pulih/contracts` (`APPROVED_SAFE`, `PROMO_GAMBLING`, `EXTERNAL_LINK_OR_CONTACT`, `HARASSMENT`, `SELF_HARM_CONCERN`, `SPAM`, `NEEDS_MORE_CONTEXT`, `POLICY_VIOLATION`, `NO_VIOLATION`, `APPEAL_ACCEPTED`, `MODERATOR_ON_DUTY`, `NO_MODERATOR_AVAILABLE`, `OTHER`) pada seluruh mutasi moderasi/sanksi/kill switch, tampilkan `reporterNote` di tab laporan tanpa mencari nama pelapor (sengaja tidak dikirim), dan pakai `GET/PUT /moderation/feature-flags/community-write` untuk tombol darurat mode baca-saja.

## Serah terima Ruang Cerita WBS 3.1 (F02)

- WBS 3.1.1 (F02 Ruang Cerita) selesai diimplementasikan di `dev-eln` sesuai [rancangan 2026-12-03](../superpowers/specs/2026-12-03-wbs-3-1-community-design.md) dan TDD 4.4, 5.4, 6.2:
  - Migrasi `20261203050000_community_foundation` menambahkan 8 tabel di `pulih_private` (`feature_flags`, `posts`, `comments`, `reactions`, `bookmarks`, `user_blocks`, `content_reports`, `sanctions`) dengan hak minimal `pulih_runtime` (tanpa `DELETE` pada `posts`, `comments`, `content_reports`, `sanctions`).
  - Kill switch `community_write_enabled` di `pulih_private.feature_flags` bernilai awal `false` (*fail-closed*). Saat mati, `POST/PATCH /community/posts` dan `POST /community/posts/:id/comments` mengembalikan `503 COMMUNITY_WRITE_DISABLED`, sementara baca feed, kiriman sendiri, hapus kiriman sendiri, support, bookmark, block, dan report tetap aktif.
  - Kontrak API baru di `@pulih/contracts`: `GET /community/status`, `GET /community/posts`, `GET /community/posts/mine`, `GET /community/posts/:id`, `POST /community/posts`, `PATCH/DELETE /community/posts/:id`, `GET/POST /community/posts/:id/comments`, `PUT/DELETE /community/posts/:id/support`, `PUT/DELETE /community/posts/:id/bookmark`, `GET /community/blocks`, `PUT/DELETE /community/blocks/:userId`, dan `POST /community/reports`.
  - Iqbal (WBS 3.3 Ruang Cerita UI): baca `GET /community/status` untuk menampilkan banner mode baca-saja (`writeEnabled === false`) atau status suspend, pakai `GET /community/posts/mine` untuk tab/bagian "Kiriman saya" (status `PENDING`/`APPROVED`/`REJECTED`), kirim `Idempotency-Key` UUID pada buat post, komentar, dan laporan, serta tampilkan pesan jelas saat `422` (tautan eksternal/nomor kontak/promosi tidak diizinkan) atau `503 COMMUNITY_WRITE_DISABLED`.
- Lanjutan berikutnya: WBS 3.2 (F14 Moderation Center: antrean `/moderation/queue`, keputusan moderator, sanksi, dan endpoint toggle kill switch).

## Serah terima Dashboard WBS 2.9, seed edukasi dev, dan catatan PR #17

- WBS 2.9.1 (F10 Dashboard pemulihan) selesai diimplementasikan lokal sesuai [rancangan 2026-12-02](../superpowers/specs/2026-12-02-wbs-2-9-dashboard-design.md) dan `D-028` (tanpa migrasi baru):
  - `GET /api/v1/dashboard` (`@Roles('USER')`, `Cache-Control: no-store`, query opsional `windowDays` dengan allowlist `7`, `30`, `60`, `90`, default `30`) membaca snapshot tunggal `RepeatableRead` milik sendiri tanpa pernah mendekripsi atau mengirim `noteCiphertext`.
  - Mengembalikan `recovery` (memakai ulang query otoritatif `/recovery/summary` plus `todayStatus` dan `recentRelapseDate`), `triggerPattern` (`sufficientData` true bila minimal 7 check-in berpemicu dalam `windowDays`), `jeda` (`consentActive`, `totalSessions`, `sessionsInWindow`, `lastSessionAt`, `lastTrigger`), penanda eksplisit `available: false` dengan nilai `null` untuk `karya`/`finance`/`consultation`, `crisisReferral`, `actions` deterministik terurut sesuai `FR-10.2` (`reasonCode`, `reasonLabel`, `source`, `updatedAt`, `dismissible: true`), dan `disclaimer` self-report.
  - Iqbal (WBS 2.10): pakai `windowDays` (`7`, `30`, `60`, `90`) untuk filter periode, tampilkan keadaan kosong jujur saat `triggerPattern.sufficientData === false` (`sampleSize` dari `7`) serta label modul belum aktif saat `available === false` (bukan Rp0). Toggle `hide_streak` ditunda ke P1 (`FR-12.1`, `D-028`), jangan ditampilkan dulu di P0.
- Seed edukasi Supabase dev untuk membuka blocker WBS 2.2 Iqbal:
  - Skrip `apps/api/prisma/seed-dev-education.mjs` (`pnpm --filter @pulih/api db:seed:dev-education`, wajib `ALLOW_DEV_SEED=1` dan `DEV_ADMIN_INITIAL_PASSWORD`, ditolak saat `NODE_ENV=production`) sudah dijalankan ke Supabase dev: 3 akun admin terverifikasi (`admineln`, `adminiqbal`, `adminsatria`, role `USER` + `ADMIN`) dan 3 artikel `PUBLISHED` orisinal (satu per kategori: `kenali-judol`, `pemulihan`, `dukungan`) sudah tersedia.
- Catatan tindak lanjut review PR #17 (halaman `/ketentuan` dan `/privasi`, sudah merged di `a241299`) sebelum aktivasi `CONSENT_CURRENT_VERSIONS`:
  - Bagian 5 `docs/legal/privacy-v1.md` sudah diperbarui untuk VPS DEPA dan Cloudflare (`D-027`, di PR #18). Bila tahap 2 proxy Cloudflare nanti diaktifkan (catatan review Satria PR #18), tambahkan frasa proxy/proteksi lalu lintas saat finalisasi.
  - Finalisasi sebelum aktivasi consent (area Farros bersama Iqbal): tetapkan ketentuan retensi dan prosedur permintaan data di `docs/legal/privacy-v1.md` bagian 6 dan 7, sinkronkan dua salinan (`docs/legal/*.md` dan `apps/web/src/features/legal/legal-documents.ts`) dalam satu PR yang sama, tambahkan tes kesesuaian isi/versi agar versi sama tidak pernah menampilkan teks berbeda, lalu uji akses publik HTTPS `/ketentuan` dan `/privasi` di staging sebelum mengisi `CONSENT_CURRENT_VERSIONS`.
  - Catatan minor area Iqbal dari review Satria PR #17: tambahkan `focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring` pada dua tautan legal baru di `apps/web/src/components/shell/public-footer.tsx`.

## Serah terima Kenali Diri WBS 2.7 Tahap A dan perbaikan kontrak

- WBS 2.7.1 Tahap A (F09 Kenali Diri) selesai di `dev-eln` sesuai [rancangan 2026-12-01](../superpowers/specs/2026-12-01-wbs-2-7-screening-design.md):
  - `GET /api/v1/screening/instruments/current` (`@Public()`, `Cache-Control: no-store`) mengembalikan `{ data: { mode: "REFLECTION_ONLY" } }` tanpa membaca DB, tanpa skor klinis, dan tanpa migrasi baru.
  - `POST /api/v1/screening/attempts` dan `GET /api/v1/screening/attempts` sengaja tetap `404` sampai Gate G02 (instrumen dan reviewer profesional) terpenuhi. Checklist `2.7.1` tetap terbuka sampai Tahap B selesai.
  - Iqbal (WBS 2.8): pakai `mode === "REFLECTION_ONLY"` dari endpoint publik ini dan sediakan fallback refleksi statis lokal bila API tidak tersedia. Simpan jawaban refleksi hanya di state memori halaman (jangan kirim ke API, query string, `localStorage`, `sessionStorage`, atau analitik) dan sertakan bukti uji jaringan browser bahwa jawaban tidak pernah dikirim keluar.
- Perbaikan discovery consent opsional (tindak lanjut review PR #15):
  - Ditambahkan `GET /api/v1/me/optional-consent-versions` (`@AllowConsentSetup()`, role `USER`/`PARTNER`/`PROFESSIONAL`/`MODERATOR`/`ADMIN`, `no-store`) yang mengembalikan `{ data: { purpose, version, documentUrl? }[] }` untuk tujuan opsional (`screening`, `intervention`, `partner_summary`, `notifications`) yang dikonfigurasi di `CONSENT_CURRENT_VERSIONS`, dan mengembalikan `[]` (bukan `503`) bila belum disetel.
  - Sengaja dipisah dari `GET /api/v1/me/consent-versions` agar `OnboardingGate` web tidak menganggap consent opsional sebagai syarat wajib onboarding.
  - Iqbal (WBS 2.6 Jeda): baca versi aktif `intervention` dari `GET /api/v1/me/optional-consent-versions` (jika ada) sebelum memanggil `POST /api/v1/me/consents` saat user menyalakan simpan sesi Jeda.
- Perbaikan milestone terstruktur Nyala (tindak lanjut review PR #13):
  - `GET /api/v1/recovery/summary` dan `PUT /api/v1/recovery/checkins/:localDate` sekarang mengembalikan `milestones` berupa `{ code, threshold, label, unlockedAt }[]` menggantikan `string[]` (aman karena UI WBS 2.4 belum mulai).
  - Iqbal (WBS 2.4 Nyala): langsung pakai `label`, `threshold`, dan `unlockedAt` dari API tanpa membuat tabel label sendiri di frontend.
- Penyelarasan `docs/legal/privacy-v1.md` bagian 5 (tindak lanjut review PR #17 & D-027):
  - Menambahkan VPS DEPA (hosting web Next.js, API, dan Caddy) serta Cloudflare (DNS) ke daftar penyedia.
  - Iqbal: saat finalisasi naskah legal (lanjutan PR #17), sinkronkan bagian 5 di `apps/web/src/features/legal/legal-documents.ts` dengan `docs/legal/privacy-v1.md`.

## Serah terima Jeda WBS 2.5

- WBS 2.5.1 (F11 Jeda) selesai di-merge lewat PR #15 sesuai D-026 (Pendekatan A): migrasi `20261201013000_intervention_jeda` di schema `pulih_private` berisi tabel `intervention_templates` (5 template bantu diri non-klinis dasar berstatus `APPROVED` dengan `clinicalReviewed: false` dan sumber resmi HTTPS) serta `intervention_sessions`.
- Kontrak API di `@pulih/contracts` dan [TDD 6.2](../TDD.md#62-katalog-endpoint):
  - `GET /api/v1/interventions/templates` (`@Public()`, query opsional `trigger` dan `urgeLevel` 0 sampai 10): selalu menyertakan `crisisReferral`, `disclaimer`, `guidanceScope: "NON_CLINICAL_SELF_HELP"`, `highDistress`, dan `showKaryaOption: false`.
  - `POST /api/v1/interventions/sessions` (`@Roles('USER')`, header `Idempotency-Key` UUID): mensyaratkan consent `intervention` aktif di database (tolak `403` bila belum aktif), memvalidasi `chosenActions` terhadap langkah template `APPROVED`, dan tidak mengaktifkan `showKaryaOption` saat distres tinggi (`>= 8`).
  - `GET /api/v1/interventions/sessions` (`@Roles('USER')`, pemilik saja, `no-store`, cursor pagination maks 50).
- Iqbal (WBS 2.6): tetap sediakan fallback statis lokal di `/jeda` bila API mati, jangan memanggil `POST /interventions/sessions` untuk guest, dan hanya aktifkan simpan sesi jika user login menyalakan consent `intervention`.
- Migrasi `20261201013000_intervention_jeda` sudah diterapkan di Supabase dev (`db:status` 8/8 up to date) dengan 5 template awal non-klinis dasar berstatus `APPROVED` dan hak `pulih_runtime` (`SELECT` untuk template, `SELECT`/`INSERT` untuk sessions).

## Serah terima Nyala WBS 2.3

- WBS 2.3.1 dan 2.3.2 menambahkan API simpan check-in, kalender, ringkasan, dan milestone. Lihat tipe OpenAPI di `@pulih/contracts` dan [TDD 6.2](../TDD.md#62-katalog-endpoint).
- Iqbal: gunakan `revision: 0` untuk entri pertama. Untuk koreksi kirim revision dari entri, isi lengkap, dan `Idempotency-Key` UUID. Retry memakai key dan isi yang sama. Saat 409, muat ulang data sebelum pengguna mencoba menyimpan lagi.
- Gunakan `todayProvisional` saat hari ini belum diisi. Tanggal kosong di kalender berarti belum ada laporan. `SKIP` dihitung dalam streak check-in dan memutus streak bebas judi. Milestone didasarkan pada total check-in dan tetap tersimpan setelah koreksi.
- Tes PostgreSQL 16 lokal memastikan dua koreksi serentak pada revision yang sama menghasilkan satu penyimpanan dan satu `409`, dengan satu audit koreksi. Pada 367.010 baris sintetis, `EXPLAIN ANALYZE` memakai indeks `(user_id, local_date)`. Eksekusi SQL kalender 93 hari tercatat 0,067 ms dan ringkasan akun dengan 2.000 entri tercatat 1,278 ms. Waktu ini hanya mengukur query lokal.
- Migrasi `20261201001500_recovery_checkins` terpasang di Supabase dev. `db:status` menunjukkan semua tujuh migrasi sudah diterapkan. Enam milestone dan batas hak akses terverifikasi lewat login `pulih_runtime`.
- Smoke API lokal terhubung ke Supabase dev. Ringkasan tanpa sesi mengembalikan `401`. Simpan, retry, kalender, dan ringkasan dengan identitas sintetis mengembalikan `200`. Pemakaian ulang key dengan isi berbeda mengembalikan `409`. Catatan tersimpan terenkripsi dan audit tercatat satu kali. Smoke HTTP memakai transaksi koneksi migrasi karena perpindahan role ditolak. Fixture di-rollback dan dipastikan tidak tersisa. JWT Supabase nyata dan integrasi web masih perlu diuji.

## Serah terima F01 dan F06

- Farros (WBS 2.1.1) menyelesaikan skema dan API editorial F01 sesuai D-023 lewat PR #11 (approved `norelac`, CI lulus, merged ke `develop`). Migrasi `20261130150000_education_editorial` sudah diterapkan di Supabase dev (`db:status` 7/7 up to date). WBS `2.1` dan `2.1.1` sudah ditandai `Selesai` di sheet WBS.
- Iqbal (WBS 2.2) bisa memakai kontrak daftar dan detail publik di [TDD 6.2](../TDD.md#62-katalog-endpoint). Baca publik tanpa login. Kategori, pencarian judul, slug, sumber, dan kredit editorial tersedia dari API. Form kiriman pengguna menyusul di P1.
- Satria: gunakan brief daftar dan detail edukasi saat serah terima. Status review dan alasannya hanya untuk alur editorial. Di F06, kebutuhan lomba tetap direktori publik dan rujukan krisis. Profil profesional dan alur perkenalan/booking adalah rancangan pilot P1 (D-024).
- Booking dan unggahan kredensial nyata bergantung pada penyedia terverifikasi dan kesiapan operasional. Belum ada klaim bahwa penyedia, honor, atau slot gratis sudah tersedia.

## Serah terima onboarding WBS 1.9

- PR #9 (`dev-iqbal`), PR #11 (kontrak D-025), dan PR #12 (`docs/legal/terms-v1.md` dan `docs/legal/privacy-v1.md`, versi `2026-11-30-v1`) sudah di-merge ke `develop`.
- SMTP dev: Custom SMTP Brevo dipasang pada proyek Supabase dev dengan pengirim `senyumbersamapulih@gmail.com` (kredensial SMTP hanya disimpan di dashboard Supabase, tidak di repo atau `.env`). Karena masih memakai alamat Gmail tanpa domain khusus, email uji dapat masuk ke folder Spam. Untuk kompetisi nanti akan memakai domain resmi dengan record DKIM dan DMARC di Cloudflare bersama Satria.
- Lanjutan untuk uji live grant consent (Opsi A): Iqbal sudah membuat halaman publik `/ketentuan` dan `/privasi` pada `@pulih/web` (PR #17). Setelah staging VPS DEPA aktif dengan HTTPS (D-027, WBS 1.12) dan naskah legal final disetujui, Farros mengisi `CONSENT_CURRENT_VERSIONS` dengan URL HTTPS publik kedua halaman tersebut.

## Riwayat fondasi

Pembaruan 29 Nov, WBS 1.7: Farros menyetujui schema privat serta koneksi, migrasi, seed, dan tes pada dev. Rancangan dan rencana ada di `docs/superpowers/specs/2026-11-29-wbs-1-7-design.md` dan `docs/superpowers/plans/2026-11-29-wbs-1-7.md`.

- Query baca `SELECT 1` melalui `DATABASE_URL` berhasil dengan `pg` dan Prisma Client hasil build pada Node 26. Setelah kredensial diperbarui, `DIRECT_URL` juga berhasil untuk query baca.
- Farros menyetujui role login `pulih_runtime` terpisah. Role dibuat pada Supabase dev dan `DATABASE_URL` lokal diperbarui tanpa menampilkan kredensial. `DIRECT_URL` tetap memakai role migrasi. Runtime terbukti tidak dapat membuat schema.
- Farros menyetujui penggunaan database dev untuk tes integrasi (D-013). Migrasi `20261129110000_initial_foundation` dan `20261129111500_restrict_consent_history` telah diterapkan di dev. Seed lima role telah dijalankan dua kali tanpa duplikasi. Tes integrasi mencakup username case-insensitive, FK profil, dan pembatasan hak runtime untuk audit dan consent. Review independen menemukan risiko shadow database dan seed persisten pada tes; alur migrasi dan tes telah diperbaiki. Pengujian tidak mencakup seluruh kasus keamanan.
- Tindak lanjut review Iqbal: migrasi `20261129120000_revoke_profile_delete` diterapkan pada dev untuk mencabut DELETE profil dari runtime. Pencabutan consent memakai syarat `revoked_at IS NULL` dan mempertahankan waktu awal saat diulang.
- D-015: migrasi `20261129130000_unique_active_consent` diterapkan pada dev. Service menjaga satu consent aktif per tujuan dan mencatat penggantian versi dalam transaksi. Versi dokumen yang disetujui harus dikonfigurasi sebelum pemberian consent tersedia.
- Handoff untuk Iqbal: `GET /me/consents` mengembalikan consent aktif. `POST /me/consents` memerlukan `purpose`, `version`, `granted`, `consentId`, dan header UUID `Idempotency-Key`. Buat key baru untuk setiap tindakan grant atau revoke dan gunakan key serta payload yang sama saat retry dalam 24 jam. Untuk persetujuan baru buat `consentId` baru; untuk pencabutan gunakan ID consent aktif. Respons 409 menandakan konflik sehingga data perlu dimuat ulang. Terms dan privacy aktif diperlukan untuk fitur akun; profil sendiri dan pengaturan consent tetap dapat diakses saat setup.
- Tes integrasi Supabase dev menggunakan fixture sintetis. Tes dua transaksi paralel juga lulus dengan fixture sementara yang di-commit dan dibersihkan sesuai pengecualian D-022; tes memeriksa antrean lock, grant, revoke, dan rollback saat audit gagal. JWT pengguna asli belum diverifikasi. Review tim masih diperlukan sebelum menyatakan WBS selesai.

## Mulai dari sini (untuk agen baru)

Urutan baca: `AGENTS.md`, berkas ini, `docs/decisions.md`, lalu bagian PRD dan TDD yang terkait tugas. Gunakan `graphify-out/GRAPH_REPORT.md` sebagai peta dan cocokkan hasilnya dengan dokumen sumber.

Cek dulu keadaan nyata sebelum percaya catatan ini: `git branch --show-current`, `git status`, `git fetch`, daftar PR, dan baris WBS terkait.

## Status fondasi per 29 November

- WBS 1.1 dan 1.5 Selesai. Bukti 1.5: PR #3, PR #5, dan CI lulus (https://github.com/Elnathz/pulih/actions/runs/46167918142). Yang belum dicoba: `pnpm dev` di Linux. PR #5 di-merge Iqbal (`norelac`) tanpa review yang tercatat di GitHub. Satria belum tercatat melihat `ci.yml`.
- Yang sudah ada: monorepo pnpm, `@pulih/api` (NestJS 12, `GET /api/v1/health`, Swagger `/docs` di luar produksi, CORS allowlist), Prisma 7.10.1 tanpa model, `@pulih/web` (Next.js 16, masih kerangka), `@pulih/contracts` (tipe envelope), CI `.github/workflows/ci.yml`.
- Alur kerja agen: keputusan berbasis dokumen (AGENTS 3.2), log keputusan, handoff per orang, gerbang kerja (AGENTS 12.2), alat opsional (AGENTS 12.3).
- Branch per 29 Nov sebelum commit handoff ini: `develop` dan `dev-eln` sama (merge PR #5). `main` masih di PR #4, jadi belum memuat CI dan alur kerja baru. `dev-iqbal` dan `dev-satria` masih Initial commit.

## Rencana fondasi per 29 November

WBS 1.7 (Checklist 1.7.1), tenggat 1 Des, sudah dimulai atas persetujuan Farros. Migrasi dan seed dev telah berjalan; pekerjaan belum dinyatakan selesai.

1. Tinjau perubahan WBS 1.7 dan hak database, termasuk provision role untuk environment kompetisi sebelum migrasi di sana. Jangan deploy atau migrasi kompetisi tanpa izin.
2. Lengkapi validasi konfigurasi environment yang semula direncanakan untuk WBS 1.7: `main.ts` masih menggunakan `process.loadEnvFile`, dan `@nestjs/config` belum dipasang.
3. Tinjau dan perluas tes keamanan dan integrasi yang belum tercakup. Setelah review, perbarui WBS hanya dengan persetujuan dan bukti nyata.

WBS 1.8 mencakup verifikasi JWT melalui JWKS, guard role, profil, dan consent API. `JWT_ISSUER` dan `JWT_AUDIENCE` belum dicocokkan dengan token pengguna asli. Integrasi frontend dan review tim masih diperlukan.

## Kondisi lingkungan lokal

- Windows 11, PowerShell dan Git Bash. Node 26.12.0, pnpm 12.23.0.
- `apps/api/.env`: `SUPABASE_URL`, `SUPABASE_JWKS_URL`, `JWT_ISSUER`, `JWT_AUDIENCE`, `SUPABASE_SERVICE_ROLE_KEY`, `DATABASE_URL`, `DIRECT_URL` sudah terisi. Yang diperiksa hanya terisi atau kosong, bukan kebenarannya. Kunci enkripsi dan HMAC lokal sudah dibuat. Jangan mencetak isi `.env`.
- `apps/web/.env.local`: publishable key sudah diisi Farros. Isian lain belum diperiksa ulang.
- Perintah dari root: `pnpm dev`, `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm test:e2e`, `pnpm build`.
- Peringatan Prisma soal versi Node saat install sudah diketahui.
- Jangan ganti branch saat `pnpm dev` masih jalan. Pernah menimbulkan galat `Cannot read file tsconfig.build.json`.
- Di Git Bash, `git cat-file -e <rev>:<path>` bisa memberi hasil salah karena path diubah otomatis. Pakai `git ls-tree <rev> -- <path>`.
- Graphify: CLI `graphify` ada, tetapi paketnya hanya ada di Python milik uv, yaitu `%APPDATA%\uv\tools\graphifyy\Scripts\python.exe`.
- Skill NestJS untuk agen selain Claude ada di `apps/api/.agents/skills`.

## WBS

Tautan dan aturan ada di AGENTS 3.1. Posisi kolom saat ini di tab WBS: F Status, G Status checklist (rumus di G5), O Bukti / PR, P Catatan. Rumus juga ada di K, Q, R. Di tab Checklist: J Status, K Link bukti. Cocokkan header dan kode WBS sebelum menulis. Jika tidak punya akses Google Sheets, siapkan daftar sel beserta nilai lama dan baru untuk diisi Farros. Pemisah argumen rumus di sheet ini titik koma.

Status tidak berubah otomatis. Kolom G hanya menghitung deliverable yang Selesai.

## Cara kerja yang diminta Farros

- Jawab dalam Bahasa Indonesia. Farros beberapa kali bilang bingung, jadi jelaskan dengan bahasa sederhana, langkah konkret, dan contoh perintah.
- Konfirmasi dulu sebelum implementasi. Commit, push, PR, dan penulisan ke WBS hanya saat diminta atau disetujui.
- Commit atomik berbahasa Inggris tanpa trailer atau atribusi AI apa pun, termasuk di deskripsi PR (AGENTS 11.2). Aturan ini mengalahkan bawaan alat. Author: akun `Elnathz` sesuai git lokal.
- Alur: kerja di `dev-eln`, PR ke `develop`, merge dengan merge commit. `develop` ke `main` saat rilis.
- Semua yang di-push ke `dev-eln` ikut masuk PR yang sedang terbuka. Usahakan satu PR berisi satu topik.

## Blocker dan hal yang belum dijawab

- Pendaftaran tim di website lomba: belum ada jawaban apakah sudah. Verifikasi berkas bisa sampai 7 hari dan hanya tim terverifikasi yang boleh mengumpulkan karya. Pendaftaran tutup 17 Des. Ingatkan Farros.
- Proteksi branch `main` dan `develop` ditolak GitHub (repo privat paket gratis). Pilihan: GitHub Pro lewat Student Developer Pack, atau repo publik. Soal repo publik, tanyakan dulu ke panitia terkait syarat "belum dipublikasikan".
- Per 28 Nov, setelan repo "hanya merge commit" belum diubah (D-007). Percobaan agen untuk mengubah setelan dan proteksi ditolak pengaman izin, jadi dikerjakan Farros lewat Settings.
- Rulebook tidak menyebut durasi dan format video demo. Perlu ditanyakan ke panitia.

## Utang kecil (minor, belum dikerjakan)

- Nomor D-NNN bisa bentrok jika dua branch menambah entri bersamaan.
- Nama gerbang "TDD" di AGENTS 12.2 bisa tertukar dengan Technical Design Document.
- Hanya Farros memperbarui graph (D-009), sebelum PR ke `develop` atau setelah perubahan besar.
- `graph.json` belum diatur di `.gitattributes`, sehingga diff-nya ramai.
- Tabel dokumen AGENTS bagian 3, pohon folder AGENTS bagian 5, dan README belum mencantumkan `docs/decisions.md`, `docs/handoff/`, dan `graphify-out/`.
- CI belum punya DB tes dan Playwright (SETUP 5).

## Butuh dari anggota lain

- Iqbal dan Satria: di branch masing-masing jalankan `git fetch`, `git switch dev-<nama>`, `git pull`, `git merge origin/develop`, `pnpm install`, lalu baca handoff masing-masing.
- Satria: periksa `.github/workflows/ci.yml`, lalu lanjutkan bagian deploy WBS 1.12 (D-012). Status 1.12 di WBS masih Belum mulai. Setelah domain final dan Cloudflare DNS (PR #10) ditetapkan, siapkan record DKIM dan DMARC Brevo untuk alamat pengirim resmi (misalnya `noreply@<domain>`) pada environment kompetisi agar email auth tidak masuk Spam (`*.vercel.app` tidak bisa diverifikasi di Brevo).
- Iqbal: WBS 1.6 dan PR #9 (WBS 1.9) sudah masuk `develop`. Selanjutnya review PR WBS 2.3 (Nyala), buat halaman publik `/ketentuan` dan `/privasi` dari `docs/legal/` (PR #12), dan lanjut ke WBS 2.2 (Edukasi) serta WBS 2.4 (Nyala UI).
