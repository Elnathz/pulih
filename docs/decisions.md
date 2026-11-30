# Log keputusan Pulih

Catatan keputusan yang tidak tertulis di PRD, TDD, atau dokumen lain, atau yang mengubah isinya. Aturan penulisan ada di AGENTS.md bagian 3.2.

Aturan:
- Hanya ditambah. Entri lama tidak diedit atau dihapus. Jika keputusan berubah, tulis entri baru yang menyebut ID lama yang digantikan.
- Tulis entri saat dokumen tidak menjawab, dokumen saling bertentangan, atau ada pilihan desain yang dampaknya terasa ke anggota lain.
- Kolom Pemutus jujur: tulis nama orang yang memutuskan. Jika agen yang memilih atas mandat seseorang, tulis begitu.
- Jika keputusan mengubah kebutuhan atau desain, ubah PRD atau TDD di PR yang sama dan sebut bagiannya di kolom Dampak.
- Jangan menulis secret, isi `.env`, atau data pengguna.

| ID | Tanggal | Pemutus | Keputusan | Acuan | Dampak |
|---|---|---|---|---|---|
| D-001 | 28 Nov 2026 | Farros | Tes API memakai Vitest tanpa plugin SWC, karena Vite 8 sudah mengeluarkan metadata decorator. Dibuktikan `apps/api/src/health/health.controller.spec.ts` | SETUP 2, TDD 2.5, AGENTS 6 | Ketiga dokumen diperbarui. Jika tes DI gagal setelah upgrade, pertimbangkan `unplugin-swc` |
| D-002 | 28 Nov 2026 | Farros | Identitas GitHub: Farros `Elnathz`, Iqbal `norelac`, Satria `Jo9looo` | AGENTS 1.1, 11.2 | Tabel identitas AGENTS diperbarui |
| D-003 | 28 Nov 2026 | Farros | Aturan oxlint `typescript/no-explicit-any` menjadi `warn` | AGENTS 7.1 | `apps/api/.oxlintrc.json` |
| D-004 | 28 Nov 2026 | Farros | F06 di AGENTS disamakan dengan PRD: P0 direktori rujukan, P1 booking | PRD 3, AGENTS 2.1 | Tabel modul AGENTS |
| D-005 | 28 Nov 2026 | Agen, atas mandat Farros | Menambah kasus tes T07 untuk F07 Recovery Circles | TDD 11, PRD FR-07.1 | Tabel tes TDD 11 |
| D-006 | 28 Nov 2026 | Agen, disetujui Farros lewat rencana setup | Node 26.12.0 dipin untuk lokal. Prisma 7.10.1 resmi hanya sampai Node 24, generate dan pemuatan client sudah diuji, query belum | AGENTS 17, SETUP 2 | Jika query di WBS 1.7 bermasalah, turun ke Node 24 LTS |
| D-007 | 28 Nov 2026 | Farros | Alur branch `dev-<nama>` ke `develop` ke `main`. Merge PR hanya dengan merge commit | AGENTS 11.1, SETUP 4, PRD 7.1 | Ketiga dokumen dan README diperbarui. Setelan repo perlu diubah pemilik |
| D-008 | 28 Nov 2026 | Farros | Alur kerja agen: keputusan berbasis dokumen, log keputusan ini, handoff per orang, gerbang kerja dengan skill opsional, berlaku untuk semua agen tim | `docs/superpowers/specs/2026-11-28-agent-workflow-design.md` | AGENTS 3.2, 12, 12.2, 12.3 |
| D-009 | 28 Nov 2026 | Agen, disetujui Farros lewat spec | Graphify: hanya Farros yang membangun graph. Yang di-commit hanya `graphify-out/graph.json` dan `graphify-out/GRAPH_REPORT.md` | Spec yang sama | `.graphifyignore`, `.gitignore`, AGENTS 12.3 |
| D-010 | 28 Nov 2026 | Agen mengusulkan, disetujui Farros | Tab WBS mendapat kolom bantu R "Status checklist (otomatis)" yang menghitung deliverable Selesai dari tab Checklist. Status induk tetap manual setelah review | WBS, AGENTS 3.1 | AGENTS 3.1 diperbarui. Rumus ada di R5 |
| D-011 | 28 Nov 2026 | Farros | Kolom "Status checklist (otomatis)" dipindah ke G, di sebelah Status. Menggantikan letak kolom R di D-010. Kolom sesudahnya bergeser satu huruf | WBS, AGENTS 3.1, D-010 | AGENTS 3.1: Bukti di O, Catatan di P, rumus di G, K, Q, R |
| D-012 | 28 Nov 2026 | Farros | Pekerjaan WBS 1.12 dibagi: CI pemeriksaan (`.github/workflows/ci.yml`: lint, typecheck, tes, build di Linux, tanpa secret) dibuat lebih dulu dari sisi Farros. Deploy (GHCR, Vercel, VPS) tetap Satria. Satria mereview CI | SETUP 5, AGENTS 1.3, WBS 1.12 | SETUP 5 diberi catatan status |
| D-013 | 29 Nov 2026 | Farros | WBS 1.7 memakai schema `pulih_private`; tes integrasi memakai Supabase dev yang terpisah dari kompetisi, dengan transaksi rollback untuk data uji. Seed role bersifat persisten | TDD 4.2, 4.9, WBS 1.7 | Migrasi dan SETUP 2; pengujian tidak boleh menargetkan kompetisi |
| D-014 | 29 Nov 2026 | Farros | Buat role login `pulih_runtime` khusus di Supabase dev dan pisahkan kredensialnya dari `DIRECT_URL` migrasi | TDD 4.9, AGENTS 7.6 | Migrasi mengharuskan role disiapkan; hak audit runtime hanya SELECT dan INSERT |
| D-015 | 29 Nov 2026 | Farros | Maksimal satu consent aktif per pengguna dan tujuan. Versi baru aktif hanya setelah disetujui secara eksplisit, menonaktifkan versi sebelumnya secara atomik, dan mempertahankan riwayat | PRD FR-00.2, TDD 3.3 dan 4.2 | WBS 1.8 memerlukan partial unique index, audit yang membedakan pergantian versi dari pencabutan, dan tes konkurensi |
| D-016 | 29 Nov 2026 | Farros | Bootstrap ulang dengan data berbeda menghasilkan 409; perubahan profil hanya username dan zona waktu, bukan role | TDD 3.2 dan 6.2 | Kontrak profil WBS 1.8 |
| D-017 | 29 Nov 2026 | Farros; konfigurasi dipilih agen atas mandat Farros | Kode tujuan consent: terms, privacy, screening, intervention, partner_summary, notifications. Backend memverifikasi versi aktif yang dikonfigurasi; versi dokumen tidak direka | TDD 3.3 dan 6.2 | Kontrak consent WBS 1.8 dan konfigurasi deployment |
| D-018 | 29 Nov 2026 | Farros | Pencabutan consent menyertakan ID catatan untuk mencegah ulangan lama mencabut persetujuan baru. ID aktif dapat dibaca pengguna melalui pengaturan consent | TDD 3.3 dan 6.2 | Kontrak consent dan penanganan konflik WBS 1.8 |
| D-019 | 29 Nov 2026 | Farros | Fitur akun mensyaratkan consent terms dan privacy aktif; akses publik serta bootstrap, profil sendiri untuk setup, dan pengaturan consent tetap tersedia | PRD FR-00.2, TDD 3.2–3.3 | Guard WBS 1.8 dan handoff frontend |
| D-020 | 29 Nov 2026 | Agen, atas mandat Farros untuk keamanan consent | Pemberian consent juga menyertakan UUID catatan yang dibuat klien dan dipakai ulang saat retry, agar retry lama tidak mengaktifkan consent setelah dicabut | D-018, TDD 3.3 dan 6.2 | Kontrak POST consent; konflik bila UUID yang sama dipakai untuk permintaan berbeda atau consent sudah dicabut |
| D-021 | 30 Nov 2026 | Farros; masa berlaku dipilih agen atas mandat Farros | `POST /me/consents` mewajibkan UUID `Idempotency-Key` per tindakan, terpisah dari `consentId`. Key berlaku 24 jam per pengguna dan operasi; payload berbeda dengan key yang sama menghasilkan 409 selama masa berlaku | D-018, D-020, TDD 6.1–6.2 | Tabel idempotensi privat, kontrak OpenAPI dan handoff frontend; key kedaluwarsa dibersihkan secara malas saat mutasi consent pengguna berikutnya |
| D-022 | 30 Nov 2026 | Farros | Pengecualian terbatas D-013 untuk tes konkurensi WBS 1.8: fixture sintetis boleh di-commit sementara pada Supabase dev yang dikonfirmasi, lalu dihapus dan diverifikasi; risiko fixture tertinggal bila proses terputus dicatat | D-013, D-015 | Tes opt-in dua koneksi; database kompetisi tetap dilarang |
