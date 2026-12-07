# Checklist Kesiapan Produksi, Review Migrasi, dan Scope Freeze (WBS 7.1)

Tanggal mulai: 6 Desember 2026
Penanggung jawab: Farros (Project Lead dan Backend Engineer, `dev-eln`)
Serah terima ke: Satria (DevOps, WBS `7.2` Production deploy) dan Iqbal (Frontend, WBS `7.3` Production smoke)
Acuan: `PRD 3`, `PRD 6`, `TDD 4`, `TDD 8`, `TDD 10`, `AGENTS 4`, `AGENTS 7.6`, `D-027`, `D-031`, `D-032`, `D-033`, `D-034`, WBS `7.1` / `7.1.1`

Dokumen ini adalah gerbang prasyarat sebelum `develop` di-merge ke `main` dan sebelum migrasi pertama dijalankan ke database produksi. Belum ada migrasi atau deploy produksi yang dieksekusi tanpa persetujuan eksplisit Farros.

## 1. Keputusan Region dan Status Database Produksi (`pulih-production`)

Kondisi aktual per 7 Desember 2026 (diverifikasi lewat `supabase_mcp`):
- Proyek lama Tokyo (`nhcyqfrwahpmjenxcdbp`, `0` migrasi) sudah dihapus bersih.
- Proyek produksi baru: **`pulih-production` (`eblintpbhbzmifkswgxd`)**, Postgres `17.12.0.002`, status `ACTIVE_HEALTHY`, region **`ap-southeast-1` (Southeast Asia - Singapore)**.
- Status Tahap A (selesai 7 Desember 2026): role login `pulih_runtime` khusus produksi aktif (`rolcanlogin: true`, tanpa hak superuser/createdb/createrole), `REVOKE EXECUTE ON FUNCTION public.rls_auto_enable() FROM PUBLIC, anon, authenticated` diterapkan (`0` temuan Security Advisor), dan bucket privat `pulih-private-uploads` (`public = false`, maks 10 MiB, allowlist PDF/JPEG/PNG/TXT/CSV) sudah dibuat.
- Status Tahap B (menunggu eksekusi PowerShell lokal oleh Farros memakai `DIRECT_URL` sementara): `0` migrasi Prisma terpasang (`pulih_private` belum dibuat sampai `db:migrate` + `db:seed` dijalankan).

Keputusan region (diverifikasi pengukuran TCP connect 3 sampel per host dari VPS DEPA pada 6 Desember 2026 oleh Satria di Issue #58, port pooler `6543`):
- `Pooler Sydney 6543` (`pulih-development`, staging): `min 124,1 ms` / `avg 126,2 ms`.
- `Pooler Tokyo 6543` (`pulih-production` saat ini, `0` migrasi): `min 97,7 ms` / `avg 107,9 ms` (melewati ambang `60 ms`).
- `Pooler Singapore 6543` (`ap-southeast-1`): `min 30,4 ms` / `avg 74,3 ms` (>3x lebih cepat dari Tokyo dan ~4x dari Sydney).
- Keputusan resmi (`D-033`, Issue #58): pindah proyek produksi baru ke **`ap-southeast-1` (Singapura)** sebelum migrasi pertama WBS `7.2` dijalankan (hapus proyek Tokyo yang masih `0` migrasi jika kuota proyek gratis terbatas).

## 2. Inventaris 15 Migrasi Prisma yang Diaudit (Urutan Wajib)

Seluruh 15 migrasi di `apps/api/prisma/migrations/` sudah lulus pada `pulih-development` dan teruji lewat suite integrasi & keamanan WBS `6.1` (41 tabel di schema `pulih_private`, default deny terhadap `anon`/`authenticated`):

| No | Migrasi | Cakupan | Catatan Audit Pra-Produksi |
|---|---|---|---|
| 1 | `20261129110000_initial_foundation` | Schema `pulih_private`, `profiles`, `roles`, `user_roles`, `consents`, `audit_logs` | Wajib provision role login `pulih_runtime` sebelum `prisma migrate deploy` (`D-014`). |
| 2 | `20261129111500_restrict_consent_history` | Batasi hak `pulih_runtime` pada `consents` & `audit_logs` | Non-destruktif; tanpa `DELETE` runtime. |
| 3 | `20261129120000_revoke_profile_delete` | Cabut `DELETE` pada `profiles` dari `pulih_runtime` | Non-destruktif. |
| 4 | `20261129130000_unique_active_consent` | Partial unique index 1 consent aktif per `(user_id, purpose)` | Non-destruktif (`D-015`). |
| 5 | `20261130090000_consent_idempotency` | Tabel `idempotency_keys` | Non-destruktif (`D-021`). |
| 6 | `20261130150000_education_editorial` | `article_categories`, `articles`, `article_editors` + 3 kategori awal | Non-destruktif (`D-023`). |
| 7 | `20261201001500_recovery_checkins` | `daily_checkins`, `milestones` (6 seed), `user_milestones` | Non-destruktif. |
| 8 | `20261201013000_intervention_jeda` | `intervention_templates` (5 seed non-klinis `D-026`), `intervention_sessions` | Non-destruktif. |
| 9 | `20261203050000_community_foundation` | `feature_flags` (`community_write_enabled = false`), `posts`, `comments`, `reactions`, `bookmarks`, `user_blocks`, `content_reports`, `sanctions` | Fail-closed secara bawaan. |
| 10 | `20261203090000_moderation_actions` | `moderation_actions` append-only + kolom aktor pada `sanctions` | Non-destruktif. |
| 11 | `20261203150000_karya_foundation` | `partners`, `skills` (6 seed), `jobs`, `job_skill_requirements` | Non-destruktif. |
| 12 | `20261203163000_karya_assignments` | `job_assignments` (immutable snapshot), `job_status_events` append-only | Non-destruktif. |
| 13 | `20261203173000_karya_submissions_disputes` | `job_submissions`, `job_submission_files`, `job_reviews`, `job_payments`, `job_disputes` | Non-destruktif. |
| 14 | `20261204033000_finance_ledger` | `transaction_categories` (10 kategori sistem), `transactions` (`BIGINT > 0`, partial unique source) | Non-destruktif. |
| 15 | `20261204204500_finance_debts_goals` | `debts`, `debt_payments`, `financial_goals`, `goal_allocations` | Non-destruktif. |

Urutan eksekusi saat cutover produksi (WBS `7.2`, hanya setelah approval Farros):
1. Provision role login `pulih_runtime` dengan password kuat khusus produksi (berbeda total dari `dev`).
2. Jalankan `pnpm --filter @pulih/api db:migrate` memakai `DIRECT_URL` produksi (jangan pernah `migrate reset` atau `db push`).
3. Jalankan `pnpm --filter @pulih/api db:seed` (seed 5 role dasar `USER`, `PARTNER`, `PROFESSIONAL`, `MODERATOR`, `ADMIN`; idempoten).
4. Buat bucket privat `pulih-private-uploads` (`public = false`) di Supabase Storage produksi dengan allowlist MIME ketat (`application/pdf`, `image/jpeg`, `image/png`, `text/plain`, `text/csv`, maks 10 MiB).
5. Jangan pernah menjalankan `db:seed:dev-education` ke produksi (diblokir saat `NODE_ENV=production`). Konten artikel produksi diterbitkan lewat alur editorial resmi dengan 2 akun admin berbeda (`D-023`) atau seed konten produksi berizin yang diaudit.

## 3. Remediations Supabase Security Advisor (Wajib Sebelum Go-Live)

Diverifikasi langsung pada `pulih-production` baru Singapura (`eblintpbhbzmifkswgxd`) tanggal 7 Desember 2026:
- [x] Cabut hak eksekusi fungsi platform `public.rls_auto_enable()` (`SECURITY DEFINER`) dari role publik (`PUBLIC`, `anon`, `authenticated`) via SQL provisioning produksi:
  `REVOKE EXECUTE ON FUNCTION public.rls_auto_enable() FROM PUBLIC, anon, authenticated;` (`get_advisors` mengembalikan `0` temuan / `lints: []`).
- [ ] Aktifkan `Leaked Password Protection` (`HaveIBeenPwned`) pada dashboard Supabase Auth produksi.
- [ ] Pastikan `Confirm email` aktif, `Site URL` menunjuk domain produksi HTTPS final, dan `Redirect URLs` hanya memuat `https://<domain-produksi>/auth/callback` (tanpa `localhost` dan tanpa host staging).
- [ ] Verifikasi Custom SMTP Brevo produksi memakai domain resmi dengan record DKIM, SPF, dan DMARC valid di Cloudflare agar email verifikasi tidak masuk Spam.
- [ ] Jalankan ulang `get_advisors` (`security`) pada produksi sesudah 15 migrasi diterapkan untuk memastikan `0` error/warn kritis.

## 4. Scope Freeze, Feature Flags, dan Gate Keputusan (Submission 18 Des 2026)

Status penguncian per 6 Desember 2026:
- [x] Gate G02 (`F09 Kenali Diri`): resmi dikunci pada `REFLECTION_ONLY` tanpa skor klinis (`D-032`, Issue #51, PR #53 & PR #55).
- [x] Gate G03 (`F04 Karya`): resmi dikunci pada Mode Sandbox Terlabel (`demoOnly: true`, `SANDBOX_FUNDED`, impor ke Keuangan ditolak `422`, `D-031`, PR #46 & PR #55).
- [x] Gagasan Asisten FAQ AI: resmi ditolak dari scope kompetisi dan ditutup ke pasca-final (Issue #54).
- [x] Scope freeze P1 (`D-033`, `D-034`, Issue #58 & #35): 6 item P1 berat (`WBS 5.1`, `5.3`, `5.4`, `5.7`, `5.9`, `5.11`) dibekukan sampai seluruh P0 (`6.2`-`6.4` dan kesiapan produksi `7.1`) tuntas tanpa bug kritikal. Pengecualian khusus `D-034`: Issue #35 (Google OAuth opsional) dibuka sesudah PR #62 (`WBS 6.2`) dan #56 dengan syarat keras teruji live sebelum 13 Desember 2026 untuk video demo `WBS 7.4`.
- [ ] Kill switch `pulih_private.feature_flags.community_write_enabled`: tetap `false` secara bawaan saat deploy awal; hanya boleh diaktifkan jika petugas moderator tim aktif memantau antrean (`PRD 3.2`, `AGENTS 9`).
- [x] Finalisasi naskah legal (`2026-11-30-v1`): `statusNote` diubah dari draf menjadi aktif untuk demo kompetisi TECHCOMFEST 2027 dan bagian retensi diselaraskan dengan `TDD 8.1` di `docs/legal/*.md` serta `apps/web/src/features/legal/legal-documents.ts` lengkap dengan tes sinkronisasi otomatis. Tinggal menyetel `CONSENT_CURRENT_VERSIONS` produksi memakai URL HTTPS domain produksi final saat WBS `7.2`.

## 5. Checklist Approval Rilis (`develop` -> `main`) dan Rollback

Prasyarat wajib hijau sebelum Farros menandatangani persetujuan rilis WBS `7.1`:
- [x] WBS `4.10` (Keuangan UI, Iqbal) merged ke `develop` (PR #60 `08d6efb`) dan lulus CI.
- [ ] WBS `4.11` (Design QA & copy minor `/bantuan`, Satria/Iqbal): PR #61 copy `/bantuan` merged (`dcf333f`), menunggu verifikasi visual akhir & smoke staging bersama Satria.
- [ ] WBS `6.2` (Playwright E2E P0, Iqbal): 30/30 lulus di PR #62 (`fd202ff`, `APPROVED` Farros, 3 CI hijau), menunggu merge Iqbal ke `develop`.
- [ ] WBS `6.3` (UAT 5 penguji sintetis, Satria): nol bug kritikal terbuka.
- [ ] WBS `6.4` (Backup terenkripsi, restore terisolasi, dan uji rollback image digest sebelumnya di VPS DEPA, Satria) selesai dengan bukti tertulis.
- [x] Issue #42 tertutup dengan bukti uji registrasi + consent live di staging (WBS `1.9` disetujui `Selesai`).
- [ ] Follow-up #56 (prefill nama samaran, auto-detect zona waktu tanpa dropdown jam, dan copy panduan akses tanpa akun usia di bawah 18 tahun) selesai sesudah WBS `4.10`, plus verifikasi ulang proyek produksi `ap-southeast-1` oleh Satria pada WBS `7.2`.
- [ ] Rahasia produksi terpisah total dari dev/staging (`DATABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `APP_ENCRYPTION_KEY`, `REPORT_HMAC_KEY`, `CORS_ORIGINS`, `NEXT_PUBLIC_*`), tidak ada secret di repo atau bundle klien (`PRD NFR-06`). `DIRECT_URL` hanya dipakai pada langkah migrasi terkendali dan tidak dimasukkan ke `/opt/pulih/api.env` milik container runtime (`D-014`).
- [ ] Rencana rollback produksi tercatat dan teruji: rollback container ke image digest GHCR sebelumnya via `compose.prod.yml` dan restore backup PostgreSQL bila terjadi insiden pasca-cutover (migrasi 1-15 bersifat additive/expand-only).
