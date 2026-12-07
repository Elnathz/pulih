# Laporan Latihan Backup/Restore Terenkripsi, Rollback Digest, Monitoring Uptime, dan Audit Biaya (WBS 6.4)

Tanggal pelaksanaan: 7 Desember 2026
Penanggung jawab: Satria (DevOps, `dev-satria`)
Handoff / Reviewer: Farros (`dev-eln`, keamanan, migrasi, dan gerbang persetujuan rilis WBS `7.1`)
Acuan: `TDD 10`, `TDD 11 T16` (`NFR-07`, `NFR-08`), `SETUP 6.4` dan `7`, `D-027`, `D-033`, `docs/release/wbs-7-1-production-readiness.md`, `WBS 6.4` / `Checklist 6.4.1`

Dokumen ini mencatat hasil uji nyata (bukan simulasi tertulis) untuk memenuhi prasyarat M4 Hardening dan gerbang WBS `7.1` sebelum cutover produksi WBS `7.2`. Tidak ada IP publik, kredensial, password, atau isi `api.env` yang ditulis di dokumen ini.

---

## 1. Latihan Rollback & Roll-Forward Image GHCR Immutable di VPS DEPA

Dilakukan langsung pada stack *staging* (`/opt/pulih/staging`) di VPS DEPA pada 7 Desember 2026 memakai `/opt/pulih/staging/deploy-staging.sh` (hanya menerima digest `@sha256:...` immutable, mengunci proses via `flock`, menyimpan `.env.prev`, dan otomatis rollback bila pull/healthcheck gagal). Stack produksi (`/opt/pulih`: `pulih-api-1`, `pulih-web-1`, `pulih-caddy-1`) tetap berjalan `Up 3 days` tanpa gangguan selama latihan.

| Tahap | Layanan | Digest Asal | Digest Tujuan | Durasi | Status Container | Verifikasi Eksternal HTTPS |
|---|---|---|---|---|---|---|
| 1. Rollback Web | `pulih-web-staging` | `sha256:192d71a1...` (PR #61) | `sha256:bda60b91...` (PR #60) | `9 dtk` | `healthy` | `GET https://dev.mulaipulih.my.id/bantuan` -> `200` |
| 2. Roll-Forward Web | `pulih-web-staging` | `sha256:bda60b91...` (PR #60) | `sha256:192d71a1...` (PR #61) | `8 dtk` | `healthy` | `GET https://dev.mulaipulih.my.id/bantuan` -> `200` |
| 3. Rollback API | `pulih-api-staging` | `sha256:a484976d...` (PR #55) | `sha256:f3d19751...` (PR #50) | `8 dtk` | `healthy` | `GET https://api-dev.mulaipulih.my.id/api/v1/health` -> `200 {"data":{"status":"ok"}}` |
| 4. Roll-Forward API | `pulih-api-staging` | `sha256:f3d19751...` (PR #50) | `sha256:a484976d...` (PR #55) | `9 dtk` | `healthy` | `GET https://api-dev.mulaipulih.my.id/api/v1/health` -> `200 {"data":{"status":"ok"}}` |

Verifikasi otomatis skrip deploy/auto-rollback (`infra/scripts/test-deploy-staging.sh`): **23/23 lulus** (mencakup penolakan tag mutable, penolakan injeksi argumen, rollback otomatis saat container `unhealthy`, dan rollback otomatis saat `docker compose pull` gagal).

---

## 2. Latihan Backup Terenkripsi & Restore ke Database Uji Terisolasi

Dilakukan pada 7 Desember 2026 (`2026-12-07T06:51:39Z`) di VPS DEPA memakai `infra/scripts/backup-and-restore-drill.sh --env-file /opt/pulih/staging/api.env`:

- **Sumber**: `pulih-development` schema `pulih_private`, koneksi *read-only* via Supavisor Session Pooler (`:5432`) dengan role `pulih_runtime` (memiliki `GRANT SELECT` pada seluruh 41 tabel `pulih_private`).
- **Enkripsi**: `OpenSSL 3.5.5`, `AES-256-CBC` + `PBKDF2` (`600.000` iterasi, `-salt`), kunci 32-byte lewat variabel lingkungan (tidak pernah muncul di argumen proses atau log), berkas sementara bermode `600` (`umask 077`).
- **Target restore**: container `postgres:17-alpine` terisolasi penuh (`--tmpfs /var/lib/postgresql/data`, tanpa port publik), langsung dihapus otomatis saat skrip selesai (`trap cleanup EXIT`).

### 2.1 Hasil Aktual Latihan Restore

| Metrik | Hasil Aktual | Target / Kriteria (`TDD 10`, `T16`) | Status |
|---|---|---|---|
| Waktu `pg_dump` (`--format=custom`) | `19 detik` | Non-destruktif, *read-only* | Lulus |
| Ukuran dump mentah / terenkripsi | `144.146 B` / `144.176 B` | Terkompresi & terenkripsi | Lulus |
| Waktu enkripsi / dekripsi AES-256 | `0 detik` / `0 detik` | Kunci tidak di repo/log | Lulus |
| Paritas SHA-256 pasca-dekripsi | `401440bf...5bb3f58` (`match=true`) | 100% identik | Lulus |
| Waktu `pg_restore` 3-fase ke DB terisolasi | `1 detik` | Total drill `26 detik` vs target pilot RTO `7.200 detik` (2 jam) | Lulus |
| Paritas jumlah tabel `pulih_private` | `41 / 41 tabel` | 100% cocok dengan sumber | Lulus |
| Paritas total baris seluruh tabel | `149 / 149 baris` | 100% cocok dengan sumber | Lulus |
| Paritas tabel inti (`roles`, `profiles`, `articles`, `daily_checkins`, `intervention_templates`, `feature_flags`, `jobs`, `transactions`, `debts`, `financial_goals`) | `5, 6, 5, 1, 5, 1, 1, 0, 0, 0` (cocok 100%) | 100% cocok | Lulus |
| Verifikasi kill switch `feature_flags` pasca-restore | `community_write_enabled=t` terbaca utuh | Tabel kontrol modul tidak aman (`T16`) ikut pulih | Lulus |

### 2.2 Temuan Nyata yang Diperbaiki Saat Latihan

Pada percobaan pertama (`06:48:57Z`), `pg_restore` gagal pada tahap `post-data` dengan error:
`ERROR: schema "auth" does not exist` pada constraint `profiles_auth_user_id_fkey FOREIGN KEY (auth_user_id) REFERENCES auth.users(id) ON DELETE RESTRICT`.

Tindak lanjut yang langsung diterapkan dan terverifikasi pada percobaan kedua (`06:51:39Z`):
1. Untuk **uji restore terisolasi offline** (validasi berkas `.dump.enc` tanpa bergantung proyek Supabase lain), `infra/scripts/backup-and-restore-drill.sh` menjalankan restore 3 fase (`pre-data` -> `data` -> provisioning stub minimal `auth.users(id)` dari `DISTINCT auth_user_id` milik `pulih_private.profiles` yang baru dipulihkan -> `post-data`) sehingga seluruh indeks, primary key, dan foreign key tetap tervalidasi penuh (`stub_auth_users=6`).
2. Untuk **pemulihan insiden nyata ke proyek Supabase baru**, urutan wajib di runbook adalah: pulihkan data `auth.users` via mekanisme Supabase terlebih dahulu, lalu jalankan `pg_restore` schema `pulih_private`.

Tes unit skrip (`infra/scripts/test-backup-and-restore-drill.sh`): **7/7 lulus**.

---

## 3. Kondisi Resource VPS DEPA & Monitoring Uptime Eksternal

### 3.1 Audit Kesehatan VPS DEPA (`infra/scripts/vps-health-check.sh`)

Diverifikasi pada `2026-12-07T06:52:06Z`:

| Parameter | Nilai Aktual | Ambang (`TDD 10`) | Status |
|---|---|---|---|
| RAM terpakai | `29%` (`1,1 GiB / 3,8 GiB`, tersedia `2,7 GiB`) | `< 80%` | Lulus (`VPS_HEALTH_OK`) |
| Disk `/` terpakai | `25%` (`6,9 GiB / 28 GiB`, tersedia `22 GiB`) | `< 80%` | Lulus (`VPS_HEALTH_OK`) |
| Status 5 container Pulih | `pulih-api-staging`, `pulih-web-staging`, `pulih-api-1`, `pulih-web-1` `healthy`; `pulih-caddy-1` `running` | Semua aktif & sehat | Lulus |
| Memori per container (`docker stats`) | `web-staging` 135,8 MiB / 512 MiB; `api-staging` 140,3 MiB / 768 MiB; `api-1` 75,4 MiB / 1 GiB; `web-1` 81,1 MiB / 768 MiB; `caddy-1` 23,8 MiB / 256 MiB | Dalam batas `mem_limit` | Lulus |
| HTTPS eksternal staging | `https://dev.mulaipulih.my.id/` `200`, `https://api-dev.mulaipulih.my.id/api/v1/health` `200` | `200` | Lulus |
| Akses SSH maintainer | `3` kunci di `~/.ssh/authorized_keys` (Satria, Farros, CI staging forced-command) | >= 2 maintainer | Lulus |

Catatan perawatan berkala pra-produksi (dicatat ke WBS `7.2` dan `7.7`):
- `docker system df` menunjukkan `2,913 GB` image lama yang bisa diklaim ulang (33 image total, 5 aktif). Bersihkan berkala dengan `docker image prune` sambil tetap menyisakan minimal 1 digest stabil sebelumnya untuk rollback.
- OS Ubuntu 26.04 LTS melaporkan `69` pembaruan paket (`System restart required`). Jadwalkan pembaruan keamanan dan restart terkendali lewat console DEPA sebelum go-live produksi WBS `7.2`.

### 3.2 Konfigurasi Monitoring Uptime Eksternal Gratis

Sesuai `SETUP 7` (monitor eksternal tanpa container berat di VPS):
1. **GitHub Actions Scheduled Monitor (`.github/workflows/uptime-monitor.yml`)**: berjalan tiap 3 jam di runner GitHub (`permissions: {}`, tanpa secret), memeriksa `200` pada web `/` dan `/jeda`, `200 {"status":"ok"}` pada `/api/v1/health`, konektivitas DB *read-only* lewat `GET /api/v1/education/categories` (sekaligus mencegah *auto-pause* 7 hari inaktif pada Supabase gratis), serta memastikan `/docs` tetap `404`. Pemantauan produksi aktif otomatis saat variabel repo `PROD_MONITOR_ENABLED=true` disetel pada WBS `7.2`.
2. **Rekomendasi pelengkap (opsional, gratis)**: mendaftarkan endpoint publik yang sama pada layanan monitor interval 5 menit (seperti UptimeRobot Free) untuk notifikasi email lebih cepat menjelang dan sesudah 18 Desember 2026 hingga final 27 Januari 2027.

---

## 4. Audit Biaya, Kuota, dan Keberlanjutan Layanan Sampai Final (27 Januari 2027)

| Layanan | Paket / Konfigurasi | Target Keberlanjutan | Catatan Risiko & Mitigasi | Status Verifikasi |
|---|---|---|---|---|
| VPS DEPA (API, Web, Caddy) | 2 vCPU, RAM 4 GB, disk 30 GB, tanpa auto-backup DEPA (VPS *stateless*, `infra/vps-and-dns-plan.md`) | Aktif minimal sampai 27 Jan 2027 | Cadangan berkas `api.env`/`.env` disimpan di pengelola kata sandi privat Satria & Farros; saldo/perpanjangan dicek Satria berkala | Perlu catatan tanggal masa aktif final di WBS `7.7` |
| Domain `mulaipulih.my.id` + Cloudflare DNS | DNS gratis Cloudflare (`Full (strict)` saat proxy aktif) | Aktif minimal sampai 27 Jan 2027 | Registrar dimiliki Satria; cek masa berlaku sebelum 18 Des | Perlu catatan tanggal kedaluwarsa final di WBS `7.7` |
| Supabase (`pulih-production` Singapura `ap-southeast-1` & `pulih-development`) | Free tier (`D-033`, proyek produksi baru `eblintpbhbzmifkswgxd`) | Aktif tanpa *pause* sampai 27 Jan 2027 | Risiko *auto-pause* setelah 7 hari inaktif dimitigasi oleh `.github/workflows/uptime-monitor.yml` (probe read-only tiap 3 jam) | Terverifikasi & termitigasi |
| GHCR + GitHub Actions | Free tier (2.000 menit/bulan pada repo privat) | Cukup sampai 27 Jan 2027 | Jadwal monitor tiap 3 jam (~8 run/hari, < 15 detik/run) menjaga konsumsi di bawah ~12% kuota bulanan | Termitigasi |
| Brevo Custom SMTP | Free tier (300 email/hari) | Cukup untuk demo & juri | Data uji 100% sintetis; batas harian jauh di atas kebutuhan penilaian lomba | Memadai |

---

## 5. Checklist Keterlacakan WBS 6.4 (`6.4.1`) dan `TDD 11 T16`

- [x] Dump terenkripsi AES-256 schema `pulih_private` dan uji restore terisolasi lulus (`41/41` tabel, `149/149` baris, total `26 detik` vs target pilot RTO 2 jam).
- [x] Rollback dan roll-forward digest GHCR immutable sebelumnya untuk Web (`8-9 detik`) dan API (`8-9 detik`) teruji nyata di VPS DEPA staging.
- [x] Uji otomatis auto-rollback `deploy-staging.sh` (`23/23` lulus) dan unit test `backup-and-restore-drill.sh` (`7/7` lulus).
- [x] Monitoring uptime & konektivitas DB eksternal dikonfigurasi (`.github/workflows/uptime-monitor.yml`) serta health/resource check VPS (`infra/scripts/vps-health-check.sh`: RAM `29%`, disk `25%`, semua container sehat).
- [x] Status kill switch `feature_flags` terverifikasi ikut pulih pada DB hasil restore (`T16`).
- [ ] Review keamanan dan kelayakan operasional oleh Farros (prasyarat WBS `7.1` -> `7.2`).
