# Rancangan WBS 4.7 (4.7.1) — F05 Keuangan: Ledger Transaksi IDR, Ownership, dan Summary

Tanggal: 4 Desember 2026  
PIC: Farros (`Elnathz`, Backend Engineer)  
Acuan: `PRD F05 FR-05.1 / FR-05.4 / AC-05`, `TDD 4.6 / 5.3 / 6.2 / 8`, `AGENTS.md 9`

## 1. Tujuan dan Batas Invarian Produk

Modul `FinanceModule` (WBS 4.7.1) menyediakan pencatatan arus kas pribadi berdenominasi Rupiah (`IDR`) secara akurat, privat, dan dapat dikoreksi tanpa penghapusan destruktif.

Invarian wajib:
1. Bukan rekening bank, bukan dompet digital, bukan escrow. Ringkasan selalu menyertakan penafian eksplisit bahwa angka adalah catatan arus kas pribadi dari transaksi yang dimasukkan, bukan saldo rekening bank atau dompet digital (`FINANCE_SUMMARY_DISCLAIMER`).
2. Nominal Rupiah disimpan sebagai integer `BIGINT` (`amount_idr > 0`) dan dikirim lewat JSON sebagai string integer tanpa float.
3. Defisit ditampilkan jujur sebagai nilai negatif (`netCashflowIdr < 0`, `isDeficit: true`).
4. Pengeluaran terkait judi (`is_gambling_related = true`, kategori `GAMBLING_LOSS`) dipisahkan secara privat dalam `gamblingExpenseIdr` tanpa pernah diekspos ke pengguna lain, mitra, atau log.
5. Catatan transaksi (`note`) dienkripsi dengan AES-256-GCM envelope (`APP_ENCRYPTION_KEY`, `KEY_VERSION`) yang terikat AAD `['finance-note', userId, transactionId, version, 'key' | 'body']`. Teks catatan maupun alasan pembatalan tidak pernah masuk `audit_logs` atau log aplikasi.
6. Tidak ada penghapusan fisik (`DELETE`). Koreksi dilakukan melalui `POST /finance/transactions/:id/void` dengan alasan dan pengganti atomik opsional (`replacement`), sehingga ringkasan hanya menghitung transaksi aktif (`voided_at IS NULL`) tanpa penghitungan ganda.

## 2. Skema Database (`20261204033000_finance_ledger`)

Di schema `pulih_private`:
- Enum `TransactionDirection`: `INCOME`, `EXPENSE`
- Enum `TransactionSourceType`: `MANUAL`, `KARYA`, `DEBT`
- Tabel `transaction_categories`:
  - Kolom: `id`, `user_id?`, `code`, `label`, `direction`, `is_gambling_related`, `active`, `created_at`
  - Partial unique index: `(code) WHERE user_id IS NULL` dan `(user_id, code) WHERE user_id IS NOT NULL`
  - Seed 10 kategori sistem: `SALARY`, `KARYA`, `FREELANCE`, `OTHER_INCOME`, `ESSENTIALS`, `BILLS`, `DEBT_PAYMENT`, `SAVINGS_GOAL`, `GAMBLING_LOSS` (`is_gambling_related = true`), `OTHER_EXPENSE`
  - Hak `pulih_runtime`: `SELECT, INSERT` (tanpa `UPDATE`/`DELETE`)
- Tabel `transactions`:
  - Kolom: `id`, `user_id`, `category_id`, `direction`, `amount_idr` (`BIGINT`), `occurred_on` (`DATE`), `note_ciphertext`, `source_type`, `source_id`, `voided_at`, `void_reason`, `replacement_of`, `created_at`, `updated_at`
  - Check constraints: `amount_idr > 0`, `replacement_of IS NULL OR replacement_of <> id`, konsistensi `voided_at` dan `void_reason`
  - Partial unique indexes: `(user_id, source_type, source_id) WHERE source_id IS NOT NULL AND voided_at IS NULL` (menjaga idempotensi impor Karya/utang) dan `(replacement_of) WHERE replacement_of IS NOT NULL`
  - Indeks query: `(user_id, occurred_on DESC, created_at DESC, id DESC)` dan `(user_id, voided_at, occurred_on)`
  - Hak `pulih_runtime`: `SELECT, INSERT, UPDATE` (tanpa `DELETE`)

## 3. Kontrak API (`/api/v1/finance`, `@Roles('USER')`, `Cache-Control: no-store`)

1. `GET /finance/categories`: query opsional `direction` (`INCOME` / `EXPENSE`). Mengembalikan kategori sistem dan milik sendiri yang aktif.
2. `GET /finance/transactions`: query opsional `from`, `to` (rentang maks 366 hari), `direction`, `categoryId`, `includeVoided` (default `false`), `cursor`, `limit` (1–50, default 20). Urutan stabil `(occurredOn DESC, createdAt DESC, id DESC)`. Hanya milik pemilik.
3. `POST /finance/transactions`: header `Idempotency-Key` UUID. Body `categoryId`, `direction`, `amountIdr` (string integer positif 1–12 digit, `422` bila `<= 0` atau desimal), `occurredOn` (`YYYY-MM-DD`, tolak `< 2000-01-01` atau masa depan -> `422`), `note?` (maks 500 karakter, tolak `<` / `>` -> `422`). Validasi kepemilikan kategori dan kecocokan arah kategori (`422`).
4. `POST /finance/transactions/:id/void`: header `Idempotency-Key` UUID. Body `reason` (3–250 karakter) dan opsional `replacement` (`CreateTransactionDto`). Mengunci baris dengan `FOR UPDATE OF t`, menolak pengguna asing (`404`), menolak sudah void (`409`), menolak transaksi bersumber `DEBT` (`409`). Jika `replacement` diisi, validasi kategori dan simpan transaksi baru dengan `replacementOf = id` secara atomik.
5. `GET /finance/summary`: query opsional `from`, `to` (default bulan berjalan sesuai timezone profil sampai hari ini; jika hanya `to` diisi maka `from` otomatis tanggal 1 bulan `to`; maks 366 hari). Menghitung `BigInt` murni atas transaksi aktif (`voidedAt IS NULL`): `totalIncomeIdr`, `totalExpenseIdr`, `netCashflowIdr`, `isDeficit`, `gamblingExpenseIdr`, `activeCount`, `byCategory` (urut menurun), dan `disclaimer`.

## 4. Strategi Pengujian

- Unit test (`apps/api/src/modules/finance/finance-rules.spec.ts`): parsing `BigInt` positif, rentang tanggal dan batas masa depan, agregasi defisit + pengeluaran perjudian privat, enkripsi/dekripsi AAD terikat `userId` & `transactionId`, serta encode/decode cursor.
- E2E HTTP boundary test (`apps/api/test/finance.e2e-spec.ts`): blokir role `PARTNER` murni (`403`), kategori, validasi `amountIdr: '0'` & salah arah (`422`), enkripsi catatan + audit bebas plaintext, idempotency replay & conflict (`409`), anti-IDOR `404` void oleh pengguna asing, void+replacement atomik tanpa penghitungan ganda, tolak void ganda (`409`), tolak void langsung `DEBT` (`409`), filter `includeVoided`, cursor pagination, dan isolasi daftar pemilik.
