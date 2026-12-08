# Rancangan WBS 2.9.1 Dashboard Pemulihan (F10)

Status: Rancangan berdasarkan keputusan Farros (2 Des 2026). Acuan: PRD F10 (`FR-10.1`, `FR-10.2`), TDD bagian 5.1 dan 6.2, AGENTS.md bagian 2.1, 7, 9, dan 10, serta D-026.

## Tujuan dan batas

Menyediakan satu endpoint agregasi privat `GET /api/v1/dashboard` milik pengguna aktif (`@Roles('USER')`) untuk WBS 2.10 (Iqbal). Endpoint ini menggabungkan data otoritatif yang sudah ada (Nyala dan Jeda) bersama aturan tindakan harian deterministik, tanpa prediksi risiko klinis, tanpa diagnosis, dan tanpa migrasi database baru.

Keputusan yang sudah disetujui Farros:
1. Kontrak penuh F10 memakai Pilihan A: bagian untuk modul Sprint 3 dan 4 yang belum dibangun (`karya`, `finance`, `consultation`) tetap ada di DTO dengan penanda eksplisit `available: false` dan nilai `null` (bukan angka `0` palsu). Ketika WBS 4.4, 4.8, dan 5.7 selesai, `DashboardService` tinggal menyambungkan query tanpa memecah kontrak frontend.
2. Filter periode opsional `windowDays` menerima allowlist ketat `7 | 30 | 60 | 90` dengan nilai bawaan `30`. Filter ini mengatur jendela perhitungan `triggerPattern` dan hitungan sesi Jeda dalam jendela (`sessionsInWindow`) secara konsisten. Metrik kumulatif Nyala (`checkinStreak`, `confirmedNoStreak`, `totalCheckins`, `milestones`) tetap memakai perhitungan otoritatif sepanjang riwayat agar 100% cocok dengan `GET /api/v1/recovery/summary`.
3. Preferensi `hide_streak` dan tabel `recovery_profiles` ditunda ke P1 (`FR-12.1`, WBS 5.1) agar WBS 2.9 tidak memerlukan migrasi baru dan tim tetap fokus pada P0.

## Kontrak API

### Request
- `GET /api/v1/dashboard`
- Header wajib: `Authorization: Bearer <token>` (role `USER`, profil `ACTIVE`, consent wajib `terms` dan `privacy` aktif).
- Query opsional:
  - `windowDays`: integer, salah satu dari `7`, `30`, `60`, `90` (default `30`). Nilai di luar allowlist ditolak `400`.
- Header respons: `Cache-Control: no-store`.

### Response `200` (`{ data: DashboardDto }`)
- `localToday`: string `YYYY-MM-DD` (berdasarkan `profile.timezone`).
- `asOfDate`: string `YYYY-MM-DD` (tanggal jangkar streak dari Nyala).
- `timezone`: string IANA timezone profil.
- `windowDays`: `7 | 30 | 60 | 90`.
- `generatedAt`: RFC3339 UTC.
- `recovery`:
  - Seluruh field otoritatif `RecoverySummaryDto` (`localToday`, `asOfDate`, `todayProvisional`, `checkinStreak`, `confirmedNoStreak`, `totalCheckins`, `confirmedNoDays`, `skippedDays`, `emptyDays`, `milestones`).
  - `todayStatus`: `'NO' | 'YES' | 'SKIP' | null` (`null` bila hari ini belum diisi).
  - `recentRelapseDate`: string `YYYY-MM-DD | null` (tanggal terbaru berstatus `YES` dalam 7 hari terakhir `[localToday - 6, localToday]`).
- `triggerPattern`:
  - `sufficientData`: boolean (`sampleSize >= 7`).
  - `minRequired`: integer (`7`).
  - `sampleSize`: integer (jumlah hari check-in dalam `windowDays` terakhir yang memiliki minimal 1 `trigger`).
  - `windowDays`: `7 | 30 | 60 | 90`.
  - `topTriggers`: array `{ trigger: CheckinTrigger, count: number }[]`, diurutkan dari `count` tertinggi lalu alfabetis kode pemicu. Bernilai `[]` jika `sufficientData` adalah `false`.
  - `source`: `'SELF_REPORT_CHECKINS'`.
  - `updatedAt`: RFC3339 UTC | null (tanggal/waktu referensi data check-in terbaru di jendela atau `null` bila kosong).
- `jeda`:
  - `consentActive`: boolean (apakah consent opsional `intervention` aktif).
  - `totalSessions`: integer.
  - `sessionsInWindow`: integer (jumlah sesi Jeda dalam `windowDays` terakhir berdasarkan tanggal lokal pengguna).
  - `lastSessionAt`: RFC3339 UTC | null.
  - `lastTrigger`: `CheckinTrigger | null`.
- `karya`:
  - `available`: boolean (`false` sampai WBS 4.4 selesai).
  - `activeAssignmentsCount`: integer | null (`null` saat `available: false`).
  - `confirmedIncomeIdr`: string | null (`null` saat `available: false`).
  - `updatedAt`: RFC3339 UTC | null.
- `finance`:
  - `available`: boolean (`false` sampai WBS 4.8 selesai).
  - `goalsCount`: integer | null.
  - `actualGoalsTotalIdr`: string | null.
  - `updatedAt`: RFC3339 UTC | null.
- `consultation`:
  - `available`: boolean (`false` sampai P1 WBS 5.7 aktif).
  - `nextAppointmentAt`: RFC3339 UTC | null.
  - `updatedAt`: RFC3339 UTC | null.
- `crisisReferral`: `CrisisReferralDto` (memakai ulang `buildCrisisReferral(false)` dari modul Jeda agar rujukan resmi `/bantuan` dan Healing119 konsisten).
- `actions`: array `DashboardActionDto[]` terurut deterministik sesuai `FR-10.2`:
  1. `IMMEDIATE_HELP` (selalu urutan pertama, arah `/bantuan` atau `/jeda`, `reasonCode: 'ALWAYS_AVAILABLE_SUPPORT'`).
  2. `DAILY_CHECKIN` (muncul jika `recovery.todayStatus === null`, arah `/check-in`, `reasonCode: 'TODAY_CHECKIN_EMPTY'`).
  3. `RELAPSE_REFLECTION` (muncul jika `recovery.recentRelapseDate !== null`, bahasa suportif tanpa hukuman, arah `/jeda`, `reasonCode: 'RECENT_GAMBLING_REPORTED'`).
  4. Slot `FINANCE_PLAN`, `ACTIVE_KARYA`, `SCHEDULED_HELP` hanya ditambahkan setelah modul terkait `available: true` dan memiliki data nyata.
  - Setiap item memuat `code`, `priority`, `title`, `description`, `route`, `dismissible: true`, `reasonCode`, `reasonLabel`, `source`, `updatedAt`.
- `disclaimer`: teks eksplisit bahwa seluruh ringkasan berasal dari laporan mandiri (self-report), bukan diagnosis dan bukan prediksi risiko klinis.

## Arsitektur dan keamanan

- Lokasi kode: di modul `apps/api/src/modules/recovery/` (`dashboard.dto.ts`, `dashboard-rules.ts`, `dashboard.service.ts`, `dashboard.controller.ts`), sesuai pemetaan `AGENTS.md 2.1`.
- Tidak ada circular import antarmodul: `DashboardService` membaca tabel `pulih_private` milik sendiri lewat `PrismaService` dan memakai ulang helper `readSummary` / `withMilestones` dari modul `recovery` serta fungsi murni `buildCrisisReferral` dari `intervention-rules.ts`.
- Seluruh pembacaan dijalankan dalam satu transaksi `RepeatableRead` dengan filter ketat `userId = profile.id` dari JWT terverifikasi.
- Catatan terenkripsi `daily_checkins.note_ciphertext` tidak pernah dipilih (`select`), didekripsi, atau dikirim di `/dashboard`.
- Performa: query `daily_checkins` memanfaatkan indeks `(user_id, local_date)` dengan batas maksimal 90 hari, dan `intervention_sessions` memanfaatkan indeks `(user_id, created_at, id)`.
- Tambahkan `'windowDays'` ke `validationFields` di `apps/api/src/app.setup.ts` agar galat validasi parameter tidak dipetakan menjadi `_form`.

## Rencana verifikasi

1. Unit test (`dashboard-rules.spec.ts`):
   - Urutan aksi deterministik sesuai `FR-10.2` pada keadaan kosong, belum check-in hari ini, sudah check-in `NO`, ada relapse dalam 7 hari, dan di luar 7 hari.
   - `triggerPattern` dengan `sampleSize < 7` mengembalikan `sufficientData: false` dan `topTriggers: []`, serta `sampleSize >= 7` mengembalikan urutan hitungan yang stabil.
   - Pastikan tidak ada skor risiko klinis dan semua item aksi punya `reasonCode`, `source`, `updatedAt`, dan `dismissible: true`.
2. E2E HTTP test (`test/dashboard.e2e-spec.ts`):
   - `401` tanpa token, `403` untuk role selain `USER`.
   - `400` untuk `windowDays` di luar `[7, 30, 60, 90]` atau field tambahan yang tidak dikenal.
   - `200` dengan `Cache-Control: no-store`, nilai default `windowDays: 30`, dan variasi `7`, `60`, `90`.
   - Memverifikasi `karya.available === false`, `finance.available === false`, `consultation.available === false`, `crisisReferral` selalu ada, dan catatan check-in privat tidak muncul di respons.
3. Kontrak dan gerbang penuh: `contracts:generate`, `contracts:check`, `lint`, `typecheck`, `test`, `test:e2e`, `build`.

## Handoff ke Iqbal (WBS 2.10)

- Gunakan `windowDays` (`7`, `30`, `60`, `90`, default `30`) untuk kontrol filter periode di UI Dashboard.
- Jika `triggerPattern.sufficientData === false`, tampilkan keadaan kosong jujur (`sampleSize` dari `7` check-in berpemicu).
- Jika `karya.available === false`, `finance.available === false`, atau `consultation.available === false`, tampilkan status jujur bahwa modul belum aktif (bukan angka Rp0).
- Semua saran di `actions` boleh diabaikan pengguna di klien, sementara `crisisReferral` tetap selalu dapat diakses.
- Toggle `hide_streak` belum disediakan di backend P0 dan ditunda ke P1 (`FR-12.1`).
