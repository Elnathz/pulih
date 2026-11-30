# Handoff: Satria

Pemilik: Satria (UI/UX Designer dan DevOps). Branch kerja: `dev-satria`.
Hanya Satria dan agennya yang menulis berkas ini. Aturan ada di AGENTS.md bagian 12.

Terakhir diperbarui: 30 Nov 2026

## Status terakhir

- Lingkungan lokal: branch `dev-satria` sudah disinkronkan dengan `origin/develop`, `pnpm install --frozen-lockfile` sudah berjalan, `.env` lokal (`apps/api/.env` dan `apps/web/.env.local`) sudah disiapkan, dan pasangan SSH key `ed25519` lokal untuk VPS DEPA sudah dibuat (private key hanya di laptop lokal).
- Figma (`PULIH-TECHOMFEST`):
  - WBS 1.2: 2 arah visual pembanding selesai di halaman `Scrapping Design` (Arah A Tenang & Taktil `node-id=100-51`, Arah B Terukur & Bersih `node-id=101-51`). Arah A + Logo Konsep 2 (Jeda & Napas) dipilih sementara untuk direview tim.
  - WBS 1.3: Sitemap IA 6 route group, 3 user flow inti, dan wireframe fondasi Login + Consent 18+ (360px) serta App Shell (Desktop + MobileBottomBar 360px) selesai di `Scrapping Design` (`node-id=113-89`).
  - WBS 1.4: 41 variabel `Pulih Tokens` (dengan scope spesifik dan WEB code syntax `var(--...)`), 12 Text Styles (`Fraunces` + `Plus Jakarta Sans`), 2 Effect Styles (`Elevation/Card`, `Elevation/Soft`), papan panduan `Aturam dam Arah Design` (`node-id=106-2`, termasuk 3 konsep logo), dan 11 kelompok Component Set di `Scrapping Design` (`node-id=109-51`) sudah selesai. Ekspor file logo ke `apps/web/public/brand/` serta `docs/design/tokens.md` dan `docs/design/ASSETS.md` menunggu persetujuan tim atas Arah A dan Logo Konsep 2.
  - WBS 2.11.1 dan 2.11.2 (Paket 1 Hi-Fi): 10 layar di `04 Public dan Auth` selesai (Landing Desktop `118-161` dan Mobile `118-364`, 5 layar Auth `119-261` sampai `119-443`, Kenali Judol + Kalkulator `120-356`, Detail Artikel `120-435`, Direktori Bantuan Healing119 + FAQ `120-490`).
- WBS 1.10 (DevOps, status Berjalan): `infra/vps-and-dns-plan.md` dan `infra/scripts/bootstrap-vps.sh` (hardening dua tahap) sudah dibuat di repo lokal tanpa secret. Eksekusi nyata di VPS DEPA belum dilakukan karena VPS dan domain belum dipesan.

## Langkah berikutnya

1. Verifikasi sintaks `infra/scripts/bootstrap-vps.sh` dan jalankan cek repo (`pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build`), lalu buka PR `[1.10]` dari `dev-satria` ke `develop` untuk review Farros.
2. Pesan VPS Ubuntu 24.04 LTS DEPA dan jalankan `bootstrap-vps.sh` Tahap 1 serta Tahap 2 setelah public key Farros diterima.
3. Siapkan berkas repo WBS 1.11 (`.dockerignore`, `apps/api/Dockerfile`, `infra/caddy/Caddyfile`, `compose.prod.yml`) dan WBS 1.12 (`.github/workflows/release-api.yml` ke GHCR + preview Vercel).
4. Setelah Arah A dan Logo Konsep 2 disetujui Farros dan Iqbal, ekspor aset logo ke `apps/web/public/brand/`, tulis `docs/design/tokens.md` dan `docs/design/ASSETS.md`, lalu lanjut Paket 2 Figma (WBS 2.11.3 dan 2.11.4: Skrining dan Jeda).
5. Perbarui status deliverable di tab Checklist WBS setelah review dan bukti nyata lengkap.

## Blocker

- Instance VPS DEPA dan nama domain resmi belum dipesan/disepakati, sehingga uji nyata SSH, UFW, Docker, dan DNS Cloudflare untuk menuntaskan WBS 1.10 masih tertahan.
- Ekspor final token (`docs/design/tokens.md`) dan aset logo untuk menutup WBS 1.4 menunggu persetujuan singkat Farros dan Iqbal atas Arah A dan Logo Konsep 2.

## Butuh dari anggota lain

- Farros:
  1. Review keamanan PR WBS 1.10 (`infra/vps-and-dns-plan.md` dan `infra/scripts/bootstrap-vps.sh`).
  2. Kirim public key SSH `ed25519` (`.pub` saja) untuk dipasang sebagai maintainer kedua di VPS DEPA.
  3. Review Arah A, Logo Konsep 2, Sitemap/User Flow (`113-89`), dan Paket 1 Auth/Publik di Figma dari sisi aturan produk dan privasi.
  4. Sepakati nama domain final serta pastikan jam layanan rujukan `Healing119` sebelum rilis.
- Iqbal:
  1. Review kelayakan komponen WBS 1.4 (`109-51`), pemetaan token `globals.css` (`106-2`), dan 5 layar Auth (`119-261` sampai `119-443`) sebagai bahan handoff WBS 1.9.
  2. Konfirmasi rencana domain web untuk Vercel di `infra/vps-and-dns-plan.md`.
