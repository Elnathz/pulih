# Runbook Cutover Produksi, Operasional, Pemulihan Akses, dan Keberlanjutan Layanan (WBS 7.2 & WBS 7.7)

Tanggal penyusunan: 7 Desember 2026 (diperbarui pasca hardening `8de4409` dan keputusan `D-035`..`D-039` / Issue #123: 10 Desember 2026)
Pemilik: Satria (DevOps, `dev-satria`)
Maintainer cadangan & reviewer keamanan: Farros (`dev-eln`)
Verifikasi rilis web: Iqbal (`dev-iqbal`)
Status: **Cutover `WBS 7.2`, smoke E2E produksi `WBS 7.3` (`39/39`), walkthrough Incognito `WBS 7.6`, dan hardening header Caddy (`8de4409`) sudah LIVE & lulus penuh**; tersisa gerbang penutupan `WBS 7.7` (Issue #123): (1) rilis gabungan final `develop -> main` + backup drill final pasca 14 Des 23.59 WIB setelah gerbang QA (`#121`/`#122`/`#96`/`#107`) & persetujuan Farros, (2) verifikasi perpanjangan otomatis VPS DEPA via dompet melewati 27 Januari 2027, dan (3) konfirmasi akhir 2 maintainer bersama Farros
Acuan: `TDD 10`, `TDD 11 T16`, `SETUP 6` & `7`, `D-027`, `D-031`..`D-039`, `Issue #123`, `infra/vps-and-dns-plan.md`, `infra/deploy-and-ci-guide.md`, `docs/release/wbs-6-4-backup-rollback-monitoring.md`, `docs/release/wbs-7-1-production-readiness.md`, `docs/release/wbs-7-3-production-smoke.md`, `docs/release/wbs-7-6-readme-walkthrough.md`

Dokumen ini menjadi panduan operasional utama untuk menjalankan cutover produksi (`WBS 7.2`) dan menjaga ketersediaan Pulih sejak submission **18 Desember 2026** hingga final luring TECHCOMFEST 2027 di Politeknik Negeri Semarang pada **27 Januari 2027** (`WBS 7.7`). Tidak ada IP publik, kredensial, token, atau password yang disimpan di berkas ini.

---

## 1. Prasyarat Wajib Sebelum Cutover Produksi (`WBS 7.2`)

Cutover produksi **dilarang** dijalankan sebelum seluruh gerbang di bawah ini terpenuhi dan Farros menandatangani persetujuan rilis `WBS 7.1`:

- [x] `WBS 6.1` (Security & concurrency suite 41 tabel) lulus (PR #50).
- [x] `WBS 6.2` (Playwright E2E P0 staging 39/39 pasca privasi v2) lulus (PR #62, PR #69).
- [x] `WBS 6.4` (Backup terenkripsi AES-256, restore terisolasi 41/41 tabel dalam 26 dtk, rollback digest 8-9 dtk, dan `uptime-monitor.yml`) lulus (PR #65).
- [x] `WBS 6.5` (Load test P0 & keputusan region Singapura) lulus (PR #55, #57).
- [x] `WBS 7.1` Tahap A & B pada `pulih-production` Singapura (`eblintpbhbzmifkswgxd`) tuntas: 15 migrasi, 41 tabel `pulih_private`, 5 role dasar, `pulih_runtime` least-privilege, bucket privat `pulih-private-uploads`, `0` ERROR/WARN Security Advisor, Auth `https://mulaipulih.my.id`, template email anti-prefetch `token_hash`, Custom SMTP Brevo, dan provider Google OAuth aktif (PR #68, Issue #58 & #35).
- [x] `WBS 4.11` & `WBS 6.3` (Design QA 51/51 & UAT lintas 6 peran): Tahap 1 & 2 lulus dengan 0 bug kritis (`P0`) di `docs/release/wbs-6-3-uat-triage-and-release-checklist.md` (PR #72 merged `fbc2381`); `Tester-04`/`Tester-05` disetujui Farros berjalan paralel pasca `WBS 7.2` live.
- [x] Issue #74 (`Site URL` `pulih-development` tidak lagi mengarah ke `localhost`) dan Issue #73 (`/lupa-password` terkonfirmasi masuk inbox dan lulus uji end-to-end pada email terdaftar di staging) selesai, terverifikasi silang 3 anggota tim, dan resmi ditutup pada 8 Desember 2026.
- [x] Uji live Google OAuth staging (`Issue #35`, `D-034`) lulus pada 7 Desember 2026 (Farros login live lewat `https://dev.mulaipulih.my.id/login`, Issue #35 `#issuecomment-7484649804`); tersisa uji live **produksi** saat cutover WBS `7.2` sebelum 13 Desember 2026.
- [x] Persetujuan rilis tertulis dari Farros (`WBS 7.1`) ditandatangani pada 8 Desember 2026 di Issue #58 (`#issuecomment-7513457890`, Issue #58 ditutup) dan `/opt/pulih/api.env` produksi diterima lewat jalur privat.

---

## 2. Langkah Eksekusi Cutover Produksi (`WBS 7.2`)

### 2.1 Verifikasi DNS Cloudflare & Email Brevo (Pra-Cutover)

Status hasil pengecekan DNS `mulaipulih.my.id` per 7 Desember 2026:
- [x] Record `A` untuk `@` (`mulaipulih.my.id`) dan `api` (`api.mulaipulih.my.id`) mengarah ke IPv4 VPS DEPA (mode DNS-only tahap 1 untuk TLS ACME Caddy).
- [x] Record `TXT` verifikasi domain `brevo-code:...` terpasang.
- [x] Record `CNAME` DKIM Brevo (`brevo1._domainkey` dan `brevo2._domainkey`) terpasang.
- [x] Record `TXT` DMARC (`_dmarc.mulaipulih.my.id`: `v=DMARC1; p=none; rua=mailto:rua@dmarc.brevo.com`) terpasang.
- [x] Record `TXT` SPF pada `@` (`mulaipulih.my.id`) terpasang dan terverifikasi DNS pada 7 Desember 2026: `v=spf1 include:spf.brevo.com ~all`. Seluruh 4 komponen autentikasi email Brevo (`brevo-code`, `SPF`, `DKIM` `brevo1`/`brevo2`, `DMARC`) sudah lengkap.

### 2.2 Verifikasi GitHub Actions Environment `production`

Terverifikasi dan diisi oleh Farros (owner repo `Elnathz/pulih`) pada 7 Desember 2026 di **GitHub Actions Environment `production`** (Settings -> Environments -> `production`, sebelumnya masih kosong `0` variabel saat dicek lewat `gh variable list --env production` dan kini terisi penuh menunjuk proyek Singapura `eblintpbhbzmifkswgxd`):
- [x] `NEXT_PUBLIC_API_URL` = `https://api.mulaipulih.my.id/api/v1`
- [x] `NEXT_PUBLIC_SOCKET_URL` = `https://api.mulaipulih.my.id`
- [x] `NEXT_PUBLIC_SUPABASE_URL` = `https://eblintpbhbzmifkswgxd.supabase.co`
- [x] `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` = publishable key (`sb_publishable_...`) proyek `pulih-production` Singapura (bukan `pulih-development` dan bukan secret key).

### 2.3 Rilis `develop` -> `main` & Catat Digest Immutable

1. Buka PR `develop` -> `main` setelah Farros menyetujui `WBS 7.1`, pastikan seluruh CI hijau, lalu merge memakai `Create a merge commit`.
2. Tunggu `release-api.yml` dan `release-web.yml` di branch `main` selesai menerbitkan image `linux/amd64` ke GHCR (`ghcr.io/elnathz/pulih-api` dan `ghcr.io/elnathz/pulih-web`).
3. Salin digest immutable `@sha256:...` dari Job Summary kedua workflow ke tabel log rilis di Bagian 6 dokumen ini.

### 2.4 Konfigurasi `/opt/pulih/api.env` & `/opt/pulih/.env` di VPS DEPA

1. Masuk SSH sebagai `deploy`, buat cadangan bertanggal dari konfigurasi lama jika ada (agar cadangan deploy sebelumnya tidak pernah tertimpa):
   ```bash
   if [ -f /opt/pulih/.env ]; then
     cp -p /opt/pulih/.env "/opt/pulih/.env.prev.$(date +%Y%m%dT%H%M)"
     chmod 600 /opt/pulih/.env.prev.*
   fi
   ```
2. Pastikan `/opt/pulih/api.env` (milik `deploy:deploy`, `chmod 600`) memakai kredensial **khusus produksi Singapura** yang diterima dari Farros lewat kanal privat:
   - `NODE_ENV=production`, `PORT=3001`, `CORS_ORIGINS=https://mulaipulih.my.id`
   - `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_JWKS_URL`, `JWT_ISSUER`, `JWT_AUDIENCE`, dan `SUPABASE_SERVICE_ROLE_KEY` milik proyek `eblintpbhbzmifkswgxd`.
   - `DATABASE_URL` milik role **`pulih_runtime`** pada port **`6543`** Transaction Pooler (`aws-1-ap-southeast-1.pooler.supabase.com:6543`). **Dilarang** memasukkan user `postgres` maupun `DIRECT_URL` ke `/opt/pulih/api.env` (`D-014`).
   - `APP_ENCRYPTION_KEY` (32 byte acak khusus produksi) dan `KEY_VERSION=1`. **Peringatan rotasi kunci**: aplikasi belum memakai multi-key keyring untuk dekripsi historis (temuan review PR #111), sehingga **dilarang** mengubah `APP_ENCRYPTION_KEY` atau `KEY_VERSION` di tempat tanpa skrip re-enkripsi agar catatan check-in, janji temu, dan pesan lama tetap terbaca.
   - `REPORT_HMAC_KEY` (32 byte base64 acak terpisah khusus produksi): sejak `D-035` membuka modul `F08 Lapor Judol`, `reporting-rules.ts` bersifat *fail-closed* bila `REPORT_HMAC_KEY` kosong. Wajib pastikan `grep -q '^REPORT_HMAC_KEY=.' /opt/pulih/api.env` keluar `0` (tanpa mencetak nilainya) sebelum menaikkan rilis gabungan 14 Desember ke produksi.
   - `CONSENT_CURRENT_VERSIONS`:
     `{"terms":{"version":"2026-11-30-v1","documentUrl":"https://mulaipulih.my.id/ketentuan"},"privacy":{"version":"2026-12-07-v2","documentUrl":"https://mulaipulih.my.id/privasi"},"intervention":"2026-12-01-v1"}`
   - Catatan `DEMO_MODE=true`: saat ini hanya konvensi dokumentasi (`SETUP.md`/`TDD.md`) dan belum dibaca kode runtime `@pulih/api` maupun `@pulih/web`. Penegakan Mode Sandbox Karya di runtime dilakukan langsung oleh kolom `demoOnly` pada database (`D-031`), bukan oleh variabel env ini.
3. Perbarui `API_IMAGE` dan `WEB_IMAGE` di `/opt/pulih/.env` (`chmod 600`) dengan digest immutable hasil build `main`, serta `WEB_DOMAIN=mulaipulih.my.id` dan `API_DOMAIN=api.mulaipulih.my.id`.
4. Validasi JSON `CONSENT_CURRENT_VERSIONS` dan jalankan stack produksi:
   ```bash
   cd /opt/pulih
   grep '^CONSENT_CURRENT_VERSIONS=' /opt/pulih/api.env | cut -d= -f2- | python3 -m json.tool >/dev/null
   docker compose -f compose.prod.yml --env-file .env pull
   docker compose -f compose.prod.yml --env-file .env up -d
   docker compose -f compose.prod.yml --env-file .env ps
   ```
5. Jalankan verifikasi eksternal publik **dan penanda rilis baru** (memastikan build `main` baru benar-benar menggantikan build lama `5a463df`, karena `/`, `/jeda`, `/health`, dan `/docs` saja sudah hijau di build lama):
   - `curl -fsSI https://mulaipulih.my.id/` -> `200`
   - `curl -fsSI https://mulaipulih.my.id/jeda` -> `200`
   - `curl -fsSI https://mulaipulih.my.id/privasi` -> `200` (penanda rilis baru; sebelumnya `404` pada `5a463df`)
   - `curl -fsSI https://mulaipulih.my.id/fitur` -> `200` (penanda rilis baru; sebelumnya `404` pada `5a463df`)
   - `curl -fsS https://mulaipulih.my.id/register | grep -q "Username"` -> exit `0` (penanda rilis baru memuat pembaruan PR #80; catatan: tombol `"Lanjutkan dengan Google"` di `/login` dirender di dalam `<Suspense fallback={null}>` sehingga tidak tampil pada HTML mentah `curl` dan diverifikasi langsung di browser saat uji live `D-034`)
   - `curl -fsSI https://mulaipulih.my.id/brand/pulih-mark-inverse.png` -> `200` (penanda aset PNG logo email PR #79 aktif)
   - `curl -fsS https://api.mulaipulih.my.id/api/v1/health` -> `200 {"data":{"status":"ok"}}`
   - `curl -fsS https://api.mulaipulih.my.id/api/v1/education/categories` -> `200`
   - `curl -i https://api.mulaipulih.my.id/docs` -> `404`
   - **Cek endpoint terautentikasi (`GET /api/v1/me`)**: karena `apps/api/src/modules/auth/auth-config.ts` memvalidasi ketat `SUPABASE_JWKS_URL`, `JWT_ISSUER`, `JWT_AUDIENCE`, dan prefix `sb_publishable_` secara *fail-closed*, lakukan 1 panggilan `GET https://api.mulaipulih.my.id/api/v1/me` dengan header `Authorization: Bearer <access_token>` dari sesi akun uji sintetis produksi -> wajib menjawab `200` (jangan cetak atau simpan token di log/riwayat terminal).
   - Jalankan `bash /opt/pulih/scripts/vps-health-check.sh` (nilai *default* sudah mengarah ke produksi `https://mulaipulih.my.id/` dan `https://api.mulaipulih.my.id/api/v1/health`; tetap bisa di-*override* lewat `PULIH_API_HEALTH_URL` dan `PULIH_WEB_HEALTH_URL` untuk staging).
6. Aktifkan pemantauan produksi pada GitHub Actions (`.github/workflows/uptime-monitor.yml`) dengan menyetel repository variable `PROD_MONITOR_ENABLED=true`, lalu jalankan sekali lewat `workflow_dispatch` dan pastikan hijau.
7. **Uji backup & restore pertama terhadap `pulih-production`**: karena drill WBS `6.4` sebelumnya baru berjalan terhadap `pulih-development`, jalankan satu kali `backup-and-restore-drill.sh` terhadap `/opt/pulih/api.env` produksi (mengikuti perintah Bagian 3.2) tepat setelah cutover `WBS 7.2` sukses untuk memverifikasi jalur `:6543` -> `:5432` dan hak `SELECT` `pulih_runtime` pada seluruh tabel `pulih-production` sebelum benar-benar terjadi insiden.
8. **Pengisian konten awal produksi oleh Farros (wajib sebelum smoke `WBS 7.3` & video demo `WBS 7.4`)**:
   - Siapkan 2 akun `ADMIN` produksi yang terpisah.
   - Terbitkan artikel edukasi awal melalui alur editorial *dual-review* resmi (`D-023`, **dilarang** memakai `db:seed:dev-education` di produksi).
   - Terbitkan 1–2 tugas Karya berlabel **Mode Sandbox Terlabel** (`demoOnly=true`, `SANDBOX_FUNDED`) beserta mitra Sandbox terverifikasi agar halaman `/edukasi` dan `/karya` produksi terisi bersih saat evaluasi juri dan perekaman video demo.
9. Laksanakan *smoke test* produksi bersama Iqbal (`WBS 7.3`) dan Farros memakai data sintetis di jendela Incognito (termasuk uji live Google OAuth produksi `D-034`, cek email verifikasi dan `/lupa-password` masuk inbox, dan verifikasi `community_write_enabled = false` tetap fail-closed kecuali moderator tim aktif).
10. Opsional menjelang demo/final: jika ingin menyisakan seluruh headroom RAM 4 GB untuk produksi dengan menghentikan sementara stack staging (`/opt/pulih/staging`: `docker compose -f compose.staging.yml --env-file .env stop`), **wajib menyetel variabel repo `STAGING_MONITOR_ENABLED=false` pada waktu yang sama** agar `.github/workflows/uptime-monitor.yml` hanya memprobe produksi dan jadwal 3 jam tidak gagal merah terus-menerus selama periode final.

### 2.5 Daftar Periksa Rilis Gabungan Final `develop -> main` (Target 14 Desember 2026 Pukul 23.59 WIB, Issue #123)

Rilis gabungan pasca `D-035` (`F08`), `D-036` (`Payday Checklist` + `hide_streak` + `user_skills`), `D-037` (`F07 Recovery Circles`), `D-038` (`F06` Sandbox + `F13` REST-first), `WBS 5.5` (`Notifikasi In-App`, PR #113/#116), dan `D-039` (`WBS 5.4` Socket.IO *realtime* + *transactional outbox*, PR #119) dijalankan satu kali sebelum perekaman video demo `WBS 7.4` (15–16 Desember) **hanya setelah** gerbang QA (`#96`, `#107`, `#121`, `#122`) dan keputusan *go/no-go* per modul disetujui Farros di Issue #123.

#### Perbandingan Baseline & Target Skema `pulih_private` (Dihitung dari `develop` `3f3dcfe`)

| Tahap | Jumlah Migrasi | Jumlah Tabel `pulih_private` | Catatan |
|---|---|---|---|
| Baseline produksi aktif (`8de4409`, 8 Des 2026) | `15` migrasi | `41` tabel | Angka historis rilis awal `WBS 7.2` (tidak diubah). |
| Target sebelum `D-039` (PR #113 dan sebelumnya) | `20` migrasi | `57` tabel | Jika `D-039` ditahan di `develop`. |
| Target penuh termasuk `D-039` (PR #119 `wbs54_messaging_outbox`) | **`21` migrasi** | **`58` tabel** | Target penuh `develop` (`3f3dcfe`); paritas restore **`58/58`**. Wajib hitung ulang dari commit rilis final sebelum eksekusi. |

#### Checklist Operasional Pra-Rilis & Rilis (`Issue #123`)

- [ ] **Keputusan *go/no-go* & mekanisme rilis parsial konkret**: pastikan `#96`, `#107`, `#121` (QA fungsional), dan `#122` (QA visual) tercatat lulus di Issue #123. `#117` (halaman 404/5xx/3xx) hanya ikut rilis bila implementasi dan tesnya sudah lolos sebelum batas keras. Jika ada modul yang belum lolos QA, **dilarang** melakukan *blind merge* `develop -> main` lalu menganggap modul tertahan; gunakan cabang rilis terpisah dari `main` (`release/2026-12-14`) yang hanya membawa commit/migrasi terverifikasi (atau *route guard* / *feature flag* eksplisit yang lolos CI & memperhitungkan urutan dependensi migrasi) sebelum dipromosikan ke `main`.
- [ ] **Migrasi produksi oleh Farros** (lewat `DIRECT_URL` non-pooler, tidak dari VPS, dijalankan **sebelum** deploy image API baru): terapkan migrasi aditif yang sesuai commit rilis final (`15 -> 21` migrasi, `41 -> 58` tabel `pulih_private` bila `D-039` ikut), lalu validasi *least privilege* `pulih_runtime` (termasuk `messaging_outbox`: `SELECT, INSERT, UPDATE` saja tanpa `DELETE`, `REVOKE ALL` dari `PUBLIC`/`anon`/`authenticated`).
- [ ] **Verifikasi variabel env di `/opt/pulih/api.env` (tanpa mencetak isi secret)**:
  - `REPORT_HMAC_KEY` (`D-035` / `F08`): sudah terkonfirmasi baca-saja pada 10 Desember 2026 (`REPORT_HMAC_KEY_PRESENT=yes` di `/opt/pulih/api.env`). Tetap cek ulang `grep -q '^REPORT_HMAC_KEY=.' /opt/pulih/api.env` tepat sebelum deploy.
  - `CORS_ORIGINS` (`D-039` / Socket.IO): nol variabel env baru. `MessagingGateway` membaca `process.env.CORS_ORIGINS` secara dinamis per *handshake* (*default deny*, `credentials: false`, `maxHttpBufferSize: 16 KB`). Pastikan `CORS_ORIGINS=https://mulaipulih.my.id` di `/opt/pulih/api.env` (dan `https://dev.mulaipulih.my.id` di staging) sebelum menaikkan image API baru.
  - Pastikan `APP_ENCRYPTION_KEY` dan `KEY_VERSION=1` tidak diubah di tempat (peringatan rotasi kunci di Bagian 2.4).
- [ ] **Konfigurasi Caddy & Verifikasi `D-039` WSS / Outbox / Rollback**:
  - `infra/caddy/Caddyfile` dan `infra/caddy/staging.caddy.example` sudah otomatis meneruskan upgrade WebSocket (`wss://`) untuk `/socket.io/*` ke `api:3001` / `pulih-api-staging:3001` tanpa perubahan konfigurasi proxy.
  - Uji keamanan & kesehatan `D-039` di staging (dan setelah rilis di produksi): (1) `/api/v1/health` menjawab `200 ok`, (2) *handshake* `wss://` dengan JWT valid melewati Caddy berhasil dan *origin* asing / token ilegal ditolak, (3) `conversation:join` hanya mengizinkan anggota dan menolak akun asing dengan `NOT_FOUND` seragam, (4) bila integrasi klien Socket.IO di frontend sudah lulus `#107`, uji *reconnect*, *dedupe* `message:new`, dan *fallback* REST polling tanpa mencetak isi pesan ke log (catatan: per baseline `3f3dcfe` / PR #120, frontend masih memakai REST-first + polling ringan saja sehingga *fallback* otomatis Socket.IO belum boleh diklaim sebelum lulus `#107`), serta (5) baris `pulih_private.messaging_outbox` ter-drain (`published_at IS NOT NULL`) setelah commit.
  - **Prosedur rollback `D-039` yang kompatibel (target RTO <= 2 menit, bukan hasil drill `D-039`)**:
    - **Opsi A (Rollback pasangan `API_IMAGE` + `WEB_IMAGE` — default aman):** karena baseline produksi aktif `8de4409` mendahului PR #111/#113 (`F13`/`F06`/notifikasi), rollback `API_IMAGE` **saja** ke `8de4409` akan membuat frontend P1 memanggil endpoint yang belum ada. Jika belum tersedia digest API pra-`D-039` yang teruji terhadap skema final, lakukan rollback **berpasangan** (`API_IMAGE` + `WEB_IMAGE` kembali ke digest stabil `8de4409` di Bagian 6) dengan degradasi fitur yang eksplisit: seluruh modul P1 pasca `8de4409` nonaktif kembali ke baseline P0, sementara migrasi aditif `pulih_private` tetap aman di DB.
    - **Opsi B (Rollback `API_IMAGE` saja ke digest pra-`D-039` teruji):** hanya boleh dijalankan bila sudah ditetapkan dan diuji satu digest `API_IMAGE` pasca PR #111/#113 (memuat endpoint REST `F13`/`F06`/notifikasi) yang kompatibel dengan skema final dan frontend P1 yang aktif.
    - **Smoke wajib pasca rollback (tidak hanya `/api/v1/health`):** verifikasi `GET /api/v1/health` (`200`), `GET /api/v1/education/categories` (`200`), `GET /api/v1/me` terautentikasi (`200`), halaman web `/` & `/jeda` (`200`), serta endpoint fitur aktif sesuai pasangan rilis yang dipakai (mis. `/api/v1/karya/jobs` pada Opsi A, atau `/api/v1/conversations/...` REST pada Opsi B).
- [ ] **Deploy digest immutable terbaru** dari workflow `main` (`release-api.yml` & `release-web.yml`), cadangkan `/opt/pulih/.env` ke `.env.prev.<YYYYMMDDTHHMM>` lebih dulu, jalankan `pull` + `up -d --wait`, lalu verifikasi `vps-health-check.sh` dan header keamanan Caddy (`X-Frame-Options: DENY`, `-X-Powered-By`, `-Server`).
- [ ] **Satu kali `backup-and-restore-drill.sh` final terhadap `pulih-production`**: verifikasi paritas penuh aktual (`58/58` tabel bila `D-039` ikut, atau `57/57` bila ditahan), `sha256_match=true`, `RESTORE_DRILL_OK`, dan catat durasi di Bagian 6 dan Issue #123.
- [ ] **Horizon slot Sandbox `F06` hingga 31 Januari 2027** (jika `F06` ikut naik ke `main`): Farros memanggil `POST /api/v1/professional/slots` memakai akun `ADMIN` produksi untuk menambah slot masa depan pada kedua profil profesional Sandbox (`demoOnly: true`, `userId = null`) hingga akhir Januari 2027 agar `openSlotCount > 0` selama seluruh penjurian hingga final luring 27 Januari 2027 (tercatat di `audit_logs`).
- [ ] **Verifikasi pasca-rilis & keberlanjutan VPS DEPA**:
  - Jalankan `uptime-monitor.yml` via `workflow_dispatch` dan pastikan hijau; Iqbal menjalankan smoke produksi dengan akun sintetis pada seluruh fitur yang benar-benar dirilis.
  - Pastikan perpanjangan otomatis VPS DEPA lewat saldo dompet (dikonfirmasi Satria + Farros pada 10 Des 2026) tetap mencukupi hingga melewati final **27 Januari 2027**, lalu catat bukti akhir & konfirmasi 2 maintainer bersama Farros untuk menutup `WBS 7.7`.

---

## 3. Prosedur Rollback & Pemulihan Insiden Produksi

### 3.1 Rollback Cepat Container Web / API (Target <= 2 menit, teruji 8-9 detik di WBS 6.4)

Jika rilis produksi gagal healthcheck, memunculkan 5xx berulang, atau ditemukan bug kritikal:
1. Kembalikan `API_IMAGE` dan/atau `WEB_IMAGE` di `/opt/pulih/.env` ke digest stabil `@sha256:...` dari berkas cadangan bertanggal terakhir `/opt/pulih/.env.prev.<YYYYMMDDTHHMM>` (atau tabel log rilis Bagian 6).
2. Jalankan di `/opt/pulih`:
   ```bash
   cd /opt/pulih
   docker compose -f compose.prod.yml --env-file .env pull
   docker compose -f compose.prod.yml --env-file .env up -d
   docker compose -f compose.prod.yml --env-file .env ps
   ```
3. Verifikasi `https://mulaipulih.my.id/` (`200`), `https://api.mulaipulih.my.id/api/v1/health` (`ok`), dan status container `healthy`.

### 3.2 Backup Terenkripsi & Restore Database Produksi (Teruji 26 detik vs RTO 2 jam di WBS 6.4)

1. Pengambilan cadangan terenkripsi (*read-only*, simpan ke direktori privat bermode `700` di luar repo dan salin ke penyimpanan terenkripsi tim):
   ```bash
   BACKUP_PASSPHRASE_FILE=/opt/pulih/.backup-passphrase \
     bash /opt/pulih/scripts/backup-and-restore-drill.sh \
     --env-file /opt/pulih/api.env \
     --keep-encrypted /opt/pulih/backups
   ```
   Pastikan `/opt/pulih/.backup-passphrase` bermode `600`, minimal 24 karakter, dan dicadangkan di pengelola kata sandi privat Satria serta Farros (jangan pernah commit ke GitHub).
2. **Urutan pemulihan insiden nyata ke proyek Supabase baru** (temuan nyata WBS `6.4`):
   - Karena `pulih_private.profiles.auth_user_id` memiliki foreign key ke `auth.users(id)` (`ON DELETE RESTRICT`), pulihkan tabel `auth.users` lewat mekanisme proyek Supabase terlebih dahulu sebelum menjalankan `pg_restore` schema `pulih_private`.
   - Rollback skema database hanya dilakukan bila disetujui Farros dan terbukti aman; selain itu terapkan perbaikan maju (*roll-forward*).

### 3.3 Kill Switch Darurat Ruang Cerita (`TDD 11 T16`)

Jika terjadi spam atau admin tidak aktif memantau antrean `/admin/moderasi`, matikan penulisan Ruang Cerita dengan menyetel `pulih_private.feature_flags.community_write_enabled = false` lewat tab **Fitur tulis** di `/admin/moderasi` (atau SQL terkendali oleh Farros). Mode baca dan seluruh modul lain tetap berjalan normal.

---

## 4. Dua Maintainer Berwenang & Pemulihan Akses (`SETUP 7`, `WBS 7.7`)

| Aset / Layanan | Pemilik utama | Maintainer cadangan | Prosedur pemulihan jika akses utama terkendala |
|---|---|---|---|
| VPS DEPA (SSH user `deploy`) | Satria (`pulih_depa_ed25519`) | Farros (kunci `ed25519` terpisah sudah terpasang di `~/.ssh/authorized_keys`) | Jika salah satu kunci hilang atau terkunci UFW/SSH, masuk lewat **Console Web Panel DEPA**, perbaiki `/etc/ssh/sshd_config.d/01-pulih-hardening.conf` atau `ufw`, dan cabut kunci lama lewat `bootstrap-vps.sh --replace-authorized-keys`. |
| Panel DEPA & Billing VPS | Satria | Koordinasi darurat dengan Farros | Pastikan pengingat perpanjangan aktif minimal 7 hari sebelum jatuh tempo; simpan bukti aktif sampai >= 27 Jan 2027. |
| Domain `mulaipulih.my.id` & Cloudflare DNS | Satria | Koordinasi darurat dengan Farros | Jika proxy Cloudflare mengganggu WSS/TLS, kembalikan record `@` dan `api` ke DNS-only (awan abu-abu). |
| GitHub Repo `Elnathz/pulih` & GHCR | Farros (Owner) | Satria & Iqbal (Collaborators) | Token deploy VPS hanya memakai scope `read:packages` (PAT classic); rotasi jika bocor. |
| Supabase `pulih-production` (`eblintpbhbzmifkswgxd`) | Organisasi `Pulih - Techomfest 2027` (Farros) | Satria & Iqbal sesuai peran tim | Kredensial `api.env` disimpan di pengelola kata sandi privat Satria dan Farros (tanpa password plaintext di chat/Drive). |

Catatan keamanan kunci lokal: bila sewaktu-waktu *passphrase* kunci SSH lokal perlu diganti, jalankan `ssh-keygen -p -f ~/.ssh/pulih_depa_ed25519` (tidak mengubah public key di server).

---

## 5. Rutinitas Monitoring, Perawatan, dan Cek Biaya Hingga Final (27 Januari 2027)

### 5.1 Cek Otomatis & Harian

- **Otomatis tiap 3 jam** (`.github/workflows/uptime-monitor.yml`): memeriksa `200` pada `/` dan `/jeda`, `200 {"status":"ok"}` pada `/api/v1/health`, baca DB `/api/v1/education/categories` (sekaligus mencegah *auto-pause* 7 hari inaktif pada Supabase Free Tier), dan memastikan `/docs` tetap `404`.
- **Opsional pelengkap gratis**: daftarkan `https://mulaipulih.my.id/` dan `https://api.mulaipulih.my.id/api/v1/health` di UptimeRobot Free (interval 5 menit, notifikasi email).
- **Cek mingguan di VPS DEPA** (terutama H-3 submission 15 Des, H-1 submission 17 Des, dan tiap pekan sampai 27 Jan 2027):
  1. Jalankan `bash /opt/pulih/scripts/vps-health-check.sh` -> pastikan RAM < 80%, disk `/` < 80%, seluruh container `healthy`.
  2. Cek `docker system df`; bila image lama menumpuk (> 3 GB), jalankan pembersihan terkendali tanpa menghapus 1 digest stabil sebelumnya untuk rollback.
  3. Jadwalkan pembaruan paket keamanan Ubuntu 26.04 LTS (`apt update && apt upgrade` + reboot terkendali lewat console DEPA pada jam sepi, di luar jadwal demo/penjurian) untuk menutup 69 pembaruan tertunda yang terdeteksi saat audit WBS `6.4`.

### 5.2 Tabel Audit Biaya & Masa Aktif Layanan (Target Minimal 27 Januari 2027)

| Layanan | Paket | Estimasi Biaya | Masa Aktif / Kedaluwarsa | Status Aman s.d. 27 Jan 2027 |
|---|---|---|---|---|
| VPS DEPA (2 vCPU, 4 GB RAM, 30 GB disk, stateless) | Berbayar bulanan 30 hari (tanpa auto-backup DEPA) | Bulanan DEPA (aktif sejak 27 Nov 2026) | **27 Desember 2026** (perpanjangan otomatis via saldo dompet DEPA) | **Terpantau**: dikonfirmasi Satria & Farros (10 Des 2026) saldo dompet terisi untuk *auto-renew*; tetap cek bukti siklus baru melewati 27 Jan 2027 |
| Domain `mulaipulih.my.id` | Tahunan registrar (RDAP PANDI: `PT JC Indonesia`) | Tahunan (terdaftar 1 Des 2026) | **1 Desember 2027** (`2027-12-01T23:59:59Z`) | **Aman** (jauh melewati final 27 Jan 2027) |
| Cloudflare DNS | Free Tier | Rp 0 | Berkelanjutan | Aman |
| Supabase `pulih-production` (`ap-southeast-1`) | Free Tier (`D-033`) | Rp 0 | Berkelanjutan (anti-pause via `uptime-monitor.yml`) | Aman |
| Brevo Custom SMTP | Free Tier (300 email/hari) | Rp 0 | Berkelanjutan | Aman |
| GitHub Actions & GHCR | Public Repo (gratis tanpa batas menit standar sejak 10 Des 2026) | Rp 0 | Berkelanjutan | Aman |

---

## 6. Log Rilis Produksi & Bukti Smoke (`WBS 7.2` -> `7.7`)

| Tanggal (WIB) | Commit `main` | `API_IMAGE` digest (`sha256:...`) | `WEB_IMAGE` digest (`sha256:...`) | Pelaksana & Verifikator | Hasil Smoke |
|---|---|---|---|---|---|
| 2026-12-08 17:43–18:13 WIB | `2f1a3ae` (PR #83 + PR #84) | `ghcr.io/elnathz/pulih-api@sha256:f859b6fa7f493d915f09f673a8632709fb78580a72d2d4133317f2e863f15caf` | `ghcr.io/elnathz/pulih-web@sha256:049d3e0cceef7adfbc68d3dd6d4d6570da74f24a9bcab53e218396f9eab4addf` | Satria (cutover, backup drill & verifikasi API terautentikasi) + Farros (konten awal & Google OAuth live) | **Lulus `WBS 7.2`**: Web `/`, `/jeda`, `/privasi`, `/ketentuan`, `/fitur`, `/brand/pulih-mark-inverse.png` `200`, `/register` (`Username` 3 kecocokan), `/circles` & `/lapor` `404`; API publik `/health` `200 ok`, `/education/categories` `200` (`92 ms`), `/education/articles` `200` (`7` artikel editorial dual-review `D-023`), `/docs` `404`, `/me` tanpa token `401`; **API terautentikasi** (akun uji sintetis produksi tanpa menyimpan kredensial di repo): `GET /api/v1/me` `200` (`365 ms`, `ACTIVE`, `USER`, `Asia/Jakarta`), `/me/consents` `200`, `/dashboard` `200`, `/karya/jobs` `200` (`2` pekerjaan Sandbox `demoOnly=true` & `SANDBOX_FUNDED`); Google OAuth live produksi lulus (Issue #35 ditutup, `D-034` tuntas); `VPS_HEALTH_OK` (RAM `29%`, disk `32%`, 5 kontainer `running`/`healthy`); `PROD_MONITOR_ENABLED=true` + `uptime-monitor.yml` run `48045035073` `success`; `RESTORE_DRILL_OK` `pulih-production` (`41/41` tabel, `83/83` baris, `sha256_match=true`, `community_write_enabled=f`, total `10 dtk` vs RTO `7200 dtk`). |
| 2026-12-08 22:45 WIB | `8de4409` (PR #85 + PR #87) | `ghcr.io/elnathz/pulih-api@sha256:78ee2a1aeb7e4f0b9cbfa98d3a61b7dea30b2415f64ea82d4f32517f036a6e84` | `ghcr.io/elnathz/pulih-web@sha256:0c3402042d6c8000240db91bd7e83956947556edd5e3ecfa061e66cdd1731605` | Satria (deploy digest + aktivasi Caddy hardening) + Iqbal (smoke E2E `WBS 7.3` & walkthrough `WBS 7.6`) | **Lulus `WBS 7.3` & `WBS 7.6`**: Header keamanan Caddy aktif (`X-Frame-Options: DENY`, `Permissions-Policy`, `-X-Powered-By`, `-Server` via `infra/caddy/Caddyfile` PR #87); `VPS_HEALTH_OK` (RAM `28%`, disk `34%`, 5 kontainer `healthy`); `39/39` E2E produksi lulus (`docs/release/wbs-7-3-production-smoke.md`) dan uji tamu Incognito `WBS 7.6` lulus (`docs/release/wbs-7-6-readme-walkthrough.md`). |
| *(Menunggu 14 Des 2026)* | *Rilis gabungan `main`* | *(diisi saat deploy)* | *(diisi saat deploy)* | Satria + Farros + Iqbal | *Belum dieksekusi: menunggu gerbang QA (`#121`/`#122`/`#96`/`#107`) & persetujuan Farros di Issue #123, migrasi `21` / `58` tabel (`D-039`), dan backup drill final `58/58` tabel.* |

Catatan temuan operasional yang langsung dibereskan saat cutover 8 Desember 2026:
1. Spasi di ujung baris `DATABASE_URL` (`sslmode=require `) sempat memicu `500 INTERNAL_ERROR` pada pembacaan DB pertama (`/education/categories`); dibersihkan dengan `sed -i "s/[[:space:]]*$//"` + recreate `pulih-api-1` dan langsung kembali `200` dalam `92 ms`.
2. Drill backup pertama ke `pulih-production` menemukan `psql: error: invalid URI query parameter: "uselibpqcompat"` (parameter driver Node `pg` pada `DATABASE_URL` produksi); diperbaiki di `infra/scripts/backup-and-restore-drill.sh` (+ tes unit `8/8 PASS` di `infra/scripts/test-backup-and-restore-drill.sh`) lalu diuji ulang hingga `RESTORE_DRILL_OK` dalam `10` detik.
3. Status penutupan `WBS 7.2`/`7.3`/`7.6`/`7.7` per 10 Desember 2026: `WBS 7.2`, `WBS 7.3`, dan `WBS 7.6` sudah selesai dan terverifikasi; sisa penutupan penuh `WBS 7.7` tinggal rilis gabungan final `main` + backup drill final pasca 14 Desember, perpanjangan VPS DEPA sebelum 20 Desember 2026, dan konfirmasi akhir 2 maintainer bersama Farros.
