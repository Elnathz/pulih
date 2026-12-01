# Rencana Provisioning VPS DEPA, Firewall, DNS Cloudflare, dan Akses Tim (WBS 1.10)

Dokumen ini menjadi baseline implementasi dan serah terima untuk WBS 1.10 (PIC Satria, reviewer keamanan Farros). Nilai `<VPS_IPV4>` dan `<domain>` adalah placeholder sampai VPS DEPA dan domain resmi dibeli serta disetujui tim. Jangan pernah menuliskan password, private key, atau secret di berkas ini.

Acuan: `docs/SETUP.md` bagian 6 dan 7, `docs/TDD.md` bagian 10 dan 14, `AGENTS.md` bagian 1.2 dan 10, serta `docs/decisions.md` (D-012, D-013, D-014).

## 1. Spesifikasi target VPS DEPA

Spesifikasi di bawah memperbarui asumsi awal `docs/SETUP.md` bagian 6.1 (2 vCPU, RAM 2 GB, disk 40 GB, Ubuntu 24.04 LTS) sesuai pilihan konfigurasi custom DEPA yang disiapkan Satria. Perubahan final tetap menunggu persetujuan review Farros di PR WBS 1.10.

| Parameter | Pilihan konfigurasi DEPA | Catatan operasional |
|---|---|---|
| Penyedia | DEPA | Pastikan paket mencakup 1 IPv4 publik (bukan IPv6 saja) dan biaya bulanan aman minimal sampai final 27 Januari 2027 |
| Sistem operasi | Ubuntu 26.04 LTS (fallback: Ubuntu 24.04 LTS) | Wajib rilis LTS (jangan pilih 26.10 non-LTS) dan bukan pfSense. Repo resmi Docker mendukung codename `resolute` |
| Resource | 2 vCPU, RAM 4 GB, disk 30 GB | RAM 4 GB memberi headroom lega untuk uji beban dan Socket.IO. Disk di DEPA tidak bisa diturunkan setelah di-upgrade, jaga ruang dengan `docker image prune` berkala |
| Auto backup DEPA | Tidak diaktifkan (No Auto Backup) | VPS bersifat stateless (kode di GitHub, image di GHCR, data dan file privat di Supabase). Backup wajib tim adalah backup database Supabase terenkripsi untuk latihan restore M4 dan salinan `api.env` di pengelola kata sandi privat Satria serta Farros |
| Workload di VPS | Container `@pulih/web` (Next.js standalone, port internal 3000), `@pulih/api` (NestJS + Socket.IO, port internal 3001), dan `caddy:2` (D-027) | PostgreSQL dan Storage tetap di Supabase; tidak ada Vercel Hobby |
| Build image | GitHub Actions Linux -> GHCR (`release-api.yml` dan `release-web.yml`, WBS 1.12) | Tetap dilarang build Docker image di VPS agar performa runtime dan kapasitas disk 30 GB tetap aman |
| Direktori deploy | `/opt/pulih` milik user `deploy` | File `api.env` dan `.env` compose wajib `chmod 600` |

## 2. Kebijakan SSH dan dua maintainer berwenang

Sesuai `docs/SETUP.md` bagian 7, minimal dua anggota tim memegang akses pemulihan dengan SSH key masing-masing (tanpa berbagi password plaintext).

| Anggota | Peran operasional | Jenis akses | Status public key |
|---|---|---|---|
| Satria | PIC deployment dan operasional VPS | User `deploy` via SSH key `ed25519` | Disiapkan di laptop Satria (`pulih_depa_ed25519.pub`) |
| Farros | Reviewer keamanan, migrasi, dan cadangan darurat | User `deploy` via SSH key `ed25519` terpisah | Minta public key `ed25519` Farros sebelum hardening |
| Iqbal | Frontend dan verifikasi smoke web | Akses staging web HTTPS, tidak perlu SSH VPS | Tidak membutuhkan SSH ke VPS |

Aturan pengerasan SSH:
1. Dari sesi `root` awal VPS, jalankan fase 1 (`bash infra/scripts/bootstrap-vps.sh --phase1 --pubkey-file <file>`) untuk membuat user non-root `deploy` (tanpa password Unix dan tanpa aturan `NOPASSWD` sudoers), memasukkan `deploy` ke grup `docker`, menyiapkan `/opt/pulih`, memasang UFW, dan menggabungkan public key ke `/home/deploy/.ssh/authorized_keys` (folder `.ssh` mode `700`, file `authorized_keys` mode `600`). Jalur normal `--phase1` mempertahankan key aktif yang sudah ada dan mencegah duplikasi; pencabutan key dilakukan secara eksplisit lewat `--replace-authorized-keys --pubkey-file <file-semua-key-aktif>`.
2. Biarkan sesi `root` awal tetap terbuka. Di terminal kedua, uji login `ssh -i ~/.ssh/pulih_depa_ed25519 deploy@<VPS_IPV4>`, lalu verifikasi `whoami` (`deploy`), `docker compose version` tanpa `sudo`, dan `ls -ld /opt/pulih` dimiliki `deploy:deploy`. Jangan mengasumsikan `sudo whoami` lulus karena user `deploy` dibuat tanpa password Unix; administrasi OS tingkat root setelah hardening dilakukan lewat console web DEPA.
3. Kembali ke sesi `root` awal yang masih terbuka, lalu jalankan fase 2 (`bash infra/scripts/bootstrap-vps.sh --phase2-harden-ssh`). Skrip menulis `/etc/ssh/sshd_config.d/01-pulih-hardening.conf` (prefix `01-` agar dibaca lebih dulu dari drop-in bawaan Ubuntu seperti `50-cloud-init.conf`):
   - `PermitRootLogin no`
   - `PasswordAuthentication no`
   - `KbdInteractiveAuthentication no`
   - `PubkeyAuthentication yes`
   - `MaxAuthTries 4`
   - `X11Forwarding no`
4. Sebelum `systemctl reload ssh || systemctl reload sshd`, skrip memvalidasi `sshd -t` dan memeriksa nilai efektif `sshd -T` untuk root, password, keyboard-interactive, serta public key. Jika sintaks, nilai efektif, atau reload gagal, skrip otomatis memulihkan konfigurasi sebelumnya.
5. Sebelum menutup sesi `root` awal, buka sesi SSH baru untuk menguji login key `deploy` (termasuk key maintainer kedua setelah terpasang) dan pastikan login root serta password ditolak.
6. Rollback bila terkunci: buka console web dari dashboard panel DEPA, login via console, hapus `/etc/ssh/sshd_config.d/01-pulih-hardening.conf`, lalu jalankan `systemctl reload ssh || systemctl reload sshd`.

## 3. Matriks port dan firewall (UFW)

Default policy: `ufw default deny incoming` dan `ufw default allow outgoing`.

| Port | Protokol | Status publik | Fungsi | Catatan keamanan |
|---|---|---|---|---|
| 22 | TCP | Terbatas (`ufw limit 22/tcp`) | SSH administrasi | Hanya via SSH key user `deploy` |
| 80 | TCP | Terbuka | HTTP redirect dan ACME TLS Caddy | Wajib terbuka agar Let's Encrypt otomatis berjalan |
| 443 | TCP | Terbuka | HTTPS Web, REST API, dan WSS Socket.IO | Diterima Caddy lalu diteruskan internal ke `web:3000` dan `api:3001` (D-027) |
| 3000 | TCP | Tertutup dari publik | Port internal container Next.js (`@pulih/web`) | Hanya diakses lewat network internal Docker Compose (D-027) |
| 3001 | TCP | Tertutup dari publik | Port internal container NestJS (`@pulih/api`) | Hanya diakses lewat network internal Docker Compose |
| 5432 / 6543 | TCP | Tertutup dari publik | PostgreSQL (eksternal di Supabase) | Tidak ada database lokal di VPS |

Rollback firewall: jika akses SSH terblokir karena aturan UFW, masuk lewat console web DEPA lalu jalankan `sudo ufw allow 22/tcp` atau `sudo ufw disable` sementara untuk perbaikan.

## 4. Rencana Domain dan Cloudflare DNS

Domain belum ditetapkan final oleh tim (placeholder `<domain>`). Target akhir (diperbarui D-027):
- Web frontend (Next.js standalone di VPS DEPA via Caddy): `https://<domain>`
- Backend API dan WebSocket (NestJS di VPS DEPA via Caddy): `https://api.<domain>`

| Subdomain / Name | Type | Target | Proxy Cloudflare (Tahap 1) | Proxy Cloudflare (Tahap 2) | Catatan |
|---|---|---|---|---|---|
| `@` (`<domain>`) | A | `<VPS_IPV4>` | Wajib DNS-only saat verifikasi ACME | Proxied setelah TLS lulus uji | Bypass cache untuk halaman personal/autentikasi (`no-store`) |
| `www` | CNAME | `<domain>` | Wajib DNS-only saat verifikasi | Opsional | Redirect ke `https://<domain>` lewat Caddy atau Cloudflare Rule |
| `api` (`api.<domain>`) | A | `<VPS_IPV4>` | Wajib DNS-only (awan abu-abu) | Proxied hanya setelah TLS + WSS lulus uji | Mode SSL/TLS Cloudflare wajib `Full (strict)` dan bypass cache untuk `/api/*` serta `/socket.io/*` |
| `mail._domainkey` (atau selector Brevo) | TXT | Nilai DKIM dari dashboard Brevo | DNS-only (TXT) | DNS-only (TXT) | Autentikasi email Custom SMTP Brevo (`noreply@<domain>`) saat domain final aktif |
| `_dmarc` | TXT | `v=DMARC1; p=none; rua=mailto:<alamat-laporan>` (atau sesuai kebijakan tim) | DNS-only (TXT) | DNS-only (TXT) | Kebijakan DMARC untuk Custom SMTP Brevo (`noreply@<domain>`) |

Checklist sinkronisasi origin setelah domain aktif:
1. `CORS_ORIGINS` di `api.env` VPS diisi origin frontend yang persis (`https://<domain>`), tanpa wildcard.
2. URL redirect di Supabase Auth (proyek kompetisi) didaftarkan eksplisit per rute yang dipakai (misalnya `https://<domain>/auth/callback`, `https://<domain>/auth/confirm`, `https://<domain>/atur-ulang-password`), tanpa wildcard `/**` (sesuai `docs/SETUP.md` bagian 6.3).
3. Variabel build publik web (`NEXT_PUBLIC_API_URL=https://api.<domain>/api/v1`, `NEXT_PUBLIC_SOCKET_URL=https://api.<domain>`, `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`) disimpan di GitHub Actions Environment Variables terpisah (`staging` untuk `develop`, `production` untuk `main`; jangan menaruhnya di level Repository agar `production` tidak mewarisi `staging`) dan divalidasi fail-fast sebelum `release-web.yml` membangun image (D-027).
4. Uji `curl -f https://<domain>/` dan `curl -f https://api.<domain>/api/v1/health` (harus menjawab `{"data":{"status":"ok"}}`) serta verifikasi koneksi WSS sebelum mengaktifkan proxy Cloudflare.
5. Setelah record TXT DKIM dan DMARC Brevo terverifikasi di Cloudflare, arahkan Custom SMTP proyek Supabase kompetisi ke pengirim `noreply@<domain>` bersama Farros.

Rollback DNS: ubah record `@` dan `api` kembali ke DNS-only (awan abu-abu) jika proxy Cloudflare mengganggu upgrade WebSocket atau handshake TLS.

## 5. Pemisahan environment dan kredensial

| Lingkungan | Proyek Supabase | Lokasi API | Lokasi Web | Catatan kunci |
|---|---|---|---|---|
| Local dev | Pulih development | Laptop masing-masing (`apps/api/.env`) | Laptop masing-masing (`apps/web/.env.local`) | Hanya untuk pengembangan dan tes lokal |
| Staging / Uji integrasi | Pulih development | VPS DEPA staging atau endpoint dev HTTPS | Image `ghcr.io/elnathz/pulih-web:develop` (D-027) | Data 100% sintetis; variabel `NEXT_PUBLIC_*` publik berasal dari environment `staging` GitHub Actions |
| Produksi kompetisi | Pulih production (terpisah) | VPS DEPA (`/opt/pulih/api.env`, mode `600`) | VPS DEPA (`ghcr.io/elnathz/pulih-web@sha256:...`, D-027) | Buat ulang `APP_ENCRYPTION_KEY`, `REPORT_HMAC_KEY`, dan role `pulih_runtime` khusus proyek produksi bersama Farros. `api.env` container hanya memakai `DATABASE_URL` (`pulih_runtime`), tanpa `DIRECT_URL` |

Aturan ketat:
- Jangan pernah menyalin kunci dari laptop ke VPS produksi.
- Jangan pernah menaruh `SUPABASE_SERVICE_ROLE_KEY`, `DATABASE_URL`, `DIRECT_URL`, `APP_ENCRYPTION_KEY`, atau `REPORT_HMAC_KEY` di `NEXT_PUBLIC_*` atau Docker build args image web.
- Pisahkan kredensial migrasi: `DIRECT_URL` tidak boleh dimasukkan ke `/opt/pulih/api.env` milik container runtime; `DIRECT_URL` hanya dipakai pada langkah migrasi terkendali oleh Farros (D-014).
- `api.env` di VPS hanya dimiliki `deploy:deploy` dengan izin `600` (`chmod 600 /opt/pulih/api.env`).

## 6. Checklist bukti penyelesaian WBS 1.10

WBS 1.10 baru dinyatakan Selesai di tab Checklist dan tab WBS setelah semua bukti nyata berikut lengkap dan direview Farros (status diverifikasi 30 Nov 2026 tanpa mencantumkan IP publik maupun kredensial):

- [x] Instance VPS Ubuntu DEPA aktif (`Ubuntu 26.04 LTS / resolute`, RAM 3.8 GiB, disk ~28 GB; `<VPS_IPV4>` hanya di catatan privat tim, bukan repo publik).
- [x] Login SSH sebagai `deploy` memakai SSH key berhasil untuk dua maintainer (Satria dan Farros, `mode=merge, active_keys=2`), teruji sebelum dan sesudah fase 2 hardening.
- [x] Login password dan root SSH nonaktif via `/etc/ssh/sshd_config.d/01-pulih-hardening.conf` (`sshd -T`: `permitrootlogin no`, `pubkeyauthentication yes`, `passwordauthentication no`, `kbdinteractiveauthentication no`; uji `root` via password ditolak `Permission denied (publickey).`).
- [x] Output `ufw status verbose` menunjukkan `deny incoming / allow outgoing` dengan hanya port `22/tcp` (limit), `80/tcp`, dan `443/tcp` (IPv4 dan IPv6) yang diizinkan.
- [x] Output `docker --version` (`29.10.1`), `docker ps`, dan `docker compose version` (`v5.8.1`) berhasil dijalankan oleh user `deploy` tanpa `sudo`.
- [ ] Uji konektivitas TCP dari VPS ke host pooler Supabase (port 6543) berhasil.
- [ ] Rencana domain dan DNS di dokumen ini (plus nama domain final) disetujui Farros dan Iqbal.
