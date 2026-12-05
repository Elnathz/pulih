# Laporan Load Test, Review Query/Index, dan Monitoring WBS 6.5

Tanggal uji: 6 Desember 2026 (baseline `2026-12-05T17:41:25Z`, pasca-optimasi Opsi B `2026-12-05T18:26:50Z`)
Penanggung jawab: Farros (Backend Engineer, `dev-eln`)
Serah terima ke: Satria (DevOps, WBS `6.3` / `6.4` / `7.1`)
Acuan: `PRD NFR-04`, `PRD NFR-07`, `TDD 4`, `TDD 10`, WBS `6.5` / `6.5.1`

## 1. Ringkasan Eksekutif

Pengujian beban 20 virtual user (`20 VU x 10s`) terhadap staging API live (`https://api-dev.mulaipulih.my.id`) dan audit query `EXPLAIN (ANALYZE, BUFFERS)` terhadap PostgreSQL `pulih-development` menghasilkan temuan berikut:

1. Stabilitas (error rate): LULUS. Seluruh 3 skenario pada baseline maupun pasca-optimasi berjalan dengan `0%` error (target `PRD NFR-04` di bawah `1%`).
2. Baca publik (`public_reads_mix`): LULUS. Baseline `p95 = 415,7 ms` (`117,2 rps`), turun menjadi `p95 = 232,6 ms` (`192,0 rps`, +64% throughput, -44% p95) pasca-Opsi B (target di bawah `500 ms`).
3. Baca terautentikasi (`authed_reads_mix`): MEMBAIK SIGNIFIKAN, p95 masih dipengaruhi jarak region Sydney. Baseline `p95 = 2.468,7 ms` (`p50 = 1.717,7 ms`, `11,0 rps`) turun menjadi `p95 = 1.348,6 ms` (`p50 = 444,6 ms` sudah di bawah `500 ms`, `32,6 rps`, hampir 3x throughput, -45% p95).
4. Mutasi terautentikasi (`authed_finance_mutation`): MEMBAIK SIGNIFIKAN, p95 masih dipengaruhi RTT lintas-wilayah transaksi SQL ke Sydney. Baseline `p95 = 3.824,4 ms` (`p50 = 3.053,6 ms`, `6,1 rps`) turun menjadi `p95 = 2.129,3 ms` (`p50 = 1.270,9 ms`, `13,0 rps`, lebih dari 2x throughput, -44% p95).
5. Query dan indeks database: SEHAT. Seluruh 4 query baca P0 utama memakai `Index Scan` atau `Bitmap Index Scan` tanpa `Seq Scan`, dengan waktu eksekusi PostgreSQL `0,102 ms` sampai `6,897 ms`. Query baru `AuthService.authenticate` terverifikasi `1,381 ms` lewat `EXPLAIN ANALYZE`.

Kesimpulan utama: latensi tinggi pada rute terautentikasi di 20 VU bukan berasal dari SQL lambat atau kekurangan indeks, melainkan dari kombinasi ukuran pool `pg` default (`max: 10`), beberapa round-trip WAN berurutan per request (VPS DEPA ke Supabase Sydney `ap-southeast-2`), dan panggilan HTTP langsung `supabase.auth.getUser(token)` pada setiap mutasi.

## 2. Lingkungan dan Metodologi Pengujian

- Target HTTP: `https://api-dev.mulaipulih.my.id` (VPS DEPA di belakang reverse proxy Caddy).
- Database staging: Supabase `pulih-development` (`ap-southeast-2` Sydney, 15 migrasi terpasang, 41 tabel di schema `pulih_private`).
- Skrip uji reproduktif: `apps/api/scripts/load-test-p0.mjs` (Node 26 ESM tanpa dependensi tambahan).
- Konfigurasi beban: `LOAD_TEST_VUS=20`, `LOAD_TEST_DURATION_SEC=10`.
- Isolasi data uji: akun uji sintetis sementara dibuat via Supabase Auth Admin, diberi profil `ACTIVE` + role `USER` + consent `terms`/`privacy`, dipakai selama 10 detik per skenario, lalu seluruh baris sintetis (`transactions`, `idempotency_keys`, `audit_logs`, `consents`, `user_roles`, `profiles`, `auth.users`) dihapus bersih di blok `finally` (`0` baris tersisa).

Cara menjalankan ulang:

```bash
LOAD_TEST_BASE_URL="https://api-dev.mulaipulih.my.id" \
LOAD_TEST_VUS=20 \
LOAD_TEST_DURATION_SEC=10 \
LOAD_TEST_BEARER_TOKEN="<access-token-akun-uji-sintetis>" \
node apps/api/scripts/load-test-p0.mjs
```

Tanpa `LOAD_TEST_BEARER_TOKEN`, skrip hanya menjalankan `public_reads_mix`.

## 3. Hasil Load Test Live Staging (20 VU x 10s)

### 3.1 Baseline sebelum optimasi (`2026-12-05T17:41:25Z`)

| Skenario | Endpoint yang Diuji | Total Req | RPS | Error | p50 (ms) | p95 (ms) | p99 (ms) | Max (ms) | Target `PRD NFR-04` | Status |
|---|---|---:|---:|---:|---:|---:|---:|---:|---|---|
| `public_reads_mix` | `GET /health`, `/education/articles`, `/interventions/templates`, `/screening/instruments/current` | 1.207 | 117,2 | 0 (0%) | 175,3 | 415,7 | 626,1 | 849,3 | `p95 < 500 ms`, error `< 1%` | LULUS |
| `authed_reads_mix` | `GET /me`, `/dashboard`, `/karya/jobs`, `/finance/summary` | 129 | 11,0 | 0 (0%) | 1.717,7 | 2.468,7 | 2.574,7 | 2.607,8 | `p95 < 500 ms`, error `< 1%` | MELEBIHI TARGET |
| `authed_finance_mutation` | `POST /finance/transactions` (header `Idempotency-Key` UUID unik) | 80 | 6,1 | 0 (0%) | 3.053,6 | 3.824,4 | 4.055,5 | 4.055,5 | `p95 < 1.000 ms`, error `< 1%` | MELEBIHI TARGET |

### 3.2 Pasca-optimasi Opsi B setelah deploy PR #55 (`2026-12-05T18:26:50Z`, `develop` `c099c6f`)

| Skenario | Total Req | RPS (Delta) | Error | p50 (ms) (Delta) | p95 (ms) (Delta) | p99 (ms) | Max (ms) | Status terhadap `PRD NFR-04` |
|---|---:|---|---:|---|---|---:|---:|---|
| `public_reads_mix` | 1.963 | 192,0 (+64%) | 0 (0%) | 120,3 (-31%) | 232,6 (-44%) | 553,3 | 752,7 | LULUS (`< 500 ms`, 0% error) |
| `authed_reads_mix` | 367 | 32,6 (+196%) | 0 (0%) | 444,6 (-74%) | 1.348,6 (-45%) | 1.366,1 | 1.383,0 | p50 LULUS (`< 500 ms`); p95 tertahan RTT VPS DEPA -> Sydney |
| `authed_finance_mutation` | 144 | 13,0 (+113%) | 0 (0%) | 1.270,9 (-58%) | 2.129,3 (-44%) | 3.093,0 | 3.093,3 | 0% error; p95 tertahan RTT 7 round-trip SQL transaksi ke Sydney |

Catatan: kedua pengujian memakai skrip, parameter (`20 VU x 10s`), target live (`https://api-dev.mulaipulih.my.id`), dan pembersihan fixture sintetis yang sama (`0` baris tersisa). Sisa latensi di atas target pada rute terautentikasi bukan lagi bottleneck SQL atau pool, melainkan jarak wilayah VPS DEPA ke Supabase staging (`ap-southeast-2` Sydney), sehingga menjadi dasar keputusan penentuan region database produksi di WBS `7.1`.

## 4. Review Query dan Indeks (`EXPLAIN (ANALYZE, BUFFERS)`)

Seluruh query baca P0 utama diaudit langsung pada database `pulih-development` dengan `EXPLAIN (ANALYZE, BUFFERS)`:

| Jalur P0 | Tabel Utama | Rencana Indeks Aktual | Waktu Eksekusi DB | Temuan |
|---|---|---|---:|---|
| `GET /education/articles` | `pulih_private.articles` | `Index Scan Backward using articles_status_published_at_id_idx` | `0,722 ms` | Optimal, tanpa `Seq Scan` |
| `GET /karya/jobs` | `pulih_private.jobs`, `pulih_private.partners` | `Index Scan using jobs_status_deadline_at_id_idx` + `partners_status_created_at_id_idx` | `6,897 ms` | Optimal, tanpa `Seq Scan` |
| `GET /finance/transactions` | `pulih_private.transactions` | `Index Scan using transactions_user_id_occurred_on_created_at_id_idx` | `1,359 ms` | Optimal, tanpa `Seq Scan` |
| `GET /community/posts` | `pulih_private.posts` | `Bitmap Index Scan on posts_status_created_at_id_idx` | `0,102 ms` | Optimal, tanpa `Seq Scan` |

Audit `supabase_mcp` Performance Advisor pada `pulih-development`:
- 20 catatan level `INFO` `unindexed_foreign_keys`: mayoritas kolom aktor audit/admin (`verified_by`, `reviewed_by`, `decided_by`, `issued_by`, `revoked_by`, `created_by`, `resolved_by`) yang tidak dipakai pada jalur baca hot-path P0. Tidak perlu menambah indeks massal sebelum ada query filter pada kolom tersebut karena dapat memperlambat operasi `INSERT`/`UPDATE`.
- 14 catatan level `INFO` `unused_index`: wajar pada database staging dengan volume baris rendah. Jangan dihapus karena dibutuhkan untuk jalur P0 produksi (`user_id`, `status`, `created_at`, unique partial index).

Audit `supabase_mcp` Security Advisor pada `pulih-development`:
- `0` temuan pada seluruh 41 tabel schema `pulih_private`.
- 2 peringatan level platform Supabase di luar `pulih_private` untuk ditindaklanjuti di WBS `7.1` (pra-produksi): fungsi `public.rls_auto_enable()` (`SECURITY DEFINER`) dan setelan `auth_leaked_password_protection` yang belum diaktifkan di dashboard Supabase Auth.

## 5. Analisis Akar Masalah Latensi Terautentikasi (20 VU)

Berdasarkan inspeksi langsung pada kode `apps/api`:

1. Pool koneksi `pg` memakai default `max: 10` (`apps/api/src/modules/database/prisma.service.ts:13`, `new PrismaPg({ connectionString })`). Pada beban 20 VU serentak, 10 request pertama memegang koneksi selama beberapa round-trip WAN, sementara 10 request lainnya mengantre hingga slot pool bebas. Efek antrean ini melipatgandakan `p50` dan `p95`.
2. Beberapa query DB berurutan di `AuthGuard` sebelum handler berjalan:
   - `AuthService.authenticate()` (`apps/api/src/modules/auth/auth.service.ts:18-29`) membaca `profile` beserta relasi `roles` (Prisma menjalankan query relasi terpisah).
   - `AuthService.assertRequiredConsents()` (`apps/api/src/modules/auth/auth.service.ts:54-57`) menjalankan query tambahan ke `consents` pada setiap request terautentikasi (`apps/api/src/modules/auth/auth-guard.ts:40`).
   - Total 3 sampai 4 round-trip DB habis sebelum masuk ke controller `/dashboard`, `/karya/jobs`, atau `/finance/summary`.
3. Panggilan HTTPS langsung ke Supabase Auth pada setiap mutasi (`apps/api/src/modules/auth/auth-guard.ts:44` -> `apps/api/src/modules/auth/email-verifier.ts:10`): `this.client.auth.getUser(token)` menambahkan 1 round-trip HTTPS lintas-wilayah dari VPS DEPA ke Supabase Sydney pada setiap `POST`/`PUT`/`PATCH`/`DELETE`.
4. Transaksi mutasi multi-langkah di atas koneksi WAN (`apps/api/src/modules/finance/finance.service.ts:323-402`): `createTransaction` menjalankan `BEGIN`, pembersihan + cek `idempotencyKey`, validasi `transactionCategory`, `transaction.create`, `idempotencyKey.create`, `auditLog.create`, dan `COMMIT` secara berurutan di satu koneksi pool yang ditahan sampai commit selesai.
5. Jarak wilayah VPS dan Supabase: staging memakai `pulih-development` di `ap-southeast-2` (Sydney), sedangkan proyek `pulih-production` (`nhcyqfrwahpmjenxcdbp`) saat ini berada di `ap-northeast-1` (Tokyo). Keduanya tidak satu wilayah dengan lokasi VPS Indonesia/Singapura, sehingga setiap round-trip SQL berurutan memakan ratusan milidetik jaringan.

## 6. Mitigasi yang Diterapkan di `dev-eln` dan Tindak Lanjut

Tiga mitigasi backend telah diimplementasikan di `dev-eln` (Opsi B, tanpa migrasi DB dan tanpa perubahan kontrak API):

1. Konsolidasi `AuthService.authenticate` menjadi 1 query SQL terparameter (`apps/api/src/modules/auth/auth.service.ts` dan `apps/api/src/modules/auth/auth-guard.ts`): membaca `profiles`, `roles`, dan status consent aktif (`terms`, `privacy`) dalam 1 round-trip PostgreSQL (sebelumnya 4 query berurutan). Status profil tetap dibaca live dari DB di setiap request tanpa cache agar suspend berlaku seketika.
2. Konfigurasi pool `PrismaPg` terukur (`apps/api/src/modules/database/prisma.service.ts`): menaikkan default `max` dari `10` ke `20` (dapat diatur lewat `DATABASE_POOL_MAX` `1..50`, `DATABASE_POOL_IDLE_TIMEOUT_MS`, `DATABASE_POOL_CONNECTION_TIMEOUT_MS`, fail-closed jika tidak valid) untuk menghilangkan antrean 2x pada 20 VU.
3. Cache memori jangka pendek untuk `EmailVerifier` (`apps/api/src/modules/auth/email-verifier.ts` dan `apps/api/src/modules/auth/auth-runtime.ts`): menyimpan hanya hasil verifikasi sukses selama `60` detik (env `EMAIL_VERIFIER_CACHE_TTL_MS` `0..300000`, maks 5.000 entri) dengan key `SHA-256(token + "\0" + subject)` tanpa pernah menyimpan JWT mentah atau meng-cache kegagalan (`401`/`403`/`503`).

Catatan hasil pengukuran ulang: pengukuran pasca-deploy `c099c6f` pada Bagian 3.2 mengonfirmasi penurunan `p95` sebesar `44-45%` di seluruh 3 skenario, lonjakan throughput `authed_reads_mix` hampir `3x` (`11,0 -> 32,6 rps`), dan `0%` error. Sisa latensi terautentikasi terisolasi pada jarak region Supabase staging (`ap-southeast-2` Sydney).

Tindak lanjut infrastruktur (Satria, sebelum WBS `7.1`):
- Uji latensi RTT jaringan dari VPS DEPA ke `pulih-production` (`ap-northeast-1` Tokyo) sebelum migrasi produksi pertama dijalankan. Jika RTT Tokyo masih tinggi dan proyek produksi masih kosong (`0` migrasi), pertimbangkan proyek produksi di wilayah terdekat (`ap-southeast-1` Singapura) sebelum cutover WBS `7.1`.

## 7. Batasan Ruang Lingkup Uji Saat Ini

1. Chat realtime Socket.IO (F13 Messaging, P1): modul `messaging` belum diimplementasikan pada tahap P0 saat ini, sehingga skenario beban WebSocket/Socket.IO belum dapat diuji dan akan ditambahkan hanya jika F13 masuk ruang lingkup.
2. Metrik CPU dan RAM kontainer VPS DEPA (`docker stats`): sesi backend tidak memiliki akses SSH langsung ke VPS DEPA. Satria perlu mengambil cuplikan `docker stats --no-stream` dan log Caddy/API selama menjalankan ulang `apps/api/scripts/load-test-p0.mjs` di VPS staging pada WBS `6.3` / `6.4` untuk melengkapi baseline konsumsi memori VPS 4 GB (`D-027`, `PRD NFR-07`).
