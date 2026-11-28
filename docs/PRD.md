# LEPAS | Product Requirements Document

**Tim:** Tiga Mahasiswa Melawan Bandar  
**Kompetisi:** TECHCOMFEST 2027 – Web Application | Subtema 3: Smart Lifestyle & Digital Wellbeing  
**Versi:** 1.1 (draft revisi design, WBS dan milestone untuk persetujuan tim) | 28 November 2026  
**Target:** submission 18 Desember 2026, 23.59 WIB | final 27 Januari 2027  
**Nama kerja:** LEPAS (belum disetujui sebagai merek final)

## 1. Ringkasan produk

LEPAS adalah web pendamping pemulihan bagi orang dewasa yang ingin mengurangi atau menghentikan perjudian online. Produk membantu pengguna mengenali kebutuhan, menyusun rencana, menghadapi dorongan berjudi, mencatat perjalanan secara jujur, memperbaiki keuangan dan memperoleh dukungan. KARYA menambahkan kesempatan aktivitas produktif berbayar dari mitra yang sah. LEPAS bukan klinik, bukan pengganti psikolog/psikiater, bukan aplikasi penghasil uang instan, dan bukan alat pemblokiran seluruh perangkat.

**Proposisi nilai:** pengguna tidak hanya diberi edukasi untuk berhenti; ia dapat melakukan tindakan konkret dan meninjau kemajuan dalam satu workspace. Recovery-to-Opportunity Engine menghubungkan skrining, check-in, Jeda, pemulihan finansial dan pengembangan kompetensi. Rekomendasi bersifat transparan, tidak mengklaim diagnosis atau keberhasilan klinis.

### 1.1 Masalah dan bukti

WHO menjelaskan perjudian dapat merugikan kesehatan mental, keuangan, hubungan dan kehidupan sosial [R1]. Analisis PPATK mendokumentasikan dampak sosial judi online di Indonesia [R2]. Studi protokol CBT internet di Indonesia menyoroti hambatan akses bantuan dan kebutuhan adaptasi lokal [R3]; uji klinis intervensi internet lain [R4] mendukung kelayakan pendekatan digital, bukan membuktikan efektivitas LEPAS. Studi GamblingLess [R5] mengeksplorasi bantuan tepat saat dorongan muncul. Bukti insentif khusus perjudian masih terbatas [R6]. Penelitian streak [R7] berasal dari konteks perilaku konsumen, sehingga hanya menjadi pertimbangan UX, bukan bukti klinis. Jangan menggeneralisasi bahwa semua orang berjudi karena uang cepat.

### 1.2 Kesesuaian kompetisi

Subtema 3 dan SDG 3 target 3.4 menjadi fokus utama: kesehatan mental dan digital wellbeing. KARYA mendukung SDG 8 melalui kesempatan kerja produktif; bukan fokus utama pitching. Rulebook Web Application halaman 3 memuat subtema; bobot penyisihan fungsionalitas/kinerja 30%, relevansi/solusi 25%, UI/UX 25%, video demo 20%. Karya harus orisinal, hosted dan dapat diakses, disertai GitHub dan video sesuai ketentuan. Cek ulang jadwal serta syarat panitia sebelum submit. Benchmark Judi Pasti Rugi [R8] digunakan sebagai inspirasi edukasi, dukungan dan pelaporan, bukan sumber untuk menyalin desain/konten.

## 2. Target pengguna dan tujuan

| Aktor | Kebutuhan | Hasil yang ingin dicapai |
|---|---|---|
| Guest dewasa | Mencari bantuan tanpa mengungkap identitas | Edukasi, Jeda dan skrining anonim tanpa akun |
| User dewasa | Rencana pribadi, mengelola dorongan/uang | Check-in, rekomendasi, aktivitas produktif dan bantuan |
| Mitra Karya | Hasil pekerjaan dengan tarif dan kriteria jelas | Menerbitkan pekerjaan terverifikasi, meninjau hasil, membayar |
| Profesional | Membantu sesuai kompetensi dan jadwal | Direktori, booking, koordinasi dengan pengguna terkait |
| Moderator | Menekan spam, promosi judol dan penyalahgunaan | Antrean review dan tindakan yang dapat diaudit |
| Admin | Mengelola konten, mitra, konfigurasi dan operasional | Sistem stabil tanpa akses bebas ke data privat |

Persona ilustratif: Andi, 27 tahun, ingin berhenti, memiliki pendapatan tidak tetap dan utang. Ia mencari bantuan tanpa mengungkap identitas, memilih pemicu, menyusun alokasi uang, check-in, lalu membuka Jeda jika dorongan muncul. Jika sudah siap bekerja ia memilih Karya sesuai keterampilan. Seluruh angka/persona demo merupakan data sintetis.

### 2.1 Sasaran dan indikator keberhasilan

| Indikator | Target uji MVP (usulan, belum hasil) |
|---|---|
| Akses Jeda | Dari beranda/dashboard maksimal 2 tindakan, tanpa login |
| Skrining anonim | Jawaban dan hasil tidak dikirim/disimpan server |
| Check-in | 1 catatan per user/tanggal; koreksi konsisten, hari kosong tidak dianggap bebas judi |
| Karya | Alur klaim → submit → review → konfirmasi pembayaran dapat diperagakan; kuota tidak terlampaui |
| Keuangan | Perhitungan uang rupiah dan kewajiban lulus kasus uji, tanpa transaksi ganda |
| Moderasi | Konten berisi link promosi uji tidak muncul sebelum keputusan moderator |
| Aksesibilitas | Navigasi keyboard, label form, kontras WCAG AA sebagai target, mobile 360px |
| Performa | p95 API baca <500 ms dan mutasi <1 s pada 20 pengguna virtual (target awal); ukur dari region uji dan laporkan hasil |
| UAT | 5 penguji dewasa menggunakan data sintetis; ≥4/5 menyelesaikan alur utama tanpa bantuan |

Pengukuran penggunaan bukan bukti kesembuhan. Jangan mengoptimalkan waktu di aplikasi, jumlah klik, atau retention dengan manipulasi. Uji pengguna rentan hanya dengan prosedur etis dan pendampingan profesional.

## 3. Scope dan release gates

P0 = wajib untuk demo yang koheren; P1 = setelah P0 lulus; P2 = setelah kompetisi. Semua status merupakan rencana, bukan pekerjaan sudah selesai.

| ID | Modul | Prioritas dan batas MVP |
|---|---|---|
| F01 | Kenali Judol | P0 artikel, pencarian, kalkulator; kuis P1 |
| F02 | Ruang Cerita | P0 feed internal text-only, komentar, dukung, laporan, block |
| F03 | Nyala | P0 check-in, kalender, dual streak, milestone |
| F04 | Karya | P0 daftar, klaim, submit, review, pembayaran manual; level P1 |
| F05 | Keuangan | P0 transaksi, utang, tujuan; payday checklist P1 |
| F06 | Konsultasi | P0 direktori bantuan resmi; P1 booking/koordinasi jika mitra valid |
| F07 | Recovery Circles | P1 thread internal; tidak ada grup WhatsApp atau DM antarpengguna |
| F08 | Lapor Judol | P1 formulir privat, deduplikasi, status, rujukan kanal resmi |
| F09 | Skrining | P0 anonim/personal jika instrumen disetujui; jika belum, edukasi dan rujukan tanpa skor klinis |
| F10 | Dashboard | P0 ringkasan, rencana dan tindakan berikutnya |
| F11 | Jeda | P0 alur bantuan berbasis pemicu dan rujukan, tanpa login |
| F12 | Progressive Benefits | P1 pelatihan dan milestone kumulatif, Karya level berbasis kemampuan |
| F13 | Messaging | P1 chat pekerjaan; koordinasi konsultasi jika profesional tersedia |
| F14 | Moderation Center | P0 review, laporan, block, sanksi; wajib sebelum feed publik |
| F00 | Fondasi | P0 auth, consent, role, audit, penghapusan, admin operasional |

Out of scope: dompet internal, escrow, cash reward berdasarkan abstinensi, rewarded ads, spin/loot box, leaderboard, marketplace publik bebas, chatbot psikolog, grup WhatsApp, DM antar-user, native video call, browser blocker, scraping situs judi, pengiriman laporan otomatis pemerintah, integrasi rekening, diagnosis dan treatment klinis. Fitur opsional tidak boleh menunda submission.

**Gate rilis:** jika moderator belum tersedia, feed hanya read-only berisi konten demo atau dinonaktifkan; jika mitra pekerjaan belum terdanai, tampilkan latihan dan direktori secara jujur; jika profesional belum tersedia, hanya rujukan resmi. Demo role/funding/status memakai label SANDBOX jelas dan data terpisah. Tidak ada identitas, transaksi atau riwayat perjudian orang nyata pada demo publik.

## 4. Alur pengalaman pengguna

### 4.1 Alur inti

1. Landing → pilih Kenali Judol, Skrining Anonim atau Jeda. Tidak dipaksa mendaftar.
2. Pengguna yang ingin menyimpan progress melakukan registrasi, verifikasi email, persetujuan versi privasi, konfirmasi usia 18+, memilih nama samaran dan zona waktu.
3. Pengguna memilih alasan berhenti, pemicu dan tindakan dukungan. Skrining personal bersifat opsional; tidak menentukan hak mengakses Karya.
4. Dashboard menampilkan check-in, bantuan langsung, tujuan keuangan dan aktivitas yang relevan. Check-in membentuk kalender dan milestone; data kosong tampil sebagai tidak diketahui.
5. Jika dorongan muncul, Jeda menawarkan langkah dukungan singkat sesuai pemicu; tidak memaksa menyelesaikan pekerjaan saat tertekan. Akses bantuan profesional selalu terlihat.
6. Jika pengguna siap, Karya membantu menemukan pekerjaan sesuai kompetensi; uang yang telah diterima dapat dicatat pada keuangan atas persetujuan.
7. Review mingguan: lihat pemicu yang dilaporkan, pencapaian, kondisi finansial, dan perbarui rencana. Kekambuhan bukan dasar hukuman atau pencabutan upah.

```mermaid
flowchart TD
 A[Landing] --> B[Skrining / Edukasi / Jeda]
 A --> C[Registrasi & consent]
 C --> D[Recovery dashboard]
 D --> E[Check-in & refleksi]
 D --> F[Jeda]
 D --> G[Keuangan]
 D --> H[Karya]
 D --> I[Dukungan]
 E --> D
 F --> D
 H --> J[Pembayaran terkonfirmasi]
 J --> G
 G --> D
```

### 4.2 Navigasi dan akses

Publik: `/`, `/edukasi`, `/skrining`, `/jeda`, `/bantuan`, `/lapor` (P1). User: `/dashboard`, `/check-in`, `/recovery`, `/cerita`, `/karya`, `/karya/saya`, `/keuangan`, `/konsultasi`, `/notifikasi`, `/pengaturan`. Workspace mitra `/partner`, profesional `/professional`, moderator `/moderation`, admin `/admin`. Route Next.js memakai guard UX; akses sesungguhnya diperiksa NestJS. Halaman privat tidak boleh diindeks atau di-cache bersama. Semua menu menampilkan empty, loading, error, dan kondisi fitur belum tersedia.

## 5. Functional requirements dan acceptance criteria

### F00 — Akun dan privasi (P0)

- FR-00.1: guest dapat mengakses materi, bantuan dan skrining anonim; registrasi email, verifikasi, login, logout, reset password melalui Supabase Auth. Akun demo terpisah dari live. Nama publik pseudonim unik; email tidak pernah tampil di feed.
- FR-00.2: persetujuan versi terms/privacy, usia dewasa, preferensi notifikasi dan zona waktu IANA; role operasional hanya melalui verifikasi admin. User dapat mengoreksi data, mengekspor data milik sendiri dan meminta penghapusan akun.
- AC: token invalid/expired ditolak; role tidak dapat diubah melalui profil; user A tidak bisa membaca data user B walaupun mengganti ID; penolakan persetujuan opsional tidak menghalangi bantuan publik.

### F01 — Kenali Judol (P0/P1)

- FR-01.1: artikel berkategori, daftar, filter, search judul, detail sumber, tanggal review dan editor. Draft → reviewed → published → archived. Hanya materi yang disetujui dapat tampil.
- FR-01.2: kalkulator pengeluaran (nominal nonnegatif × frekuensi 0–31), proyeksi bulanan/tahunan berlabel estimasi; tanpa peluang menang, simulasi slot atau tautan judi. Kuis mitos-fakta opsional P1.
- AC: artikel draft tidak bisa diakses publik; kalkulator Rp50.000 × 15 = Rp750.000 per bulan; input invalid ditolak; konten kesehatan ditandai review pending jika belum ditinjau.

### F02/F07 — Ruang Cerita & Recovery Circles (P0/P1)

- FR-02.1: user terverifikasi membuat post teks maksimal 1.000 karakter; komentar 500 karakter; kategori perjalanan, dukungan, pencapaian, produktivitas. Feed kronologis, pagination 20, pseudonim; reaksi dukung unik per user/post, bookmark, edit (review ulang), hapus, block/mute dan report.
- FR-07.1: circle internal (pemulihan, keluarga, keuangan, produktivitas) berisi thread, bukan chat realtime. Admin membuat kategori dan aturan. Tidak ada pencarian akun berdasarkan nomor telepon, DM antaruser, daftar nomor atau WhatsApp group.
- FR-02.2: link eksternal dan kontak ditahan, gambar feed tidak tersedia MVP, konten baru masuk pending review (terutama jika flag); hanya post approved tampil. Pemberitahuan privat, tidak menampilkan pengalaman perjudian orang lain tanpa izin.
- AC: post pending tidak muncul di feed; block menghilangkan konten dan interaksi kedua pihak dari tampilan; edit kembali ke review; moderator tidak dapat membaca jurnal/skrining/keuangan; rate limit dan report abuse diuji. Bila moderator tidak siap, tutup fitur tulis.

### F03 — Nyala (P0)

- FR-03.1: daily check-in: tanggal lokal, status berjudi yes/no/skip, intensitas dorongan opsional 0–10, pemicu opsional, catatan pribadi opsional. Satu catatan per tanggal, koreksi sampai 7 hari kalender (usulan); tanggal masa depan ditolak. Check-in hari ini boleh diperbarui tanpa menambah count.
- FR-03.2: streak check-in menghitung hari berurutan yang punya check-in; streak bebas judi hanya hari `no` berurutan. Hari tidak tercatat/skip memutus kepastian, tidak dianggap berjudi atau bebas judi. Hari ini yang belum selesai tidak langsung memutus streak kemarin; tampilkan label sampai tanggal terakhir.
- FR-03.3: milestone kumulatif 1/7/14/30/60/90 hari check-in; riwayat penghargaan tidak hilang jika kekambuhan. Nyala opsional, tanpa notifikasi memaksa, tanpa hadiah acak atau ranking. Tampilkan hari tercatat, total hari no dan missing terpisah.
- AC: dua request paralel pada hari sama tetap satu row; yes/skip tidak menambah abstinence streak; pengeditan memperbarui dashboard; kalender dan count cocok; tidak ada reward uang dari self-report.

### F04 — Karya (P0, P1 level)

- FR-04.1: mitra terverifikasi menyusun job: judul, deskripsi, kompetensi, kuota, tarif IDR tetap, estimasi waktu, deadline, deliverable, kriteria penerimaan, maksimal revisi, komitmen pembayaran. Admin review pekerjaan dan status pendanaan; draft tidak dipublikasikan. Tanpa deposit, referral berbayar, atau manipulasi review.
- FR-04.2: user melihat detail dan klaim jika masih open/kuota cukup; assignment menyimpan snapshot tarif, ketentuan dan deadline. Kuota atomik; satu assignment aktif per user/job, tidak ada akses profil kesehatan mitra. Klaim gratis dan tidak bergantung pada streak/skrining.
- FR-04.3: workspace instruksi, submission file privat/teks, review, revisi terbatas, approval atau sengketa. Mitra mengunggah bukti pembayaran langsung; pekerja mengonfirmasi penerimaan atau dispute. `Paid` bukan saldo platform, tidak ada withdrawal. Rencana SLA: review 2 hari, bayar 3 hari setelah approval (usulan, wajib disepakati mitra).
- FR-04.4: setelah pembayaran diterima, user dapat mencatat pendapatan satu kali ke keuangan. Portofolio hanya atas persetujuan dan tidak mengungkap riwayat judi.
- Contoh hipotetis: 20 deskripsi produk Rp20.000, video edukasi Rp50.000; tarif harus ditinjau sesuai waktu/beban, dana dan kesepakatan. Video tidak mewajibkan pengakuan pribadi atau tampilan perjudian.
- AC: dua klaim slot terakhir hanya satu sukses; tarif snapshot tidak berubah; user tidak dapat approve sendiri; revisi melebihi batas ditolak; bukti bukan otomatis paid; pembayaran terkonfirmasi tidak hilang saat kekambuhan; tugas belum didanai tampil sebagai latihan/demo bukan kerja berbayar.

### F05 — Financial Recovery (P0/P1)

- FR-05.1: transaksi manual income/expense, kategori, nominal IDR integer, tanggal, catatan opsional. Ringkasan periode dan kategori. Koreksi/void menyimpan jejak tanpa menggandakan total. Pengeluaran perjudian optional; nilai privat.
- FR-05.2: utang per kreditur alias, saldo, bunga/biaya bila diketahui, jatuh tempo, pembayaran. Rencana pelunasan memakai pendapatan dikurangi kebutuhan pokok, cadangan, dan kewajiban; jika tidak cukup tampilkan kekurangan, bukan rekomendasi pinjaman atau perjudian. MVP estimasi pokok tanpa bunga hanya jika jelas dilabeli; utang berbunga tidak diproyeksikan akurat tanpa data.
- FR-05.3: tujuan dana aktual yang dialokasikan, target dan progress; tidak dianggap saldo bank. Payday plan P1: tanggal gajian, kategori alokasi, checklist konfirmasi, notifikasi opt-in. Tidak ada transfer otomatis.
- AC: Rp6 juta / Rp750 ribu = 8 bulan tanpa bunga; pembayaran tidak boleh melebihi saldo kewajiban tercatat; retry impor Karya tidak duplikat; pengeluaran tidak boleh negatif; anggaran defisit tampil jujur; estimasi vs aktual dipisah.

### F06 — Bantuan dan konsultasi (P0 rujukan / P1 booking)

- FR-06.1: direktori rujukan publik terverifikasi, kategori psikolog/psikiater/konselor sesuai kewenangan; Healing119 sebagai dukungan krisis, bukan klinik judi [R9]. Tampilkan jam/ketersediaan yang diperiksa, bukan janji 24/7.
- FR-06.2: hanya profesional dengan kualifikasi, izin/kewenangan relevan dan persetujuan operasional dapat menerima booking. Buat slot waktu, user request, profesional confirm/reject, reschedule melalui transaksi atomik, cancel/no-show/complete. Tautan sesi eksternal resmi, tanpa video native atau pembayaran konsultasi di MVP.
- FR-06.3: formulir awal opsional, koordinasi administratif appointment-bound. Chat klinis live hanya setelah penilaian privasi, persetujuan profesional dan prosedur retensi klinis yang sesuai; default disabled. Tidak ada diagnosis otomatis.
- AC: satu slot tidak double-book; slot lampau ditolak; hanya peserta terkait melihat jadwal; moderator tidak dapat membaca percakapan konsultasi; fallback rujukan jika mitra belum tersedia.

### F08 — Lapor Judol (P1)

- FR-08.1: guest/user dapat menyiapkan laporan situs, akun, konten atau rekening yang diduga terkait. Input target sebagai teks tidak klik, platform, waktu pengamatan, deskripsi, bukti opsional (privat). Tidak meminta pengguna mengunjungi situs judi. Sistem tidak fetch URL target (mencegah SSRF dan paparan).
- FR-08.2: normalisasi target untuk deduplikasi internal; moderator cek kelengkapan, bukan menyatakan bersalah. Buat ringkasan aman dan tautan kanal resmi AduanKonten/CekRekening [R10]; status submitted/review/ready/forwarded/external_update hanya berdasarkan bukti. Guest menerima kode acak yang tidak dapat ditebak jika tracking diaktifkan; tidak ada daftar URL publik.
- AC: target tidak menjadi hyperlink; bukti akses terbatas; laporan duplikat tidak mengungkap pelapor lain; status diblokir tidak dibuat tanpa konfirmasi resmi; tidak ada reward per laporan.

### F09 — Kenali Diri (P0 bersyarat)

- FR-09.1: skrining anonim client-side, tidak mengirim jawaban/hasil ke API, analytics atau session replay. Instrumen, terjemahan, izin penggunaan, skor dan interpretasi harus diverifikasi profesional. Kandidat SOGS Indonesia [R11] atau PGSI; tidak menggabungkan pertanyaan/bobot secara sembarang.
- FR-09.2: user dapat memilih menyimpan hasil/instrumen versi dan persetujuan; jawaban detail tidak disimpan kecuali benar-benar diperlukan. Hasil berupa indikasi dan saran mencari bantuan, tidak diagnosis atau izin berjudi.
- AC: fixture scoring sesuai instrumen yang disahkan; network inspection memastikan anonim tidak keluar browser; bila approval belum ada, halaman menawarkan refleksi non-skoring dengan label jelas, bukan tes klinis.

### F10 — Recovery Dashboard (P0)

- FR-10.1: ringkasan check-in, streak, hari no/unknown, pola pemicu dari self-report (min 7 catatan untuk ringkasan pola, usulan), pendapatan Karya terkonfirmasi, tujuan dana aktual, jadwal dan pekerjaan aktif. Angka dihitung dari sumber otoritatif.
- FR-10.2: urutkan tindakan: bantuan segera selalu tersedia, check-in opsional, evaluasi kekambuhan, rencana keuangan, pekerjaan aktif, bantuan terjadwal. Jelaskan alasan setiap rekomendasi; jangan memberi skor risiko klinis. Tidak ada data cukup = empty state.
- AC: perubahan data muncul setelah refresh/invalidation; tidak ada double count; tanggal dan periode konsisten; semua saran dapat diabaikan.

### F11 — Jeda (P0)

- FR-11.1: akses publik satu/dua sentuhan; pilih pemicu (tekanan uang/utang, stres, bosan, ajakan, lainnya), intensitas opsional, lihat tindakan singkat, pilih dukungan, evaluasi opsional. Rule template berversi dan direview. Rujukan bantuan profesional/krisis selalu tersedia tanpa skor.
- FR-11.2: user login dapat menyimpan sesi atas persetujuan; guest lokal saja. Tidak ada AI, countdown wajib, diagnosis atau klaim kondisi aman. Karya hanya ditawarkan saat user memilih siap, bukan otomatis di tengah dorongan tinggi.
- AC: setiap pemicu menghasilkan langkah relevan; skip masih dapat bantuan; tidak menyimpan guest session; bila distress berat, tampilkan rujukan segera; tidak ada janji monitoring real-time.

### F12 — Progressive Benefits (P1)

- FR-12.1: milestone check-in kumulatif membuka rekomendasi pelatihan, penanda pencapaian, mentor jika tersedia. Manfaat dasar dan pekerjaan tidak terkunci berdasarkan abstinensi. Penghargaan permanen dan deterministik; user dapat menyembunyikan streak.
- FR-12.2: Karya level dihitung berdasarkan kompetensi terverifikasi (latihan/portofolio/hasil kerja); pengguna berpengalaman dapat langsung mengikuti verifikasi. Tarif mengikuti scope pekerjaan, bukan level kesehatan. Sponsor P2 jika pendanaan dan review tersedia; bantuan kebutuhan pokok tidak dicabut karena kekambuhan.
- AC: kekambuhan tidak mengurangi level kerja/hak upah; hanya kompetensi yang menentukan eligibility; tidak ada saldo poin yang dicairkan.

### F13 — Context-based Messaging (P1)

- FR-13.1: satu conversation per assignment; chat mitra terkait dan pekerja saja, koordinasi pekerjaan, pesan persisten, history cursor, read receipt sederhana. Setelah paid/cancelled, read-only kecuali sengketa aktif. Tidak ada discovery akun atau DM umum.
- FR-13.2: conversation konsultasi hanya per appointment confirmed dan hanya koordinasi administratif; live clinical chat ditunda sampai gate privasi dan profesional terpenuhi. Support ticket untuk moderator, bukan inbox user bebas. Text-only MVP, file submission melalui workspace.
- AC: REST menyimpan pesan sebelum broadcast; reconnect mendapatkan pesan yang terlewat; user luar conversation mendapat 404/403; sesi berakhir membatasi pengiriman; pesan sensitif tidak masuk log atau event global.

### F14 — Moderation Center (P0)

- FR-14.1: queue post/comment/report, normalisasi Unicode dan spasi, filter URL/kontak/indikasi spam, pemeriksaan manual. Tolak link promosi dan penawaran deposit; jangan ban otomatis karena kata kunci pengalaman pemulihan. Karya chat dapat dilaporkan; konsultasi tidak masuk queue sosial umum.
- FR-14.2: approve/hold/reject/remove dengan reason, warning, suspend yang bisa ditinjau; user dapat melapor/ajukan banding via tiket. Moderator akses hanya konten yang diperlukan. Audit tanpa isi kesehatan/keuangan privat.
- AC: link uji disamarkan/ditahan; tindakan moderator tercatat; banned user tidak dapat menulis; abuse report tidak mengekspos pelapor; fitur sosial disabled jika tidak ada petugas moderasi.

## 6. Non-functional requirements (NFR)

| ID | Requirement | Verifikasi |
|---|---|---|
| NFR-01 | TLS HTTPS/WSS; auth + role + ownership di backend | Uji 401/403/IDOR, socket room |
| NFR-02 | Data kesehatan/keuangan privat, minimisasi, enkripsi field sensitif dan private storage | Uji akses silang, log redaction, signed URL |
| NFR-03 | Idempotensi dan transaksi atomik untuk kuota, check-in, slot, pembayaran | Integration/concurrency test |
| NFR-04 | Target p95 baca <500 ms, mutasi <1 s untuk 20 VU; error <1% | k6/Artillery, laporkan hasil dan kondisi |
| NFR-05 | Mobile-first 360px, keyboard, focus, kontras, reduced motion, bahasa sederhana | QA Figma + Playwright + manual |
| NFR-06 | Tidak ada secret di repo/client bundle; env dev/prod berbeda | CI secret scan, review config |
| NFR-07 | Backup terenkripsi dan restore drill data sintetis, rollback image | Runbook Satria, bukti restore |
| NFR-08 | Moderasi aktif; fallback bantuan tetap tersedia saat API gagal | UAT outage dan feature flag |
| NFR-09 | Tidak ada analytics yang merekam jawaban kesehatan, konten pesan, target laporan | Network/log review |
| NFR-10 | Format Indonesia, WIB default, nominal IDR tanpa floating-point | Boundary test tanggal/angka |

## 7. Pembagian tanggung jawab dan workflow tim

| Anggota | Primary / secondary | Deliverable utama |
|---|---|---|
| Farros | Project Lead & Backend Engineer | Scope/decision log, TDD, NestJS, Prisma, auth, authorization, domain service, API contract, backend test, security review |
| Iqbal | Frontend Engineer | Next.js, design implementation, forms, integration, charts, Socket.IO client, responsive dan E2E |
| Satria | UI/UX Designer & DevOps | User flow, Figma, design system/copy, materi dan riset, Vercel/DEPA/Caddy/GHCR/CI, DNS, monitoring, backup/rollback, QA dan demo video |

Farros accountable untuk scope, keamanan, schema dan rilis; Satria PIC deployment, Farros reviewer backend/security, Iqbal reviewer frontend. Satria membuat desain core lebih dahulu (landing, screening, Jeda, check-in, dashboard, Karya, finance), lalu mengalihkan kapasitas ke QA/DevOps. Iqbal bisa membuat komponen dari kontrak API/mock typed fixture tanpa menunggu backend. Semua anggota menulis acceptance criteria dan menguji hasil masing-masing.

### 7.1 Scrumban dan Git

Backlog → Ready → In Progress → Review → Testing → Done. Task harus memiliki ID WBS, FR/section TDD, PIC, estimasi jam, dependensi, AC, bukti PR/test. WIP maksimal 2 task aktif per orang. `main` = production protected, `develop` = integrasi, `feature/<id>-slug` = perubahan kecil. PR minimal satu reviewer selain author; CI hijau; perubahan schema/auth/payment/chat perlu review Farros. Merge ke main setelah smoke test dan persetujuan rilis. Tidak push secret; hanya data seed fiktif. Stand-up 10 menit, review mingguan, scope change dicatat beserta dampak.

Definition of Ready: desain/flow atau contract ada, acceptance criteria jelas, dependency dan akses tersedia. Definition of Done: kode reviewed, lint/typecheck/test lulus, validasi dan permission backend, mobile/error state, bukti uji, docs/migration update, tidak ada PII di log, deployment staging terverifikasi.

### 7.2 Milestone rencana

| Periode | Target |
|---|---|
| M1 – 4 Des | Scope, logo, tokens, design system, kontrak API, monorepo, auth, staging health check |
| M2 – 9 Des | Edukasi, Jeda, check-in, screening gate, dashboard, feed dan moderasi dasar |
| M3 – 13 Des | Karya dan keuangan, integrasi dan uji race condition |
| M4 – 15 Des | P0 hardening, security, UAT, backup/restore; P1 hanya jika P0 lulus |
| M5 – 18 Des | Demo, final approval, repository/hosting/video, submit sebelum 23.59 WIB |
| 19 Des–27 Jan | Jaga uptime, perbaikan sesuai aturan panitia, persiapan final |

Jadwal menggunakan 21 hari kalender berturut-turut termasuk Sabtu dan Minggu. Estimasi jam per anggota perlu dikonfirmasi; detail per PIC dan gate tersedia pada §10.8 serta tab Milestone dan Jobdesk Detail. Rincian dependensi dan estimasi ada di WBS. Jangan membangun P1 sebelum core stabil. Tidak ada klaim pekerjaan telah berjalan.

## 8. Risiko, keputusan terbuka dan kesiapan rilis

| Risiko / keputusan | Mitigasi / owner |
|---|---|
| Nama final dan domain belum disetujui | LEPAS working title, Satria cek merek/domain |
| Instrumen/isi intervensi belum disahkan | Farros + Satria cari reviewer; fallback tanpa skor |
| Mitra dan sumber upah belum tersedia | Karya sandbox terpisah atau latihan/direktori; tidak menjanjikan uang |
| Profesional belum diverifikasi | Direktori bantuan resmi saja; booking/clinical chat disabled |
| Penyalahgunaan feed/chat | No DM, text-only, review, block, rate limit, petugas dan tombol pause |
| Data sensitif bocor | Minimalisasi, private bucket, encryption, server authorization, retensi dan audit |
| Deadline/kapasitas | P0 gate, potong P1, feature flags; jangan menurunkan keamanan |
| VPS 2 GB dan Supabase free | Build image di CI, monitor RAM/disk, load test, backup dan cadangan saldo |
| Vercel Hobby dan kerja kolaboratif/komersial | Verifikasi eligibility, repo deployment dan syarat; fallback frontend pada layanan sesuai paket |

### 8.1 Kesiapan submission dan demo

Demo 90 detik: guest akses Jeda → check-in dengan streak → dashboard dan rekomendasi → klaim pekerjaan contoh terdanai di sandbox → review/pembayaran simulasi berlabel → pendapatan dicatat sekali → rencana utang → konten promosi sintetis tertahan moderator. Jangan membuka situs judi atau memakai data nyata. Bukti demo mencakup health check, UAT dan hasil pengujian. Periksa rulebook untuk format video, repo publik/private sesuai aturan dan akses juri; jangan upload secret. Target submit lebih awal dari batas.

## 9. Referensi dan status bukti

- R1 WHO, Gambling: https://www.who.int/news-room/fact-sheets/detail/gambling
- R2 PPATK, Analisis Strategis Dampak Sosial Judi Online: https://www.ppatk.go.id/publikasi/read/287/analisis-strategis---dampak-sosial-judi-online.html
- R3 Internet-based CBT for gambling disorder in Indonesia, protokol: https://doi.org/10.12688/f1000research.151009.2
- R4 JAMA Network Open, self-guided internet-based intervention (RCT): https://doi.org/10.1001/jamanetworkopen.2024.17282
- R5 GamblingLess: Curb Your Urge, studi kelayakan: https://doi.org/10.2196/25786
- R6 Contingency Management for Harmful Gambling, studi kasus: https://doi.org/10.1016/j.psycr.2024.100227
- R7 On or Off Track: How (Broken) Streaks Affect Consumer Decisions: https://doi.org/10.1093/jcr/ucac029
- R8 Benchmark: https://judipastirugi.com/
- R9 NICE NG248: https://www.nice.org.uk/guidance/ng248/chapter/recommendations ; Healing119: https://healing119.id/
- R10 Kanal resmi: https://aduankonten.id/ dan https://cekrekening.id/
- R11 Validasi SOGS Indonesia: https://pmc.ncbi.nlm.nih.gov/articles/PMC12223672/
- R12 SDG 3: https://sdgs.un.org/goals/goal3 ; UU 27/2022: https://peraturan.bpk.go.id/Details/229798/uu-no-27-tahun-2022
- R13 General Rulebook dan Rulebook Web Application TECHCOMFEST 2027 (dokumen peserta).

Referensi kesehatan dan kebijakan harus diperiksa kembali saat materi disusun; daftar ini meneruskan dasar riset sebelumnya, bukan validasi klinis terhadap produk. Dokumen ini untuk kompetisi/prototipe dan bukan izin operasional layanan kesehatan atau penyimpanan data kesehatan nyata.

## 10. Design brief & visual direction

**Owner:** Satria (UI/UX & DevOps). Reviewer: Farros (product, privacy, scope) dan Iqbal (feasibility, frontend). **Status:** usulan v1.1, belum merupakan desain Figma final. Nama LEPAS, logo, dan token dapat disesuaikan setelah review; perubahan harus tercatat sebelum handoff.

### 10.1 Arah visual: Grounded Wellbeing

Konsep yang direkomendasikan adalah editorial wellness dengan struktur dashboard produktif: hangat, tenang, dewasa, tidak menyerupai situs judi ataupun aplikasi penghasil uang. Gunakan whitespace, hierarki teks tegas, satu CTA primer per area, ilustrasi flat organik yang orisinal, dan kartu yang fungsional. Jangan menggunakan pola dashboard penuh gradien, glassmorphism berlebihan, efek neon, maskot kasino, koin berjatuhan, animasi jackpot, atau efek suara kemenangan. Nuansa kompetisi teknologi tidak perlu dijadikan tema bawah laut pada seluruh produk.

Satria menyiapkan dua alternatif moodboard: (A) calm editorial, hijau hutan dan krem; (B) modern civic service, navy dan putih dengan accent hangat. Tim memilih satu arah berdasarkan keterbacaan, kepercayaan, konsistensi, dan waktu implementasi. Rekomendasi baseline adalah A. Jangan mengubah font dan palet per modul tanpa alasan.

### 10.2 Referensi desain (benchmark, bukan template)

| Referensi yang dapat dibuka | Pola yang dipelajari | Adaptasi LEPAS |
|---|---|---|
| [Judi Pasti Rugi](https://judipastirugi.com/) | Struktur edukasi, bantuan, cerita, upskilling, pelaporan | Landing dan navigasi bantuan; jangan salin branding, cerita pengguna, atau copy |
| [Headspace](https://www.headspace.com/) | Pengelompokan layanan wellbeing dan konten bantuan | Moodboard untuk bahasa visual suportif, ilustrasi dan hierarki Jeda; bukan layanan terapi yang sama |
| [GOV.UK Question Pages](https://design-system.service.gov.uk/patterns/question-pages/) | Form satu fokus pertanyaan, hint dan label yang jelas | Skrining, consent dan check-in yang mudah dibaca; tidak menyalin identitas pemerintah |
| [shadcn/ui Dashboard](https://ui.shadcn.com/examples/dashboard) | Sidebar, kartu data, chart, tabel | Struktur dashboard/admin dan komponen dasar; desain/layout akhir wajib orisinal |
| [Linear UI redesign](https://linear.app/now/how-we-redesigned-the-linear-ui) | Hierarki navigasi, tata letak workspace, status | Karya worker/partner dan moderation queue; hindari kepadatan berlebihan pada mobile |
| [YNAB Method](https://www.ynab.com/guide/foundations-the-ynab-method) | Alokasi uang berbasis tujuan dan kategori | Keuangan, goals, payday plan; bedakan angka aktual dan estimasi |

Moodboard wajib memuat screenshot atau tautan bertanggal, anotasi pola yang dipilih/ditolak, dan eksplorasi orisinal. Tidak mengambil logo, ilustrasi, teks, atau halaman utuh dari referensi. Cek ketentuan lisensi aset. Rujukan di atas adalah inspirasi pola UI, bukan bukti klinis maupun izin menggunakan desain mereka.

### 10.3 Brand identity dan aset wajib

| Aset | Spesifikasi output | Definition of Done |
|---|---|---|
| Logo | 2–3 konsep wordmark + logomark. Eksplorasi bentuk jalan terbuka, putusnya rantai, atau tumbuh kembali secara abstrak; hindari simbol slot, kartu, uang dan logo rumah sakit palsu. | Pilih 1 bersama tim. Logo vektor SVG, PNG transparan (512/1024), versi mono, light/dark, lockup horizontal dan ikon persegi; clear space dan ukuran minimal terdokumentasi. |
| Favicon / app icon | SVG favicon dan PNG 32/192/512; ikon sederhana | Terbaca 16–32px, tidak bergantung teks kecil; nama/manifest sinkron. |
| Warna | Semantic tokens, light theme prioritas | Hex, fungsi, kombinasi foreground/background, contrast check; warna bukan satu-satunya sinyal. |
| Font | Plus Jakarta Sans untuk heading, Inter untuk body/UI (usulan), fallback system sans; simpan sumber lisensi | 400/500/600/700, cek bahasa Indonesia dan angka IDR; jangan menambah font dekoratif. |
| Icon | Lucide outline sebagai baseline, stroke konsisten | 16/20/24px; ikon pada tombol tanpa teks punya accessible label. |
| Ilustrasi | 2–3 ilustrasi original: hero, empty state dan dukungan | SVG/PNG/WebP terkompresi, tanpa stereotip atau foto orang tanpa izin; alt text jika informatif. |
| Media dan copy | Hero, OG 1200×630, thumbnail video, artikel cover, empty/error/support microcopy | Asset registry (nama file, sumber, lisensi, owner), tidak ada data kesehatan pribadi. |

### 10.4 Design tokens (baseline untuk diputuskan tim)

| Token | Nilai | Fungsi |
|---|---|---|
| Primary | `#24564B` | CTA primer, active navigation; teks putih |
| Ink | `#17352F` | Heading dan body utama |
| Background | `#F7F6F0` | Canvas hangat |
| Surface | `#FFFFFF` | Card, dialog, input |
| Muted text | `#52665E` | Keterangan dan metadata |
| Border | `#D6E0D9` | Pemisah, bukan satu-satunya indikator fokus |
| Accent | `#A56528` | Penanda pencapaian atau informasi hangat; bukan tombol uang |
| Success / warning | `#166534` / `#925A17` | Konfirmasi dan perhatian, disertai label |
| Error / info | `#B42318` / `#1D4ED8` | Error yang dapat dipulihkan dan informasi |

Kombinasi awal: putih pada primary 8,37:1; ink pada background 12,22:1; muted pada background 5,67:1; putih pada accent 4,67:1. Rasio dihitung untuk warna solid. Uji ulang seluruh state terhadap WCAG AA; garis fokus harus terlihat. Jangan gunakan merah untuk menghukum relapse, atau warna hijau sebagai bukti sembuh.

Typography: H1 landing 40–48/48–56 px (desktop), 32/40 px (mobile); H2 32/40, H3 24/32, title card 20/28, body 16/24, label 14/20, caption 12/18 hanya metadata. Gunakan tabular numerals untuk nilai rupiah. Spacing 4px base, 8/12/16/24/32/48/64. Radius input 8px, card 12px, dialog 16px. Desktop max content 1200px, grid 12 kolom/gap 24; tablet 8/gap 16; mobile 4/gap 16, padding 16. Frame wajib 360/390px mobile dan 1440px desktop; tablet 768px diperiksa. Target area sentuh utama 44×44px, focus ring jelas, reduced motion. Light theme P0; dark mode P2 jika ada waktu.

### 10.5 Screen inventory dan handoff

Setiap paket punya frame desktop/mobile, alur interaksi, loading/empty/error/success/disabled state sesuai kebutuhan, dan tautan Figma di Jobdesk Detail. Iqbal tidak perlu menunggu semua halaman selesai; Satria menyerahkan paket bertahap dan Farros menyediakan API contract serta fixture sintetis. Handoff awal auth dan shell dapat berupa low-fi + tokens; high-fi berikutnya dipakai untuk design QA.

| Paket / tenggat handoff | Halaman dan komponen wajib | State kritis |
|---|---|---|
| 1.3–1.4 / 1–2 Des | Navigation shell, logo, tokens, auth wireframe, UI kit | Mobile menu, role nav, focus/loading/error |
| 2.11.1–2 / 2 Des | Landing, artikel list/detail, kalkulator, bantuan, login/register/reset, consent/profile | Tanpa login, no-result, invalid input, unverified, 18+ |
| 2.11.3–4 / 3 Des | Skrining anonim/personal, Jeda | No-score fallback, skip/back, trigger/action, rujukan, API offline |
| 2.11.5–6 / 4 Des | Nyala, kalender, dual streak, dashboard, settings | Unknown, relapse, opt-out, empty data, next action |
| 3.5.1–2 / 4–5 Des | Ruang Cerita, thread, composer, moderation, admin | Pending, rejected, report/block, read-only, reason/flags |
| 3.5.3–5 / 5–6 Des | Karya list/detail, claim, worker workspace, partner job editor/review | Quota full, sandbox, submit/revise/dispute, payment proof vs paid |
| 3.5.6–7 / 6 Des | Keuangan, transaksi, utang, goals, Karya import | Actual/estimated, deficit, empty/error, import consent |
| 5.13 / 10–12 Des (P1) | Skill level, benefit, payday, scoped chat, booking, circles, report | Eligible/ineligible, unavailable, private room, official channel, no clinical chat |

### 10.6 Contoh struktur tampilan (wireframe konseptual)

Contoh ini bukan mockup final atau template siap pakai. Satria wajib membuat komposisi Figma sendiri. Data dan kalimat contoh bersifat sintetis.

**A. Landing / public.** Header logo LEPAS, Kenali Judol, Cara Kerja, Bantuan, Masuk. CTA utama “Butuh Jeda sekarang” tetap mudah ditemukan. Hero headline berfokus pada langkah pemulihan, bukan menakut-nakuti.

| Area desktop | Konten |
|---|---|
| Hero kiri (7/12) | “Mulai kembali, satu langkah setiap hari.” Subcopy singkat, CTA Jeda dan tautan skrining anonim. |
| Hero kanan (5/12) | Ilustrasi original dengan jalan terbuka/pertumbuhan. Bukan grafis uang, kasino atau screenshot perjudian. |
| Section 2 | Tiga langkah: kenali diri, bangun rutinitas, pulihkan keuangan dan produktivitas. |
| Section 3 | Card edukasi, bantuan resmi, FAQ, footer dengan privasi. |

**B. Dashboard / recovery.** Sidebar desktop: Beranda, Nyala, Ruang Cerita, Karya, Keuangan, Bantuan. Mobile: bottom nav maksimal empat tujuan utama dan “Lainnya”; tombol Jeda selalu mudah dicapai, bukan modal yang menghalangi.

| Grid utama | Isi contoh |
|---|---|
| 8/12 | “Langkah hari ini” + check-in; CTA “Saya butuh Jeda” di samping/di bawah pada mobile |
| 4/12 | Check-in streak 7 hari; catatan “berdasarkan laporan Anda”; link kalender, opsi sembunyikan |
| 8/12 | Tren dorongan dan tanggal tercatat; data kosong = belum ada catatan, bukan nol |
| 4/12 | Target keuangan dan pekerjaan aktif, tanpa saldo dompet atau grafik profit palsu |

**C. Karya workspace.** Gunakan header status dan tarif tetap, tab Instruksi/Hasil/Diskusi jika P1 aktif. Worker melihat submit/revisi dan konfirmasi pembayaran; partner melihat review dan bukti. Tidak ada data kesehatan pekerja. Konflik kuota, status pembayaran belum dikonfirmasi dan akses ditolak memiliki pesan jelas.

| Area | Isi contoh |
|---|---|
| Header | “Deskripsi 20 produk” | 
| Informasi | Rp20.000 (contoh), estimasi waktu, deadline, kriteria, label SANDBOX jika demo |
| Proses | Klaim → Kerjakan → Kirim hasil → Review → Konfirmasi pembayaran |
| Panel utama | Instruksi, versi hasil, alasan revisi, tombol submit; tombol aksi mengikuti status |
| Panel bantuan | Panduan sengketa dan larangan deposit; chat hanya sesuai assignment jika aktif |

### 10.7 Definition of Design Ready / Done

- Ready: tujuan modul, role, FR/AC, flow, data/field, permission dan batas P0/P1 disepakati; referensi dan aset tercatat.
- Done: frame bernama dan terhubung ke prototype; komponen Auto Layout/variants; mobile/desktop; state matrix; copy, tokens, icon, asset export, accessible labels dan redlines; link bukti di WBS; Iqbal menyetujui feasibility dan Farros mengecek safety/privacy.
- Figma organization: `00 Cover & changelog`, `01 Research & moodboard`, `02 Foundations`, `03 Components`, `04 Public & Auth`, `05 Recovery`, `06 Community & Admin`, `07 Karya`, `08 Finance`, `09 P1 (conditional)`, `10 QA & Handoff`. Frame naming `F03 / Check-in / Mobile / Default`.
- Asset delivery ke repository: `apps/web/public/brand/`, `apps/web/public/illustrations/`; `docs/design/ASSETS.md` untuk sumber/lisensi; `docs/design/tokens.md` untuk nilai approved. Jangan commit file Figma rahasia atau aset berlisensi tidak jelas.
- QA: bandingkan staging dengan Figma pada 360/768/1440, cek keyboard, contrast, focus, form errors, long text, empty/loading, network failure dan reduced motion. Tulis defect dengan URL, screenshot, expected/actual, severity, PIC, dan retest.

### 10.8 Pembagian milestone per anggota

| Milestone | Farros | Iqbal | Satria |
|---|---|---|---|
| M1 / 4 Des | Monorepo, schema dev, auth/guards, kontrak awal | Shell, auth/consent, mock API | Moodboard, logo, tokens, Figma library, VPS, CI/staging |
| M2 / 9 Des | Recovery/screening/Jeda/edukasi, feed/moderation | Public, Nyala, dashboard, feed/moderation | Hi-fi recovery/public dan handoff, clinical copy/fallback |
| M3 / 13 Des | Karya dan finance, atomic claim/payment/import | Worker/partner dan finance flow | Hi-fi sosial/Karya/finance/admin, partner gate, QA dan fixture |
| M4 / 15 Des | Security/concurrency/load test, P1 gated | E2E dan error fixes | UAT/accessibility, restore/rollback, optional design jika mampu |
| M5 / 18 Des | Approval, README dan submit | Production smoke dan incognito review | Deploy, DNS/SSL, demo video, monitoring/runbook |

WBS memuat 67 task parent, 104 deliverable detail (Farros 32, Iqbal 27, Satria 45), dan 32 kebutuhan/gate. Estimasi revisi: P0 327 jam, P1 61 jam, total 388 jam. Farros P0 109/P1 28; Iqbal P0 93/P1 21; Satria P0 125/P1 12. Jam detail tidak dijumlahkan lagi. Seluruh 21 hari kalender tersedia untuk perencanaan, bukan asumsi bahwa semua anggota harus bekerja setiap jam. Angka adalah estimasi awal, bukan komitmen. Jika beban tidak realistis, gunakan component library dan state matrix, serahkan desain per paket, potong P1 dan/atau alihkan QA ringan; jangan menghilangkan safety/authorization. Update status deliverable di Jobdesk Detail dan status parent di WBS setelah semua output dan bukti review selesai.
