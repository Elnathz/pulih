# Handoff: Satria

Pemilik: Satria (UI/UX Designer dan DevOps). Branch kerja: `dev-satria`.
Hanya Satria dan agennya yang menulis berkas ini. Aturan ada di AGENTS.md bagian 12.

Terakhir diperbarui: 30 Nov 2026

## Status terakhir

- Lingkungan lokal: branch `dev-satria` sudah disinkronkan dengan `origin/develop`, `pnpm install --frozen-lockfile` sudah berjalan, `.env` lokal (`apps/api/.env` dan `apps/web/.env.local`) sudah disiapkan, dan pasangan SSH key `ed25519` lokal untuk VPS DEPA sudah dibuat (private key hanya di laptop lokal).
- Figma (`PULIH-TECHOMFEST`, URL utama: https://www.figma.com/design/W1G618brdZXX1Z6Gi2tMkI/PULIH-TECHOMFEST):
  - WBS 1.2: 2 arah visual pembanding selesai di halaman `Scrapping Design` (Arah A Tenang & Taktil: https://www.figma.com/design/W1G618brdZXX1Z6Gi2tMkI/PULIH-TECHOMFEST?node-id=100-51, Arah B Terukur & Bersih: https://www.figma.com/design/W1G618brdZXX1Z6Gi2tMkI/PULIH-TECHOMFEST?node-id=101-51). Arah A + Logo Konsep 2 (Jeda & Napas) dipilih sementara untuk direview tim.
  - WBS 1.3: Sitemap IA 6 route group, 3 user flow inti, dan wireframe fondasi Login + Consent 18+ (360px) serta App Shell (Desktop + MobileBottomBar 360px) selesai di `Scrapping Design` (https://www.figma.com/design/W1G618brdZXX1Z6Gi2tMkI/PULIH-TECHOMFEST?node-id=113-89).
  - WBS 1.4: 41 variabel `Pulih Tokens` (dengan scope spesifik dan WEB code syntax `var(--...)`), 12 Text Styles (`Fraunces` + `Plus Jakarta Sans`), 2 Effect Styles (`Elevation/Card`, `Elevation/Soft`), papan panduan `Aturam dam Arah Design` (https://www.figma.com/design/W1G618brdZXX1Z6Gi2tMkI/PULIH-TECHOMFEST?node-id=106-2, termasuk 3 konsep logo), dan 11 kelompok Component Set di `Scrapping Design` (https://www.figma.com/design/W1G618brdZXX1Z6Gi2tMkI/PULIH-TECHOMFEST?node-id=109-51) sudah selesai. Ekspor file logo ke `apps/web/public/brand/` serta `docs/design/tokens.md` dan `docs/design/ASSETS.md` menunggu persetujuan tim atas Arah A dan Logo Konsep 2.
  - WBS 2.11.1 dan 2.11.2 (Paket 1 Hi-Fi): 10 layar di halaman `04 Public dan Auth` (https://www.figma.com/design/W1G618brdZXX1Z6Gi2tMkI/PULIH-TECHOMFEST?node-id=88-11) selesai: Landing Desktop (`118-161`) dan Mobile (`118-364`), 5 layar Auth (`119-261` sampai `119-443`, mulai dari https://www.figma.com/design/W1G618brdZXX1Z6Gi2tMkI/PULIH-TECHOMFEST?node-id=119-261), Kenali Judol + Kalkulator (`120-356`), Detail Artikel (`120-435`), Direktori Bantuan Healing119 + FAQ (`120-490`).
- WBS 1.10 (DevOps, status Berjalan): `infra/vps-and-dns-plan.md` dan `infra/scripts/bootstrap-vps.sh` sudah diperbarui menindaklanjuti review PR #10 dari Farros dan Iqbal (drop-in `01-pulih-hardening.conf`, cek efektif `sshd -T` sebelum reload dengan rollback otomatis, merge + deduplikasi `authorized_keys` saat re-run `--phase1` + flag eksplisit `--replace-authorized-keys`, reload SSH tanpa pipe `grep -q`, pemisahan `DIRECT_URL` dari `api.env`, serta alur fase 2 dari sesi root awal). Eksekusi nyata di VPS DEPA belum dilakukan, sehingga status WBS 1.10 di sheet belum boleh Selesai.
- WBS 1.11 (DevOps, status Berjalan): berkas repo `.dockerignore`, `apps/api/Dockerfile` (multi-stage `node:26.12.0-slim`, `pnpm@12.23.0`, non-root `node`, `HEALTHCHECK` ke `/api/v1/health`, tanpa auto-migrate), `infra/caddy/Caddyfile` (HTTPS + WSS otomatis ke `api:3001`), `compose.prod.yml`, dan `infra/compose.env.example` sudah dibuat tanpa secret dan tervalidasi sintaks YAML serta line ending LF. Build Docker Linux belum dijalankan lokal (Docker tidak terpasang di Windows lokal) dan akan teruji lewat GitHub Actions Linux serta VPS DEPA.
- WBS 1.12 (DevOps, status Berjalan): `.github/workflows/ci.yml` sudah direview (D-012, catatan lengkap di `infra/deploy-and-ci-guide.md`), workflow `.github/workflows/release-api.yml` (validasi Compose + Caddyfile, build Linux, container smoke test non-root/healthy/Swagger 404, push digest immutable ke GHCR hanya di `develop`/`main`) dan panduan `infra/deploy-and-ci-guide.md` (termasuk setup Vercel monorepo `apps/web`) sudah dibuat. Koneksi proyek Vercel aktual menunggu koordinasi dengan Farros (pemilik repo) dan Iqbal.

## Langkah berikutnya

1. Commit dan push berkas WBS 1.11 dan 1.12 dari `dev-satria`, lalu pastikan workflow `CI` dan `Release API Image` (`build-and-smoke`) lulus hijau di PR menuju `develop`.
2. Pesan VPS DEPA (pastikan 1 IPv4 publik dan rilis Ubuntu LTS) lalu jalankan `infra/scripts/bootstrap-vps.sh` Tahap 1 dan Tahap 2 setelah public key SSH Farros diterima.
3. Setelah PR ke `develop` di-merge, verifikasi job `publish-ghcr` menghasilkan digest immutable di `ghcr.io/elnathz/pulih-api`, lalu uji `compose.prod.yml` di VPS DEPA bersama domain `api.<domain>` untuk menutup WBS 1.10 dan 1.11.
4. Koordinasikan setup proyek Vercel (`apps/web`, hanya env `NEXT_PUBLIC_*`, Build Command membangun `@pulih/contracts` lebih dulu) bersama Farros dan Iqbal untuk menutup WBS 1.12.
5. Setelah Arah A dan Logo Konsep 2 disetujui Farros dan Iqbal, ekspor aset logo ke `apps/web/public/brand/`, tulis `docs/design/tokens.md` dan `docs/design/ASSETS.md`, lalu lanjut Paket 2 Figma (WBS 2.11.3 dan 2.11.4: Skrining dan Jeda).
6. Perbarui status deliverable di tab Checklist WBS setelah review dan bukti nyata lengkap.

## Blocker

- Instance VPS DEPA dan nama domain resmi belum aktif, sehingga uji nyata SSH, UFW, Docker live, dan HTTPS/WSS untuk menuntaskan WBS 1.10 dan 1.11 masih tertahan.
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
