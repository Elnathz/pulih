# Rancangan WBS 4.10 — F05 Keuangan UI

Tanggal: 6 Desember 2026  
PIC: Iqbal (`norelac`, Frontend Engineer)  
Acuan: `PRD F05 FR-05.1 / FR-05.2 / FR-05.3 / FR-05.4 / AC-05`, `TDD 4.6 / 6.2 / 8`, `AGENTS 8 / 9`, handoff Farros WBS 4.7 / 4.8 / 4.9, `D-030`

## 1. Tujuan

Mengganti stub `/keuangan` (`ModuleShellPage`) menjadi halaman kerja nyata yang memakai kontrak Finance dari `@pulih/contracts`: buku catatan manual privat, pelunasan pokok utang, proyeksi jujur, tujuan dana, dan impor pendapatan Karya opsional. Frontend hanya membaca dan memutasi lewat API; seluruh angka dan keputusan uang tetap milik backend (`AGENTS 0.5`).

## 2. Batas invariant yang dijaga di UI

1. Nominal selalu dikirim sebagai string integer (`"250000"`), tanpa titik/koma. Input diparsing `normalizeIdrInput`; desimal/koma (`"2500.50"`, `"1,250,000"`) ditolak, tidak dibentuk ulang menjadi uang.
2. Setiap mutasi membawa `Idempotency-Key` UUID lewat `useIdempotencyKeys()` per payload (`AGENTS 7.5`).
3. `summary.disclaimer`, `goal.disclaimer`, dan `projection.disclaimer` selalu dirender; angka bukan saldo bank/dompet.
4. Defisit ditampilkan jujur: `summary.isDeficit` dan `projection.isDeficit` diberi label tegas, bukan disembunyikan.
5. `gamblingExpenseIdr` hanya muncul di kartu privat pengguna sendiri.
6. Proyeksi selalu menampilkan `label` + `disclaimer`, `supportReferral` saat `isDeficit`, dan menyembunyikan estimasi bulan saat `projectionKind === "INTEREST_NOT_PROJECTED"`. Kalkulator baru memanggil API setelah tombol "Hitung proyeksi" ditekan.
7. Tujuan memakai `displayPercent` untuk bilah progres dan menampilkan `rawPercent` mentah.
8. Void utang lewat `/finance/debts/:id/payments/:paymentId/void`, bukan `/finance/transactions/:id/void`. Koreksi (`replacement`) hanya untuk entri `MANUAL`; entri `KARYA`/`DEBT` hanya boleh void tanpa pengganti (backend menolak `replacement` KARYA `422` dan void DEBT `409`).
9. Impor Karya butuh centang konfirmasi eksplisit (`confirmImport: true`), dan tombol impor dinonaktifkan untuk item `demoOnlySnapshot === true` atau yang sudah punya `importedTransactionId`.

## 3. Struktur berkas

Baru di `apps/web/src/features/finance/`:
- `constants.ts` — tipe dari `@pulih/contracts`, label arah/status/sumber, helper IDR (`normalizeIdrInput`, `toIdrPayload`) dan periode (`resolveFinancePeriod`, `todayIsoDate`).
- `schema.ts` — Zod untuk form transaksi, void, utang, pembayaran utang, tujuan, alokasi.
- `finance-api.ts` — hook TanStack Query (`useFinanceCategories`, `useFinanceTransactions` infinite, `useFinanceSummary`, `useFinanceDebts`, `useDebtProjection`, `useFinanceGoals`, `useKaryaImports`) dan mutation dengan invalidasi area `finance` + `dashboard`.
- `finance-summary-panel.tsx` — ringkasan periode, kartu judi privat, rincian kategori.
- `transaction-form.tsx` / `transaction-panel.tsx` — catat, saring, koreksi (void + replacement), void ber-alasan.
- `debt-panel.tsx` — kartu utang, pembayaran, void, kalkulator proyeksi.
- `goal-panel.tsx` — kartu tujuan, alokasi, void, arsip.
- `karya-import-panel.tsx` — daftar pembayaran Karya dan dialog impor.
- `void-reason-dialog.tsx` — gerbang alasan bersama untuk semua void.
- `keuangan-workspace.tsx` — rangka halaman: gerbang sesi, ringkasan, tab Catatan/Utang/Tujuan.

Diubah: `apps/web/src/app/(user)/keuangan/page.tsx` (pakai `KeuanganWorkspace`), `apps/web/src/lib/api/query-keys.ts` (kunci finance).

## 4. Tes

- `constants.spec.ts` — normalisasi IDR menolak desimal/koma, rentang periode, tanggal lokal.
- `keuangan-workspace.spec.tsx` — disclaimer + defisit + kartu judi, ledger kosong, sandbox Karya dinonaktifkan, aksi koreksi hanya pada entri `MANUAL`.
- `keuangan-route.spec.tsx` — `/keuangan` tetap terlindungi dan merender tab.
- `query-keys.spec.ts` — kunci finance dibersihkan saat logout.

## 5. Verifikasi

`pnpm --filter @pulih/web` jalankan `lint`, `typecheck`, `test`, dan `build`. Uji live staging setelah masuk `develop`.
