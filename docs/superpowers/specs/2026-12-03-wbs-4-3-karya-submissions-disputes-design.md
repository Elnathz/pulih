# Rancangan WBS 4.3 (F04 Karya: Submission Versi, Review, Revisi Terbatas, dan Dispute)

Tanggal: 3 Desember 2026  
Pemilik: Farros (`dev-eln`)  
Acuan: PRD F04 (`FR-04.3`, `AC-04.2`), TDD 4.5, 5.2, 6.2, AGENTS.md 7 & 9, WBS `4.3` / Checklist `4.3.1`.

## 1. Tujuan dan batas cakupan

WBS 4.3 melengkapi state machine pekerjaan Karya setelah klaim (WBS 4.2):

1. Pengiriman hasil kerja berversi (`job_submissions` + `job_submission_files`, append-only).
2. Tinjauan mitra (`job_reviews`) untuk versi terbaru: `APPROVE`, `REVISE` (dengan batas `revisionsUsed < revisionLimitSnapshot`), atau `REJECT`.
3. Pembuatan baris `job_payments` secara atomik pada transisi `APPROVED -> AWAITING_PAYMENT` (upload bukti bayar dan konfirmasi pekerja masuk WBS 4.4).
4. Pembukaan sengketa oleh peserta (`job_disputes`, satu sengketa `OPEN` per assignment) yang membekukan aksi destruktif dan status pembayaran ke `DISPUTED`.
5. Antrean dan penyelesaian sengketa oleh admin (`GET /admin/disputes`, `POST /admin/disputes/:id/resolve`) tanpa self-resolution dan tanpa status `PAID` otomatis.
6. Poles minor PR #29 (catatan Satria): `POST /karya/jobs/:id/claim` mengembalikan `404` untuk pekerjaan `DRAFT`/`REVIEW`/`UNFUNDED` atau mitra non-`VERIFIED`, konsisten dengan `GET /karya/jobs/:id`.

Di luar cakupan WBS 4.3:
- `POST /uploads/sign`, `POST /karya/assignments/:id/payment-proof`, dan `POST /karya/assignments/:id/confirm-payment` (WBS 4.4).
- Impor ke Keuangan `POST /finance/import-karya/:paymentId` (WBS 5.1 / 4.4).

## 2. Skema database (`20261203173000_karya_submissions_disputes`)

Semua tabel berada di schema `pulih_private`, akses `PUBLIC`, `anon`, dan `authenticated` dicabut penuh:

- Enum baru: `JobReviewDecision` (`APPROVE`, `REVISE`, `REJECT`), `JobPaymentStatus` (`AWAITING`, `PROOF_SUBMITTED`, `CONFIRMED`, `DISPUTED`), `JobDisputeStatus` (`OPEN`, `RESOLVED`).
- `job_submissions` (`pulih_runtime`: `SELECT, INSERT` append-only): `UNIQUE (assignment_id, version)`, `CHECK (version > 0)`, `CHECK (text_body IS NULL OR char_length(text_body) BETWEEN 1 AND 10000)`.
- `job_submission_files` (`pulih_runtime`: `SELECT, INSERT` append-only): `UNIQUE (object_key)`, `CHECK (char_length(object_key) BETWEEN 1 AND 512)`, `CHECK (size_bytes BETWEEN 1 AND 26214400)` (maks 25 MiB).
- `job_reviews` (`pulih_runtime`: `SELECT, INSERT` append-only): `UNIQUE (submission_id)`, `CHECK` mewajibkan `reason` 5–1000 karakter untuk `REVISE`/`REJECT`.
- `job_payments` (`pulih_runtime`: `SELECT, INSERT, UPDATE`, tanpa `DELETE`): `UNIQUE (assignment_id)`, `CHECK (amount_idr >= 0)`.
- `job_disputes` (`pulih_runtime`: `SELECT, INSERT, UPDATE`, tanpa `DELETE`): menyimpan `previous_status`, `CHECK (char_length(reason) BETWEEN 10 AND 2000)`, `CHECK` konsistensi kolom resolusi saat `OPEN` vs `RESOLVED`, serta partial unique index `job_disputes_open_assignment_uidx` pada `(assignment_id) WHERE status = 'OPEN'`.

## 3. Aturan domain dan keamanan

- `sanitizePlainText`: normalisasi NFKC, buang karakter tak terlihat, tolak `\u0000` dan HTML `<`/`>`, tanpa `prohibitedKaryaPattern` agar pekerja tetap bisa melaporkan mitra bermasalah di teks sengketa (misalnya melaporkan mitra yang tiba-tiba meminta deposit).
- `validateSubmissionFiles`: wajib prefix privat `karya/assignments/<assignmentId>/submissions/<nama-file>`, menolak URL publik, path traversal `..`, kunci lintas assignment, duplikat kunci, MIME di luar allowlist, dan ukuran di atas 25 MiB.
- `assertDeliverableRequirements`: menegakkan `deliverableTypeSnapshot` (`TEXT` wajib teks dan 0 file; `FILE` wajib minimal 1 file; `TEXT_AND_FILE` wajib keduanya).
- Anti self-review (`403`) saat `reviewerId === workerId`, dan anti self-resolution (`403`) saat admin adalah pekerja atau pemilik mitra pada assignment terkait.
- Audit log hanya menyimpan ID, versi, keputusan, dan transisi status, tanpa teks submission, alasan, atau resolusi.
- Semua mutasi `POST` mewajibkan `Idempotency-Key` UUID, row lock `FOR UPDATE`, dan header `Cache-Control: no-store`.

## 4. Kontrak API

- `POST /api/v1/karya/assignments/:id/submissions` (`@Roles('USER')`): worker pemilik saja (`404` bila asing), status `ASSIGNED`/`IN_PROGRESS`/`REVISION_REQUESTED`, sebelum `deadlineSnapshot`, membuat versi baru dan berpindah ke `SUBMITTED`.
- `POST /api/v1/karya/submissions/:id/review` (`@Roles('PARTNER')`): mitra pemilik saja (`404` bila asing), hanya versi terbaru yang belum direview, status `SUBMITTED`/`UNDER_REVIEW`. `APPROVE` mencatat 2 event (`-> APPROVED`, `APPROVED -> AWAITING_PAYMENT`) dan membuat baris `job_payments` (`AWAITING`).
- `POST /api/v1/karya/assignments/:id/disputes` (`@Roles('USER', 'PARTNER')`): peserta saja (`404` bila asing), status `SUBMITTED`/`UNDER_REVIEW`/`REVISION_REQUESTED`/`AWAITING_PAYMENT`/`PROOF_SUBMITTED`, memindahkan assignment dan pembayaran ke `DISPUTED`.
- `GET /api/v1/admin/disputes` & `POST /api/v1/admin/disputes/:id/resolve` (`@Roles('ADMIN')`): antrean FIFO (`status` default `OPEN`), `targetStatus` dibatasi `PREVIOUS`, `AWAITING_PAYMENT`, atau `CANCELLED` (tanpa `PAID` otomatis). Bila target `AWAITING_PAYMENT`, memastikan baris `job_payments` tersedia dan berstatus `AWAITING`.
- `GET /api/v1/karya/assignments/:id`: diperkaya dengan `submissions` (termasuk `files` dan `review`), `payment`, dan `disputes`.
