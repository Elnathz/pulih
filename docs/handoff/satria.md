# Handoff: Satria

Pemilik: Satria (UI/UX Designer dan DevOps). Branch kerja: `dev-satria`.
Hanya Satria dan agennya yang menulis berkas ini. Aturan ada di AGENTS.md bagian 12.

Terakhir diperbarui: 1 Des 2026

## Status terakhir

- Lingkungan lokal: branch `dev-satria` sudah disinkronkan dengan `origin/develop`, `pnpm install --frozen-lockfile` sudah berjalan, `.env` lokal (`apps/api/.env` dan `apps/web/.env.local`) sudah disiapkan, pasangan SSH key `ed25519` lokal untuk VPS DEPA sudah dibuat (private key hanya di laptop lokal), Docker Desktop lokal dan GitHub CLI (`gh`) sudah terpasang.
- Figma (`PULIH-TECHOMFEST`, URL utama: https://www.figma.com/design/W1G618brdZXX1Z6Gi2tMkI/PULIH-TECHOMFEST):
  - WBS 1.2: 2 arah visual pembanding selesai di halaman `Scrapping Design` (Arah A Tenang & Taktil: https://www.figma.com/design/W1G618brdZXX1Z6Gi2tMkI/PULIH-TECHOMFEST?node-id=100-51, Arah B Terukur & Bersih: https://www.figma.com/design/W1G618brdZXX1Z6Gi2tMkI/PULIH-TECHOMFEST?node-id=101-51). Arah A + Logo Konsep 2 (Jeda & Napas) dipilih sementara untuk direview tim.
  - WBS 1.3: Sitemap IA 6 route group, 3 user flow inti, dan wireframe fondasi Login + Consent 18+ (360px) serta App Shell (Desktop + MobileBottomBar 360px) selesai di `Scrapping Design` (https://www.figma.com/design/W1G618brdZXX1Z6Gi2tMkI/PULIH-TECHOMFEST?node-id=113-89).
  - WBS 1.4: 41 variabel `Pulih Tokens` (dengan scope spesifik dan WEB code syntax `var(--...)`), 12 Text Styles (`Fraunces` + `Plus Jakarta Sans`), 2 Effect Styles (`Elevation/Card`, `Elevation/Soft`), papan panduan `Aturam dam Arah Design` (https://www.figma.com/design/W1G618brdZXX1Z6Gi2tMkI/PULIH-TECHOMFEST?node-id=106-2, termasuk 3 konsep logo), dan 11 kelompok Component Set di `Scrapping Design` (https://www.figma.com/design/W1G618brdZXX1Z6Gi2tMkI/PULIH-TECHOMFEST?node-id=109-51) sudah selesai. Ekspor file logo ke `apps/web/public/brand/` serta `docs/design/tokens.md` dan `docs/design/ASSETS.md` menunggu persetujuan tim atas Arah A dan Logo Konsep 2.
  - WBS 2.11.1 dan 2.11.2 (Paket 1 Hi-Fi): 10 layar di halaman `04 Public dan Auth` (https://www.figma.com/design/W1G618brdZXX1Z6Gi2tMkI/PULIH-TECHOMFEST?node-id=88-11) selesai: Landing Desktop (`118-161`) dan Mobile (`118-364`), 5 layar Auth (`119-261` sampai `119-443`, mulai dari https://www.figma.com/design/W1G618brdZXX1Z6Gi2tMkI/PULIH-TECHOMFEST?node-id=119-261), Kenali Judol + Kalkulator (`120-356`), Detail Artikel (`120-435`), Direktori Bantuan Healing119 + FAQ (`120-490`).
- WBS 1.10 (DevOps, status Review): VPS DEPA Ubuntu 26.04 LTS (`resolute`, RAM 3.8 GiB, disk ~28 GB) sudah aktif dan selesai di-hardening dua tahap. Dua maintainer SSH key (`deploy`: Satria dan Farros, `active_keys=2`) teruji sebelum dan sesudah fase 2, `01-pulih-hardening.conf` aktif (`permitrootlogin no`, `passwordauthentication no`, `kbdinteractiveauthentication no`, `pubkeyauthentication yes`), login password `root` ditolak (`Permission denied (publickey)`), UFW aktif hanya `22/tcp` (limit), `80/tcp`, dan `443/tcp`, serta Docker `29.10.1` + Compose `v5.8.1` (`docker ps`) berjalan tanpa `sudo`. Bug kecil `backup_conf: unbound variable` di akhir `harden_ssh` yang muncul saat uji live sudah diperbaiki di `infra/scripts/bootstrap-vps.sh`. Yang tersisa untuk menutup WBS 1.10 penuh: uji TCP ke pooler Supabase dari VPS, penetapan domain final, dan persetujuan review Farros di PR #10.
- WBS 1.11 (DevOps, status Review): `.dockerignore`, `apps/api/Dockerfile`, `infra/caddy/Caddyfile`, `compose.prod.yml`, dan `infra/compose.env.example` lulus validasi dan smoke test Linux di GitHub Actions (`Release API Image`) serta validasi Compose/Caddy lokal. HTTPS dan WSS nyata pada `api.<domain>` menunggu domain final dan merge PR #10 (GHCR image).
- WBS 1.12 (DevOps, status Berjalan): `.github/workflows/ci.yml` sudah direview (D-012), `.github/workflows/release-api.yml` (termasuk tes otomatis `infra/scripts/test-bootstrap-vps.sh` 6 kasus uji) dan `infra/deploy-and-ci-guide.md` (termasuk catatan Redirect URLs Supabase Auth dev untuk Vercel Preview) siap di PR #10. Langkah berikutnya: menghubungkan proyek Vercel (`apps/web`) bersama Farros dan Iqbal serta verifikasi `publish-ghcr` setelah merge ke `develop`.

## Langkah berikutnya

1. Commit dan push perbaikan kecil `bootstrap-vps.sh` serta pembaruan bukti WBS 1.10, lalu perbarui judul/deskripsi dan kirim komentar balasan di PR #10 untuk review akhir Farros.
2. Koordinasikan setup proyek Vercel (`apps/web`, hanya env `NEXT_PUBLIC_*`, Build Command membangun `@pulih/contracts` lebih dulu, daftarkan URL Preview di Redirect URLs Supabase Auth dev) bersama Farros dan Iqbal untuk menutup WBS 1.12.
3. Jalankan uji konektivitas TCP pooler Supabase dari VPS DEPA dan sepakati nama domain final bersama Farros dan Iqbal.
4. Setelah PR #10 di-merge ke `develop`, verifikasi job `publish-ghcr` menghasilkan digest immutable di `ghcr.io/elnathz/pulih-api`, lalu uji `compose.prod.yml` di VPS DEPA bersama domain `api.<domain>` untuk menutup WBS 1.10 dan 1.11.
5. Setelah Arah A dan Logo Konsep 2 disetujui Farros dan Iqbal, ekspor aset logo ke `apps/web/public/brand/`, tulis `docs/design/tokens.md` dan `docs/design/ASSETS.md`, lalu lanjut Paket 2 Figma (WBS 2.11.3 dan 2.11.4: Skrining dan Jeda).
6. Perbarui status deliverable di tab Checklist WBS setelah review dan bukti nyata lengkap.

## Blocker

- Nama domain resmi belum ditetapkan sehingga DNS Cloudflare dan uji HTTPS/WSS nyata pada `api.<domain>` (WBS 1.10 dan 1.11) masih menunggu.
- Koneksi proyek Vercel untuk preview web (WBS 1.12) membutuhkan konfirmasi kelayakan paket Hobby dan akses repo bersama Farros (`Elnathz/pulih`) serta env frontend dari Iqbal.
- Ekspor final token (`docs/design/tokens.md`) dan aset logo untuk menutup WBS 1.4 menunggu persetujuan singkat Farros dan Iqbal atas Arah A dan Logo Konsep 2.

## Butuh dari anggota lain

- Farros:
  1. Review keamanan PR WBS 1.10, 1.11, dan 1.12 (`infra/vps-and-dns-plan.md`, `infra/scripts/bootstrap-vps.sh`, `apps/api/Dockerfile`, `compose.prod.yml`, `infra/caddy/Caddyfile`, `.github/workflows/release-api.yml`).
  2. Kirim public key SSH `ed25519` (`.pub` saja) untuk dipasang sebagai maintainer kedua di VPS DEPA.
  3. Koordinasi linking repo `Elnathz/pulih` ke Vercel (cek kelayakan paket Hobby) serta proyek Supabase kompetisi terpisah untuk `api.env` VPS.
  4. Review Arah A, Logo Konsep 2, Sitemap/User Flow (`113-89`), dan Paket 1 Auth/Publik di Figma dari sisi aturan produk dan privasi.
  5. Sepakati nama domain final serta pastikan jam layanan rujukan `Healing119` sebelum rilis.
- Iqbal:
  1. Konfirmasi konfigurasi Build Command dan variabel `NEXT_PUBLIC_*` preview Vercel di `infra/deploy-and-ci-guide.md`.
  2. Review kelayakan komponen WBS 1.4 (`109-51`), pemetaan token `globals.css` (`106-2`), dan 5 layar Auth (`119-261` sampai `119-443`) sebagai bahan handoff WBS 1.9.
