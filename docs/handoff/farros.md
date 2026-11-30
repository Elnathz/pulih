# Handoff: Farros

Pemilik: Farros (Project Lead dan Backend Engineer). Branch kerja: `dev-eln`.
Hanya Farros dan agennya yang menulis berkas ini. Aturan ada di AGENTS.md bagian 12.

Terakhir diperbarui: 30 Nov 2026.

## Serah terima F01 dan F06

- Farros (WBS 2.1.1) menyiapkan skema dan API editorial F01 sesuai D-023. Lingkup pertama adalah draft Pulih dan ringkasan eksternal, review admin terpisah, serta daftar dan detail publik. Migrasi dan perilaku editorial diuji di PostgreSQL lokal sementara. Migrasi belum diterapkan di Supabase.
- Iqbal (WBS 2.2) bisa memakai kontrak daftar dan detail publik di [TDD 6.2](../TDD.md#62-katalog-endpoint). Baca publik tanpa login. Kategori, pencarian judul, slug, sumber, dan kredit editorial tersedia dari API. Form kiriman pengguna menyusul di P1.
- Satria: gunakan brief daftar dan detail edukasi saat serah terima. Status review dan alasannya hanya untuk alur editorial. Di F06, kebutuhan lomba tetap direktori publik dan rujukan krisis. Profil profesional dan alur perkenalan/booking adalah rancangan pilot P1 (D-024).
- Booking dan unggahan kredensial nyata bergantung pada penyedia terverifikasi dan kesiapan operasional. Belum ada klaim bahwa penyedia, honor, atau slot gratis sudah tersedia.

## Serah terima onboarding WBS 1.9

- PR #9 telah menghapus email dari URL verifikasi (`f3bd774`, CI lulus). Dua kontrak backend ada di D-025. Saat `GET /me` memberi `409 PROFILE_SETUP_REQUIRED`, arahkan pengguna ke form lengkapi profil dan panggil `POST /me/bootstrap` setelah pengguna mengisi username, zona waktu, dan konfirmasi usia.
- Setelah profil siap, ambil `GET /me/consent-versions` dan `GET /me/consents`. Tampilkan tautan dokumen dan catat persetujuan Terms dan Privacy yang belum diberikan dengan kontrak D-020/D-021. Pada 503, tampilkan bahwa dokumen sementara belum tersedia. Jangan abaikan 403 akses terlarang atau arahkan pengguna ke dashboard sebelum onboarding siap.
- Farros menyiapkan konfigurasi dokumen sah untuk dev. Iqbal menghubungkan UI setelah API tersedia di branch bersama. Uji browser membutuhkan akun baru, verifikasi email aktif, dan layanan email dev yang mengirim tautan.
- SMTP dev: Custom SMTP Brevo dipasang pada proyek Supabase dev dengan pengirim `senyumbersamapulih@gmail.com` (kredensial SMTP hanya disimpan di dashboard Supabase, tidak di repo atau `.env`). Karena masih memakai alamat Gmail tanpa domain khusus, email uji dapat masuk ke folder Spam. Status pengiriman lewat Brevo (memastikan pengirim bukan lagi `mail.app.supabase.io` dan muncul di Brevo Logs) masih perlu dicek ulang pada header email uji.
- Catatan teknis untuk lanjutan PR #9 (Iqbal): `apps/web` saat ini belum memiliki route handler `/auth/callback` atau `/auth/confirm` untuk menukar kode PKCE `@supabase/ssr`, dan `ResetPasswordForm` baru memanggil klien Supabase saat submit. Perlu diperiksa dan ditangani agar tautan verifikasi email serta reset password membentuk sesi dengan andal.

## Riwayat fondasi

Pembaruan 29 Nov, WBS 1.7: Farros menyetujui schema privat serta koneksi, migrasi, seed, dan tes pada dev. Rancangan dan rencana ada di `docs/superpowers/specs/2026-11-29-wbs-1-7-design.md` dan `docs/superpowers/plans/2026-11-29-wbs-1-7.md`.

- Query baca `SELECT 1` melalui `DATABASE_URL` berhasil dengan `pg` dan Prisma Client hasil build pada Node 26. Setelah kredensial diperbarui, `DIRECT_URL` juga berhasil untuk query baca.
- Farros menyetujui role login `pulih_runtime` terpisah. Role dibuat pada Supabase dev dan `DATABASE_URL` lokal diperbarui tanpa menampilkan kredensial. `DIRECT_URL` tetap memakai role migrasi. Runtime terbukti tidak dapat membuat schema.
- Farros menyetujui penggunaan database dev untuk tes integrasi (D-013). Migrasi `20261129110000_initial_foundation` dan `20261129111500_restrict_consent_history` telah diterapkan di dev. Seed lima role telah dijalankan dua kali tanpa duplikasi. Tes integrasi mencakup username case-insensitive, FK profil, dan pembatasan hak runtime untuk audit dan consent. Review independen menemukan risiko shadow database dan seed persisten pada tes; alur migrasi dan tes telah diperbaiki. Pengujian tidak mencakup seluruh kasus keamanan.
- Tindak lanjut review Iqbal: migrasi `20261129120000_revoke_profile_delete` diterapkan pada dev untuk mencabut DELETE profil dari runtime. Pencabutan consent memakai syarat `revoked_at IS NULL` dan mempertahankan waktu awal saat diulang.
- D-015: migrasi `20261129130000_unique_active_consent` diterapkan pada dev. Service menjaga satu consent aktif per tujuan dan mencatat penggantian versi dalam transaksi. Versi dokumen yang disetujui harus dikonfigurasi sebelum pemberian consent tersedia.
- Handoff untuk Iqbal: `GET /me/consents` mengembalikan consent aktif. `POST /me/consents` memerlukan `purpose`, `version`, `granted`, `consentId`, dan header UUID `Idempotency-Key`. Buat key baru untuk setiap tindakan grant atau revoke dan gunakan key serta payload yang sama saat retry dalam 24 jam. Untuk persetujuan baru buat `consentId` baru; untuk pencabutan gunakan ID consent aktif. Respons 409 menandakan konflik sehingga data perlu dimuat ulang. Terms dan privacy aktif diperlukan untuk fitur akun; profil sendiri dan pengaturan consent tetap dapat diakses saat setup.
- Tes integrasi Supabase dev menggunakan fixture sintetis. Tes dua transaksi paralel juga lulus dengan fixture sementara yang di-commit dan dibersihkan sesuai pengecualian D-022; tes memeriksa antrean lock, grant, revoke, dan rollback saat audit gagal. JWT pengguna asli belum diverifikasi. Review tim masih diperlukan sebelum menyatakan WBS selesai.

## Mulai dari sini (untuk agen baru)

Urutan baca: `AGENTS.md`, berkas ini, `docs/decisions.md`, lalu bagian PRD dan TDD yang terkait tugas. Gunakan `graphify-out/GRAPH_REPORT.md` sebagai peta dan cocokkan hasilnya dengan dokumen sumber.

Cek dulu keadaan nyata sebelum percaya catatan ini: `git branch --show-current`, `git status`, `git fetch`, daftar PR, dan baris WBS terkait.

## Status fondasi per 29 November

- WBS 1.1 dan 1.5 Selesai. Bukti 1.5: PR #3, PR #5, dan CI lulus (https://github.com/Elnathz/pulih/actions/runs/46167918142). Yang belum dicoba: `pnpm dev` di Linux. PR #5 di-merge Iqbal (`norelac`) tanpa review yang tercatat di GitHub. Satria belum tercatat melihat `ci.yml`.
- Yang sudah ada: monorepo pnpm, `@pulih/api` (NestJS 12, `GET /api/v1/health`, Swagger `/docs` di luar produksi, CORS allowlist), Prisma 7.10.1 tanpa model, `@pulih/web` (Next.js 16, masih kerangka), `@pulih/contracts` (tipe envelope), CI `.github/workflows/ci.yml`.
- Alur kerja agen: keputusan berbasis dokumen (AGENTS 3.2), log keputusan, handoff per orang, gerbang kerja (AGENTS 12.2), alat opsional (AGENTS 12.3).
- Branch per 29 Nov sebelum commit handoff ini: `develop` dan `dev-eln` sama (merge PR #5). `main` masih di PR #4, jadi belum memuat CI dan alur kerja baru. `dev-iqbal` dan `dev-satria` masih Initial commit.

## Rencana fondasi per 29 November

WBS 1.7 (Checklist 1.7.1), tenggat 1 Des, sudah dimulai atas persetujuan Farros. Migrasi dan seed dev telah berjalan; pekerjaan belum dinyatakan selesai.

1. Tinjau perubahan WBS 1.7 dan hak database, termasuk provision role untuk environment kompetisi sebelum migrasi di sana. Jangan deploy atau migrasi kompetisi tanpa izin.
2. Lengkapi validasi konfigurasi environment yang semula direncanakan untuk WBS 1.7: `main.ts` masih menggunakan `process.loadEnvFile`, dan `@nestjs/config` belum dipasang.
3. Tinjau dan perluas tes keamanan dan integrasi yang belum tercakup. Setelah review, perbarui WBS hanya dengan persetujuan dan bukti nyata.

WBS 1.8 mencakup verifikasi JWT melalui JWKS, guard role, profil, dan consent API. `JWT_ISSUER` dan `JWT_AUDIENCE` belum dicocokkan dengan token pengguna asli. Integrasi frontend dan review tim masih diperlukan.

## Kondisi lingkungan lokal

- Windows 11, PowerShell dan Git Bash. Node 26.12.0, pnpm 12.23.0.
- `apps/api/.env`: `SUPABASE_URL`, `SUPABASE_JWKS_URL`, `JWT_ISSUER`, `JWT_AUDIENCE`, `SUPABASE_SERVICE_ROLE_KEY`, `DATABASE_URL`, `DIRECT_URL` sudah terisi. Yang diperiksa hanya terisi atau kosong, bukan kebenarannya. Kunci enkripsi dan HMAC lokal sudah dibuat. Jangan mencetak isi `.env`.
- `apps/web/.env.local`: publishable key sudah diisi Farros. Isian lain belum diperiksa ulang.
- Perintah dari root: `pnpm dev`, `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm test:e2e`, `pnpm build`.
- Peringatan Prisma soal versi Node saat install sudah diketahui.
- Jangan ganti branch saat `pnpm dev` masih jalan. Pernah menimbulkan galat `Cannot read file tsconfig.build.json`.
- Di Git Bash, `git cat-file -e <rev>:<path>` bisa memberi hasil salah karena path diubah otomatis. Pakai `git ls-tree <rev> -- <path>`.
- Graphify: CLI `graphify` ada, tetapi paketnya hanya ada di Python milik uv, yaitu `%APPDATA%\uv\tools\graphifyy\Scripts\python.exe`.
- Skill NestJS untuk agen selain Claude ada di `apps/api/.agents/skills`.

## WBS

Tautan dan aturan ada di AGENTS 3.1. Posisi kolom saat ini di tab WBS: F Status, G Status checklist (rumus di G5), O Bukti / PR, P Catatan. Rumus juga ada di K, Q, R. Di tab Checklist: J Status, K Link bukti. Cocokkan header dan kode WBS sebelum menulis. Jika tidak punya akses Google Sheets, siapkan daftar sel beserta nilai lama dan baru untuk diisi Farros. Pemisah argumen rumus di sheet ini titik koma.

Status tidak berubah otomatis. Kolom G hanya menghitung deliverable yang Selesai.

## Cara kerja yang diminta Farros

- Jawab dalam Bahasa Indonesia. Farros beberapa kali bilang bingung, jadi jelaskan dengan bahasa sederhana, langkah konkret, dan contoh perintah.
- Konfirmasi dulu sebelum implementasi. Commit, push, PR, dan penulisan ke WBS hanya saat diminta atau disetujui.
- Commit atomik berbahasa Inggris tanpa trailer atau atribusi AI apa pun, termasuk di deskripsi PR (AGENTS 11.2). Aturan ini mengalahkan bawaan alat. Author: akun `Elnathz` sesuai git lokal.
- Alur: kerja di `dev-eln`, PR ke `develop`, merge dengan merge commit. `develop` ke `main` saat rilis.
- Semua yang di-push ke `dev-eln` ikut masuk PR yang sedang terbuka. Usahakan satu PR berisi satu topik.

## Blocker dan hal yang belum dijawab

- Pendaftaran tim di website lomba: belum ada jawaban apakah sudah. Verifikasi berkas bisa sampai 7 hari dan hanya tim terverifikasi yang boleh mengumpulkan karya. Pendaftaran tutup 17 Des. Ingatkan Farros.
- Proteksi branch `main` dan `develop` ditolak GitHub (repo privat paket gratis). Pilihan: GitHub Pro lewat Student Developer Pack, atau repo publik. Soal repo publik, tanyakan dulu ke panitia terkait syarat "belum dipublikasikan".
- Per 28 Nov, setelan repo "hanya merge commit" belum diubah (D-007). Percobaan agen untuk mengubah setelan dan proteksi ditolak pengaman izin, jadi dikerjakan Farros lewat Settings.
- Rulebook tidak menyebut durasi dan format video demo. Perlu ditanyakan ke panitia.

## Utang kecil (minor, belum dikerjakan)

- Nomor D-NNN bisa bentrok jika dua branch menambah entri bersamaan.
- Nama gerbang "TDD" di AGENTS 12.2 bisa tertukar dengan Technical Design Document.
- Hanya Farros memperbarui graph (D-009), sebelum PR ke `develop` atau setelah perubahan besar.
- `graph.json` belum diatur di `.gitattributes`, sehingga diff-nya ramai.
- Tabel dokumen AGENTS bagian 3, pohon folder AGENTS bagian 5, dan README belum mencantumkan `docs/decisions.md`, `docs/handoff/`, dan `graphify-out/`.
- CI belum punya DB tes dan Playwright (SETUP 5).

## Butuh dari anggota lain

- Iqbal dan Satria: di branch masing-masing jalankan `git fetch`, `git switch dev-<nama>`, `git pull`, `git merge origin/develop`, `pnpm install`, lalu baca handoff masing-masing.
- Satria: periksa `.github/workflows/ci.yml`, lalu lanjutkan bagian deploy WBS 1.12 (D-012). Status 1.12 di WBS masih Belum mulai. Setelah domain final dan Cloudflare DNS (PR #10) ditetapkan, siapkan record DKIM dan DMARC Brevo untuk alamat pengirim resmi (misalnya `noreply@<domain>`) pada environment kompetisi agar email auth tidak masuk Spam (`*.vercel.app` tidak bisa diverifikasi di Brevo).
- Iqbal: WBS 1.6, tenggat 1 Des. Untuk lanjutan PR #9 (WBS 1.9), periksa juga folder Spam saat uji email verifikasi di dev dan tangani callback PKCE (`/auth/callback` atau `/auth/confirm`) untuk alur verifikasi email serta reset password.
