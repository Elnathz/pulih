# Rancangan WBS 4.4 (F04 Karya: Signed Upload Privat, Bukti Pembayaran, dan Konfirmasi Pekerja)

Tanggal: 4 Desember 2026  
Pemilik: Farros (`dev-eln`)  
Acuan: PRD F04 (`FR-04.4`, `AC-04`), TDD 4.5, 5.2, 6.2, 8, AGENTS.md 7 & 9, WBS `4.4` / Checklist `4.4.1`, serta catatan minor PR #31 (`Jo9looo`).

## 1. Tujuan dan batas cakupan

WBS 4.4 menyelesaikan jalur pembayaran dan penyimpanan berkas privat Karya tanpa dompet digital dan tanpa escrow:

1. Tiket signed upload privat (`POST /api/v1/uploads/sign`) menuju bucket privat Supabase Storage (`STORAGE_PRIVATE_BUCKET`, default `pulih-private-uploads`) memakai `SUPABASE_SERVICE_ROLE_KEY` hanya di backend.
2. Tiket signed download privat (`POST /api/v1/uploads/sign-download`, TTL maksimal 300 detik / 5 menit) khusus peserta assignment atau admin pada assignment bersengketa, hanya untuk `objectKey` yang benar-benar terdaftar.
3. Pengiriman bukti pembayaran mitra (`POST /api/v1/karya/assignments/:id/payment-proof`) yang memverifikasi nominal persis sama dengan `rewardSnapshot`, memverifikasi keberadaan objek di bucket privat, dan mengubah status ke `PROOF_SUBMITTED` (tidak pernah langsung `PAID`).
4. Konfirmasi penerimaan oleh pekerja (`POST /api/v1/karya/assignments/:id/confirm-payment`) yang secara atomik mengubah `job_payments.status` menjadi `CONFIRMED` (`confirmedAt`) dan `job_assignments.status` menjadi `PAID`.
5. Tindak lanjut catatan PR #31: `createSubmission` juga memverifikasi keberadaan setiap `files[].objectKey` di bucket privat saat konfigurasi Storage aktif.

Tidak butuh migrasi database baru karena `pulih_private.job_payments` sudah tersedia sejak migrasi WBS 4.3 (`20261203173000_karya_submissions_disputes`). Impor ke Keuangan (`POST /finance/import-karya/:paymentId`) masuk WBS 4.9.

## 2. Aturan keamanan dan validasi (`TDD 8`, `D-029`)

- Fail-closed `503`: `POST /uploads/sign`, `POST /uploads/sign-download`, dan `StorageService.assertObjectValid` selalu menolak `503` bila konfigurasi Storage tidak lengkap atau terjadi error transport/timeout/bucket (tidak pernah keluar sebagai `500` maupun fail-open).
- Allowlist MIME dan batas ukuran (ketat sesuai `TDD 8`, tanpa WEBP, DOCX, XLSX, ZIP):
  - `KARYA_SUBMISSION`: PDF, PNG, JPEG, TXT, CSV, maksimal `10 MiB` (`10_485_760` byte).
  - `KARYA_PAYMENT_PROOF`: PDF, PNG, JPEG, maksimal `5 MiB` (`5_242_880` byte).
  - Ekstensi berbahaya (`.svg`, `.html`, `.exe`, `.js`, `.sh`, `.php`, dll.), ekstensi tidak cocok dengan MIME, dan path traversal (`..`, `/`, `\`) ditolak `422`.
- Penegakan server-side via `Storage.info()`: `createSubmission` dan `submitPaymentProof` memeriksa objek aktual di luar `$transaction` untuk memastikan objek ada (`NoSuchKey`/404 -> `422`), ukuran byte aktual berada di `1..maxBytes`, dan `contentType` cocok dengan allowlist serta ekstensi (ukuran aktual server disimpan pada `job_submission_files`).
- Rate limit `POST /uploads/sign`: maksimal 20 permintaan per 10 menit per pengguna (`429 RATE_LIMITED`). Nilai `expiresInSeconds: 120` di respons adalah petunjuk UI, sedangkan TTL token aktual diatur Supabase.
- Akses download admin pada `POST /uploads/sign-download` dibatasi hanya untuk assignment dengan sengketa berstatus `OPEN`.
- Server yang menyusun `objectKey` (`karya/assignments/<assignmentId>/submissions/<uuid>-<nama>` atau `.../payment-proof/<uuid>-<nama>`). Klien tidak pernah menentukan path bebas.
- Signed URL download memakai `POST` (bukan query string) agar `objectKey` tidak masuk log URL, dan signed URL/token tidak pernah ditulis ke `audit_logs` atau log aplikasi.
- Bukti bayar tidak otomatis menjadi `PAID`; konfirmasi akhir hanya boleh dilakukan oleh worker pemilik dengan `Idempotency-Key` UUID dan row lock `FOR UPDATE`.
- Catatan cakupan (`D-029`): inspeksi magic bytes isi file, penghapusan EXIF, dan pembersihan berkas upload yatim masuk agenda hardening pasca-MVP.
