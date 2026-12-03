# Rancangan WBS 4.1 Karya Foundation — Partner Verification, Funding Review, Job Draft & Publish (F04)

Status: Disetujui Farros (3 Des 2026). Acuan: PRD F04 (`FR-04.1`), TDD bagian 3.1, 4.5, 5.2, dan 6.2, Gate G03 (`Sandbox jelas, tidak menjanjikan bayaran`), serta AGENTS.md bagian 4, 7.4, dan 9.

## Cakupan WBS 4.1 (Deliverable 4.1.1)

1. Skema & migrasi `20261203150000_karya_foundation` di schema `pulih_private`:
   - `partners`: satu profil mitra per `owner_id`, status `PENDING | VERIFIED | SUSPENDED`, penanda `demo_only` (default `true` sesuai Gate G03), serta `verified_by`, `verified_at`, dan `review_reason_code`.
   - `skills`: katalog kompetensi dengan seed 6 kompetensi dasar (`CONTENT_WRITING`, `DATA_ENTRY`, `GRAPHIC_DESIGN`, `VIDEO_EDITING`, `ADMIN_SUPPORT`, `CUSTOMER_SUPPORT`), read-only untuk `pulih_runtime`.
   - `jobs`: `title`, `description`, `instructions`, `deliverable_type` (`TEXT | FILE | TEXT_AND_FILE`), `acceptance_criteria`, `estimated_minutes` (5–10080), `reward_idr` (`BIGINT`, `>= 0`), `quota` (1–1000), `claimed_count` (`0 <= claimed_count <= quota`), `deadline_at`, `revision_limit` (0–5), `payment_commitment`, `funding_status` (`UNFUNDED | SANDBOX_FUNDED | CONFIRMED`), `status` (`DRAFT | REVIEW | OPEN | CLOSED | CANCELLED`), `demo_only`, `revision` (optimistic locking), serta metadata review admin.
   - `job_skill_requirements`: relasi kompetensi per job (`min_level` 1–4).
   - Hak `pulih_runtime`: `SELECT` untuk `skills`; `SELECT, INSERT, UPDATE` (tanpa `DELETE`) untuk `partners` dan `jobs`; `SELECT, INSERT, DELETE` untuk `job_skill_requirements` saat edit draft.
2. Invarian produk & keamanan:
   - Tarif `rewardIdr` diproses sebagai string integer desimal (`BigInt`, tanpa float).
   - Filter teks (`karya-rules.ts`) menolak HTML mentah, ajakan deposit/biaya daftar, manipulasi ulasan palsu, promosi judi, dan paksaan pengakuan berjudi (`422`).
   - Pengajuan mitra lewat `POST /api/v1/partner/profile` (`@Roles('USER')`) selalu dimulai `PENDING`. Hanya `ADMIN` melalui `POST /api/v1/admin/partners/:id/decision` yang bisa menyetujui (`VERIFIED`) dan otomatis menambahkan role `PARTNER` ke `user_roles` dalam transaksi yang sama (menolak self-verification `403`).
   - Saat mitra di-`SUSPEND`, seluruh job `OPEN` milik mitra tersebut otomatis ditutup ke `CLOSED` dalam transaksi yang sama.
   - Mitra `demoOnly: true` dipaksa membuat job `demoOnly: true`. Edit job (`PATCH /partner/jobs/:id`) hanya diizinkan saat `status === 'DRAFT'` dengan `revision` cocok (`409` jika sudah `REVIEW`/`OPEN` atau revisi usang).
   - Publikasi job (`POST /admin/jobs/:id/decision` -> `APPROVE`) menolak self-approval (`403`), mewajibkan mitra `VERIFIED`, `deadlineAt > now`, serta kecocokan pendanaan ketat: `SANDBOX_FUNDED` untuk `demoOnly: true` dan `CONFIRMED` untuk `demoOnly: false` (dengan mitra `demoOnly: false`). Job `UNFUNDED` tidak pernah bisa tayang (`422`).
   - `GET /api/v1/karya/jobs` dan `GET /api/v1/karya/jobs/:id` (`@Roles('USER')`, `no-store`) hanya menampilkan job `OPEN`, mitra `VERIFIED`, dan `fundingStatus IN ('CONFIRMED', 'SANDBOX_FUNDED')`, lengkap dengan `remainingSlots`, `fundingLabel`, `demoOnly`, dan `nonEscrowNotice` (bukan dompet/escrow).
3. Lanjutan berikutnya: WBS 4.2 (atomic claim, kuota slot terakhir, dan immutable assignment snapshot).
