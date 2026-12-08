# Rancangan WBS 4.8 (4.8.1) — F05 Keuangan: Debt Planner, Pembayaran Atomik, Proyeksi Jujur, dan Tujuan Dana

Tanggal: 4 Desember 2026  
PIC: Farros (`Elnathz`, Backend Engineer)  
Acuan: `PRD F05 FR-05.2 / FR-05.3 / AC-05`, `TDD 4.6 / 5.3 / 6.2 / 8`, `AGENTS.md 9`

## 1. Tujuan dan Batas Invarian Produk

WBS 4.8 (`4.8.1`) melengkapi `FinanceModule` dengan pencatatan utang per alias kreditur terenkripsi, pembayaran utang atomik tanpa pengurangan ganda, proyeksi pelunasan yang jujur (memisahkan estimasi dan aktual serta menampilkan defisit anggaran tanpa saran meminjam/berjudi), serta pencatatan tujuan dana dan alokasi aktual yang terpisah dari transaksi pengeluaran.

Invarian wajib:
1. Alias kreditur dienkripsi AES-256-GCM envelope terikat `['debt-creditor', userId, debtId, version, 'key' | 'body']`. Alias kreditur dan catatan tidak pernah ditulis ke `audit_logs` atau log aplikasi.
2. Satu pembayaran utang menghasilkan tepat satu transaksi `EXPENSE` (`sourceType: 'DEBT'`, `category: DEBT_PAYMENT`, `amountIdr = principal + interest + fee`) dan mengurangi `outstanding_idr` hanya sebesar `principal` (bukan bunga/biaya). Tidak ada pengurangan ganda.
3. Pembayaran pokok tidak boleh melebihi sisa utang tercatat (`principal > outstanding -> 422`). Saat `outstanding` mencapai `0`, status utang otomatis menjadi `PAID`.
4. Pembatalan pembayaran utang dilakukan secara atomik melalui `POST /finance/debts/:id/payments/:paymentId/void` di bawah row lock `FOR UPDATE OF d`, menandai `debt_payments` dan `transactions` sebagai void bersamaan, lalu menghitung ulang `outstanding_idr = initial_amount_idr - SUM(active principal_idr)` (kembali `ACTIVE` jika sisa > 0).
5. Proyeksi pelunasan:
   - `interestBps` dan `feesIdr` kosong/0: ceiling `BigInt` murni (`Rp6.000.000 / Rp750.000 = 8` bulan), `projectionKind: 'PRINCIPAL_ONLY_NO_INTEREST'`, `isEstimate: true`.
   - Utang berbunga atau berbiaya (`interestBps > 0` atau `feesIdr > 0`): `projectionKind: 'INTEREST_NOT_PROJECTED'`, `estimatedMonths: null` (tanpa asumsi bunga palsu).
   - Anggaran defisit (`available <= 0`): `projectionKind: 'BUDGET_DEFICIT'`, `isDeficit: true`, `availableIdr` jujur nol/negatif, `estimatedMonths: null`, dan rujukan dukungan resmi (OJK / halaman Bantuan) tanpa saran meminjam atau berjudi.
6. Alokasi tujuan dana (`goal_allocations`) terpisah dari transaksi ledger (tidak otomatis dihitung sebagai pengeluaran), mengizinkan total alokasi melewati target (`displayPercent` dibatasi 100, `rawPercent` apa adanya), dan selalu menyertakan penafian bukan saldo rekening bank.

## 2. Skema Database (`20261204204500_finance_debts_goals`)

Di schema `pulih_private`:
- Enum `DebtStatus`: `ACTIVE`, `PAID`
- Enum `FinancialGoalStatus`: `ACTIVE`, `ARCHIVED`
- Tabel `debts`: `initial_amount_idr > 0`, `0 <= outstanding_idr <= initial_amount_idr`, `interest_bps` 0..100000, `fees_idr >= 0`, konsistensi `status` vs `outstanding_idr`, indeks `(user_id, status, due_on ASC, id ASC)`.
- Tabel `debt_payments`: `UNIQUE(transaction_id)`, semua nominal `>= 0`, `principal + interest + fee > 0`, konsistensi `voided_at`/`void_reason`, indeks `(debt_id, paid_on DESC, created_at DESC, id DESC)`.
- Tabel `financial_goals`: `target_idr > 0`, `name` 2..80 karakter, indeks `(user_id, status, created_at DESC, id DESC)`.
- Tabel `goal_allocations`: `amount_idr > 0`, konsistensi `voided_at`/`void_reason`, indeks `(goal_id, allocated_on DESC, created_at DESC, id DESC)` dan `(user_id, goal_id, voided_at)`.
- Hak `pulih_runtime`: `SELECT, INSERT, UPDATE` (tanpa `DELETE`).

## 3. Kontrak API (`/api/v1/finance`, `@Roles('USER')`, `Cache-Control: no-store`)

- `GET /finance/debts` (`status?`) dan `POST /finance/debts` (`Idempotency-Key`)
- `POST /finance/debts/:id/payments` (`Idempotency-Key`)
- `POST /finance/debts/:id/payments/:paymentId/void` (`Idempotency-Key`)
- `GET /finance/debts/:id/projection` (`monthlyAllocationIdr` atau breakdown `monthlyIncomeIdr` + `essentialsIdr?` + `reserveIdr?` + `mandatoryObligationsIdr?`)
- `GET /finance/goals` (`status?`), `POST /finance/goals` (`Idempotency-Key`), `PATCH /finance/goals/:id`
- `POST /finance/goals/:id/allocations` (`Idempotency-Key`), `POST /finance/goals/:id/allocations/:allocationId/void` (`Idempotency-Key`)
