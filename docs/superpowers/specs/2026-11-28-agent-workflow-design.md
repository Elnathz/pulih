# Rancangan alur kerja agen tim Pulih

Tanggal 28 November 2026. Diminta Farros. Status: disetujui Farros 28 November 2026.

## Maksud

Semua agen AI tim (milik Farros, Iqbal, dan Satria, alat apa pun) bekerja dengan alur yang sama. Setiap keputusan berdasar `docs/`, dan keputusan baru tercatat di repo sehingga sesi berikutnya dan anggota lain bisa membacanya. Referensinya pola AGENTS.md CryptoForge, disesuaikan untuk tim tiga orang dalam 21 hari.

## Tujuan

- Setiap rencana kerja mengutip bagian dokumen yang menjadi dasarnya (PRD, TDD, AGENTS, SETUP, UI-UX Brief, rulebook).
- Bila dokumen tidak menjawab atau saling bertentangan, agen berhenti, bertanya ke Farros, lalu mencatat keputusannya.
- Konteks antarsesi tersimpan per orang, tanpa konflik merge.
- Gerbang kerja (diskusi, debugging, TDD, keamanan, UI, verifikasi, konteks kode) berlaku untuk semua agen, dengan skill sebagai pelengkap jika tersedia.

## Bukan tujuan

- Menyalin isi AGENTS.md CryptoForge (domain, stack, dan aturan solo developer tidak berlaku).
- Menduplikasi status tugas WBS ke repo. WBS sheet tetap satu-satunya sumber status.
- Mewajibkan alat yang hanya ada di laptop Farros.
- Mengubah gaya balasan agen (mode ringkas ala caveman tidak dipasang).

## Anti tujuan

- Agen milik Iqbal atau Satria macet atau berpura-pura menjalankan skill yang tidak mereka punya.
- Berkas konteks bersama yang sering bentrok saat merge.
- Log keputusan yang berisi secret atau data pengguna.

## Batasan

- AGENTS.md di-commit dan dibaca semua alat. CLAUDE.md hanya memuat `@AGENTS.md`.
- Superpowers, graphify, dan rtk terpasang di laptop Farros. Belum tentu di laptop lain.
- Aturan tim yang sudah ada tetap berlaku: konfirmasi sebelum implementasi, tanpa atribusi AI, alur `dev-*` ke `develop` ke `main`.

## Pendekatan yang dipertimbangkan

1. Dua berkas ringan: `docs/decisions.md` (log keputusan) dan `docs/handoff/<nama>.md` (serah terima per orang). Status tetap di WBS. Dipilih Farros, karena ringan, tanpa konflik antarorang, dan terbaca oleh agen tanpa skill.
2. Folder konteks lengkap seperti CryptoForge (`docs/konteks/` ditambah berkas per tugas WBS). Ditolak: berat dan rawan konflik untuk tiga orang, serta menggandakan WBS.
3. Tanpa berkas baru, keputusan di PR GitHub. Ditolak: keputusan tersebar dan sulit dibaca agen.

## Yang diputuskan

Diputuskan Farros:
- Pendekatan 1.
- Berlaku untuk semua agen tim. Skill dipakai hanya jika tersedia.

Keputusan agen (bisa dikoreksi):
- `docs/decisions.md` hanya ditambah, tidak diedit. Entri: ID `D-NNN`, tanggal, pemutus, ringkasan, acuan dokumen, dampak ke dokumen lain. Keputusan yang mengubah kebutuhan juga harus mengubah PRD atau TDD dalam PR yang sama. Log diisi awal dengan keputusan 28 Nov 2026 yang sudah diambil di sesi ini.
- `docs/handoff/farros.md`, `iqbal.md`, `satria.md`. Masing-masing hanya ditulis pemiliknya: status terakhir, langkah berikutnya, blocker, tanggal. Agen membacanya di awal sesi dan memperbaruinya di akhir sesi.
- AGENTS.md mendapat:
  - Aturan "keputusan berbasis docs" di bagian 3.
  - Bagian baru "Gerbang kerja": langkah manual tiap gerbang, ditambah tabel skill opsional (superpowers `brainstorming`, `systematic-debugging`, `test-driven-development`, `verification-before-completion`, `requesting-code-review`, skill desain untuk UI, `graphify`).
  - Bagian baru "Alat opsional": rtk dan graphify, masing-masing dengan cara kerja tanpa alat itu.
  - Rujukan ke berkas handoff di bagian 12.
- Graphify: Farros satu-satunya yang membangun dan memperbarui graph. Yang di-commit hanya `graphify-out/graph.json` dan `graphify-out/GRAPH_REPORT.md`. Cache di-ignore. `.graphifyignore` mengecualikan env, `node_modules`, `dist`, `.next`, kode hasil generate Prisma, dan lockfile. Agen tanpa graphify membaca `GRAPH_REPORT.md`, lalu memverifikasi di kode sumber.

## Yang diserahkan ke pelaksana

- Susunan kalimat dan urutan bagian di AGENTS.md, selama isi di atas terpenuhi.
- Isi awal `GRAPH_REPORT.md` mengikuti hasil graphify apa adanya.
