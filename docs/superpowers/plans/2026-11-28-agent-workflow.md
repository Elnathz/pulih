# Alur Kerja Agen Tim: Rencana Pelaksanaan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Semua agen tim memakai alur yang sama: keputusan berbasis `docs/`, log keputusan, handoff per orang, gerbang kerja dengan skill opsional, dan graph Graphify yang bisa dibaca bersama.

**Architecture:** Perubahan dokumen di `AGENTS.md`, ditambah tiga jenis berkas baru di `docs/` (`decisions.md`, `handoff/*.md`) dan output Graphify yang di-commit sebagian. Tidak ada perubahan kode aplikasi.

**Tech Stack:** Markdown, Git, Graphify 0.9.113 (CLI `graphify` dan skill `/graphify`).

**Spec:** `docs/superpowers/specs/2026-11-28-agent-workflow-design.md`

## Global Constraints

- Bahasa Indonesia untuk isi dokumen, tanpa bold, titik koma, dan tanda pisah panjang (AGENTS 12.1).
- Commit atomik, format `tipe(cakupan): ringkasan` berbahasa Inggris, tanpa trailer atau atribusi AI (AGENTS 11.2).
- Kerja di branch `dev-eln`, PR ke `develop` (AGENTS 11.1).
- Skill dan alat (superpowers, graphify, rtk) selalu ditulis "jika tersedia", disertai langkah manual pengganti.
- Tidak ada secret, isi `.env`, atau data pengguna di berkas mana pun yang di-commit.
- `decisions.md` hanya boleh ditambah. Berkas handoff hanya ditulis pemiliknya.

## Review Focus

- Agen tanpa skill membaca gerbang kerja: setiap gerbang harus bisa dijalankan manual tanpa nama skill. Diperiksa di Task 3 Step 2.
- Graphify ikut mengindeks `.env` atau `apps/api/src/generated/`: harus tidak ada. Diperiksa di Task 4 Step 4.
- Cache Graphify ikut ter-commit: harus tidak ada. Diperiksa di Task 4 Step 5.
- Dua orang menulis handoff yang sama sehingga bentrok saat merge: dicegah dengan satu berkas per orang. Diperiksa di Task 2 Step 2.
- Log keputusan mengklaim sesuatu sebagai keputusan Farros padahal itu usulan agen: kolom pemutus harus jujur. Diperiksa di Task 1 Step 2.

---

### Task 0: Commit identitas tim yang sudah ada di working tree

**Files:**
- Modify: `AGENTS.md` bagian 1.1 (kolom identitas Iqbal `norelac` dan Satria `Jo9looo`, sudah diedit)

- [x] **Step 1: Pastikan diff hanya baris identitas**

Run: `rtk git diff --stat AGENTS.md`
Expected: `1 file changed, 2 insertions(+), 2 deletions(-)`

- [x] **Step 2: Commit**

```bash
git add AGENTS.md
git commit -m "docs(agents): add teammate GitHub usernames"
```

### Task 1: Log keputusan dan aturan keputusan berbasis docs

**Files:**
- Create: `docs/decisions.md`
- Modify: `AGENTS.md` bagian 3 (tambah subbagian 3.2 setelah 3.1 WBS), bagian 19 (templat rencana memuat baris "Acuan dokumen")

**Interfaces:**
- Produces: format entri `D-NNN` yang dirujuk Task 2 dan Task 3.

- [x] **Step 1: Tulis `docs/decisions.md`**

Isi: pengantar (aturan hanya-tambah, kapan menulis entri, larangan secret), lalu tabel kolom `ID | Tanggal | Pemutus | Keputusan | Acuan | Dampak`. Entri awal, semua 28 Nov 2026:
- D-001 Vitest tanpa plugin SWC. Pemutus Farros. Acuan SETUP 2, TDD 2.5, AGENTS 6.
- D-002 Identitas GitHub: Farros `Elnathz`, Iqbal `norelac`, Satria `Jo9looo`. Pemutus Farros. Acuan AGENTS 1.1.
- D-003 `typescript/no-explicit-any` jadi `warn`. Pemutus Farros. Acuan AGENTS 7.1.
- D-004 F06 di AGENTS disamakan dengan PRD: P0 direktori rujukan, P1 booking. Pemutus Farros. Acuan PRD 3, AGENTS 2.1.
- D-005 Tambah kasus tes T07 untuk F07. Pemutus agen atas mandat Farros. Acuan TDD 11.
- D-006 Node 26.12.0 dipin lokal, catatan dukungan Prisma 7.10.1. Pemutus agen, disetujui lewat rencana setup. Acuan AGENTS 17, SETUP 2.
- D-007 Alur branch `dev-<nama>` ke `develop` ke `main`, merge hanya merge commit. Pemutus Farros. Acuan AGENTS 11.1.
- D-008 Alur kerja agen: log keputusan, handoff per orang, gerbang kerja dengan skill opsional, berlaku semua agen. Pemutus Farros. Acuan spec di atas.
- D-009 Graphify: hanya Farros yang membangun graph, commit `graph.json` dan `GRAPH_REPORT.md` saja. Pemutus agen, disetujui Farros lewat spec. Acuan spec di atas.

- [x] **Step 2: Periksa kejujuran kolom pemutus**

Run: `rtk grep -n "agen" docs/decisions.md`
Expected: D-005, D-006, dan D-009 menyebut peran agen. Entri lain hanya "Farros".

- [x] **Step 3: Tambah AGENTS 3.2 "Keputusan berbasis dokumen"**

Aturan yang wajib ada: setiap rencana mengutip bagian dokumen (contoh `PRD F03 FR-03.2`, `TDD 5.2`). Jika dokumen tidak menjawab atau bertentangan, berhenti, tanyakan ke Farros, catat entri baru di `docs/decisions.md`. Jika keputusan mengubah kebutuhan atau desain, ubah PRD atau TDD di PR yang sama. Baca `docs/decisions.md` sebelum membuat rencana. Tambah baris `Acuan dokumen: <bagian>` di templat rencana bagian 19.

- [x] **Step 4: Verifikasi**

Run: `rtk grep -n "decisions.md" AGENTS.md`
Expected: muncul di 3.2 dan di bagian 19 atau 12.

- [x] **Step 5: Commit**

```bash
git add docs/decisions.md AGENTS.md
git commit -m "docs: add decision log and doc-based decision rule"
```

### Task 2: Berkas handoff per orang

**Files:**
- Create: `docs/handoff/farros.md`, `docs/handoff/iqbal.md`, `docs/handoff/satria.md`
- Modify: `AGENTS.md` bagian 12 (langkah 1 membaca handoff sendiri, langkah 7 memperbarui handoff sendiri)

- [x] **Step 1: Tulis tiga berkas handoff**

Struktur sama: judul, pemilik dan branch, `Terakhir diperbarui`, `Status terakhir`, `Langkah berikutnya`, `Blocker`, `Butuh dari anggota lain`. Isi `farros.md` dengan kondisi nyata 28 Nov 2026: WBS 1.5 (PR #3 merged, PR #4 develop ke main terbuka, sisa Linux dan query DB), langkah berikutnya 1.7 Supabase, blocker proteksi branch butuh GitHub Pro atau repo publik. `iqbal.md` dan `satria.md` berisi kerangka kosong ditambah satu catatan dari Farros: kerangka monorepo sudah di `develop`, jalankan `git merge origin/develop` di branch masing-masing.

- [x] **Step 2: Tambah aturan di AGENTS 12**

Langkah 1: baca `docs/handoff/<nama>.md` milik orang yang bekerja dan entri terbaru `docs/decisions.md`. Langkah 7: perbarui handoff milik orang itu saja, tulis tanggal. Jangan menulis handoff orang lain.

Run: `rtk grep -n "handoff" AGENTS.md`
Expected: muncul di bagian 12 langkah 1 dan 7, termasuk larangan menulis handoff orang lain.

- [x] **Step 3: Commit**

```bash
git add docs/handoff AGENTS.md
git commit -m "docs: add per-member handoff notes"
```

### Task 3: Gerbang kerja dan alat opsional di AGENTS.md

**Files:**
- Modify: `AGENTS.md` (bagian baru 12.2 "Gerbang kerja" dan 12.3 "Alat opsional")

- [x] **Step 1: Tulis 12.2 Gerbang kerja**

Tujuh gerbang, masing-masing dengan pemicu, langkah manual, dan skill opsional:
1. Diskusi dan desain: fitur baru, perubahan perilaku, arsitektur. Manual: gali tujuan, 2 sampai 3 pendekatan dengan trade-off, pengguna memilih, rancangan singkat, persetujuan. Skill: `brainstorming`, lalu `writing-plans`.
2. Debugging: bug atau tes gagal. Manual: reproduksi, kumpulkan bukti, uji hipotesis satu per satu, perbaiki akar masalah. Skill: `systematic-debugging`.
3. TDD: logika yang bisa diuji. Manual: tes gagal dulu, lihat gagal dengan alasan yang benar, kode minimal. Skill: `test-driven-development`.
4. Review keamanan: auth, role, kepemilikan, uang, kuota, upload, socket, deploy. Manual: periksa IDOR, race, kebocoran log, sesuai AGENTS 7 dan 10. Skill: `security-review` atau `requesting-code-review`.
5. UI: halaman dan komponen web. Manual: AGENTS 8, cek 360, 768, 1440. Skill: `ui-ux-pro-max`, `design-taste-frontend`, `unslop`, `dataviz` untuk grafik. Tidak boleh menetapkan palet atau font, itu wewenang Satria (AGENTS 8.3).
6. Verifikasi sebelum klaim selesai, commit, atau PR. Manual: jalankan perintah bagian 6, laporkan hasil nyata. Skill: `verification-before-completion`.
7. Konteks kode: menelusuri arsitektur atau dampak perubahan. Manual: baca `graphify-out/GRAPH_REPORT.md` bila ada, lalu verifikasi di kode sumber. Skill: `graphify`.
Kalimat penutup wajib: agen tanpa skill menjalankan langkah manualnya dan menyebut bahwa skill tidak tersedia. Dilarang mengaku menjalankan skill yang tidak dimuat.

Run: `rtk grep -c "Manual:" AGENTS.md`
Expected: `7`

- [x] **Step 2: Tulis 12.3 Alat opsional**

rtk: jika tersedia, jalankan perintah shell lewat `rtk`. Jika output kosong, janggal, atau bertentangan dengan exit code, ulangi dengan `rtk bypass <perintah>`. Tanpa rtk, jalankan perintah biasa. Graphify: hanya Farros yang membangun dan memperbarui graph (`/graphify . --update`), sebelum PR ke `develop` atau setelah perubahan besar. Anggota lain hanya membaca. Yang di-commit hanya `graph.json` dan `GRAPH_REPORT.md`. Graph bisa basi: selalu verifikasi di kode sumber.

- [x] **Step 3: Commit**

```bash
git add AGENTS.md
git commit -m "docs(agents): add work gates and optional tools"
```

### Task 4: Graph Graphify pertama

**Files:**
- Create: `.graphifyignore`, `graphify-out/graph.json`, `graphify-out/GRAPH_REPORT.md`
- Modify: `.gitignore` (abaikan `graphify-out/*` kecuali `graph.json` dan `GRAPH_REPORT.md`)

- [x] **Step 1: Tulis `.graphifyignore`**

Pola: `.env`, `.env.*`, `**/node_modules/`, `**/dist/`, `**/.next/`, `apps/api/src/generated/`, `pnpm-lock.yaml`, `**/*.tsbuildinfo`, `graphify-out/`, `apps/api/.claude/`, `apps/api/.agents/`, `.git/`. Keterangan: skill NestJS dikecualikan karena bukan bagian proyek.

- [x] **Step 2: Atur `.gitignore`**

Tambah `graphify-out/*`, `!graphify-out/graph.json`, `!graphify-out/GRAPH_REPORT.md`.

- [x] **Step 3: Bangun graph**

Jalankan skill `/graphify .` dari root, mengikuti SKILL.md graphify. Expected: `graphify-out/graph.json` dan `graphify-out/GRAPH_REPORT.md` terbentuk.

- [x] **Step 4: Pastikan tidak ada berkas terlarang yang terindeks**

Run: `grep -cE '"[^"]*(/\.env|/\.env\.local|src/generated/|node_modules/)[^"]*"' graphify-out/graph.json`
Expected: `0`. Path yang berakhiran `.env.example` tidak cocok dengan pola ini dan boleh muncul.

- [x] **Step 5: Pastikan cache tidak ikut**

Run: `git status --short --untracked-files=all graphify-out`
Expected: hanya `graphify-out/graph.json` dan `graphify-out/GRAPH_REPORT.md`.

- [x] **Step 6: Commit**

```bash
git add .graphifyignore .gitignore graphify-out/graph.json graphify-out/GRAPH_REPORT.md
git commit -m "chore: add shared Graphify knowledge graph"
```

### Task 5: Spec, rencana, dan PR

**Files:**
- Add: `docs/superpowers/specs/2026-11-28-agent-workflow-design.md`, `docs/superpowers/plans/2026-11-28-agent-workflow.md`

- [x] **Step 1: Ubah status spec menjadi "Disetujui Farros 28 Nov 2026", centang tugas di rencana ini**

- [x] **Step 2: Commit**

```bash
git add docs/superpowers
git commit -m "docs: add agent workflow design and plan"
```

- [ ] **Step 3: Verifikasi lalu push**

Run: `rtk git status --short` lalu `git push origin dev-eln`
Expected: working tree bersih, kecuali berkas lokal di luar scope. Push berhasil.

- [ ] **Step 4: Buka PR `dev-eln` ke `develop`**

Judul `[1.1] Alur kerja agen: log keputusan, handoff, gerbang kerja, Graphify`. Isi: ringkasan, berkas, pemeriksaan yang dijalankan, reviewer Iqbal dan Satria. Tanpa atribusi AI.
