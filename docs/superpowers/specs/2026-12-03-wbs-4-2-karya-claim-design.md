# Rancangan WBS 4.2 Karya Atomic Claim, Kuota, dan Immutable Assignment Snapshot (F04)

Status: Disetujui Farros (3 Des 2026). Acuan: PRD F04 (`FR-04.2`), TDD bagian 4.5, 5.2, dan 6.2, serta AGENTS.md bagian 7.4 dan 9.

## Cakupan WBS 4.2 (Deliverable 4.2.1)

1. Skema & migrasi `20261203163000_karya_assignments` di schema `pulih_private`:
   - Enum `JobAssignmentStatus` lengkap sesuai TDD 5.2 (`ASSIGNED`, `IN_PROGRESS`, `SUBMITTED`, `UNDER_REVIEW`, `REVISION_REQUESTED`, `APPROVED`, `AWAITING_PAYMENT`, `PROOF_SUBMITTED`, `PAID`, `DISPUTED`, `EXPIRED`, `CANCELLED`).
   - Tabel `job_assignments`: menyimpan salinan immutable seluruh ketentuan pekerjaan saat klaim (`title_snapshot`, `instructions_snapshot`, `deliverable_type_snapshot`, `criteria_snapshot`, `reward_snapshot`, `deadline_snapshot`, `revision_limit_snapshot`, `payment_commitment_snapshot`, `demo_only_snapshot`, `funding_status_snapshot`), `revisions_used`, `assigned_at`, `started_at`, `expires_at`, serta `UNIQUE (job_id, worker_id)` agar satu pekerja maksimal memiliki satu assignment per pekerjaan di MVP.
   - Tabel `job_status_events` (append-only untuk `pulih_runtime`: hanya `SELECT, INSERT`): mencatat seluruh transisi status assignment beserta `actor_id`, `from_status`, `to_status`, dan `reason_code`.
2. Klaim atomik & workspace assignment (`KaryaController` / `KaryaService`, semua `Cache-Control: no-store`):
   - `POST /api/v1/karya/jobs/:id/claim` (`@Roles('USER')`, wajib `Idempotency-Key` UUID):
     - Conditional atomic `UPDATE pulih_private.jobs j SET claimed_count = j.claimed_count + 1 FROM pulih_private.partners p ... WHERE ... j.claimed_count < j.quota RETURNING ...` dalam satu transaksi Prisma.
     - Menolak self-claim pemilik mitra (`403`), menolak kuota habis/ditutup/lewat tenggat dengan `409 SLOT_UNAVAILABLE` (`SlotUnavailableException`), rollback otomatis jika `(job_id, worker_id)` duplikat (`409`), replay aman dengan `Idempotency-Key` sama tanpa memotong kuota ganda, serta tidak pernah bergantung pada streak Nyala atau skor skrining.
   - `GET /api/v1/karya/assignments` (`@Roles('USER', 'PARTNER')`): query `roleView?` (`WORKER` | `PARTNER`), `jobId?`, `status?`, `cursor?`, `limit` (1–50). Partner hanya melihat assignment pada pekerjaan miliknya tanpa data kesehatan/keuangan pekerja (hanya username samaran).
   - `GET /api/v1/karya/assignments/:id` (`@Roles('USER', 'PARTNER')`): detail workspace snapshot immutable + riwayat `events` (`job_status_events`). Peserta asing -> `404`.
   - `POST /api/v1/karya/assignments/:id/start` (`@Roles('USER')`, wajib `Idempotency-Key` UUID): worker pemilik memulai pekerjaan (`ASSIGNED -> IN_PROGRESS`, `FOR UPDATE`), menolak lewat tenggat (`422`) atau status bukan `ASSIGNED` (`409`).
3. Tindak lanjut catatan minor PR #27 (Satria & Iqbal):
   - Menambahkan pola `referral\s+berbayar` pada `prohibitedKaryaPattern` (`karya-rules.ts`).
   - Menolak karakter `\u0000` pada `note` di `decideAdminJob` dan meningkatkan kunci `lockJobWithPartner` ke `FOR UPDATE OF j, p`.
   - Menambahkan query pencarian opsional `q?` (judul/deskripsi case-insensitive) pada `GET /api/v1/karya/jobs`.
4. Uji konkurensi slot terakhir:
   - `apps/api/test/karya.concurrency.integration.spec.ts` (opt-in `KARYA_CONCURRENCY_TEST=1`) menjalankan 2 transaksi paralel dengan barrier `pg_backend_pid()` terhadap job sintetis `quota = 1`, memastikan tepat 1 pekerja berhasil dan 1 ditolak `409 SLOT_UNAVAILABLE`, `claimed_count = 1`, lalu membersihkan fixture sintetis.
