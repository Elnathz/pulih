# Pulih: Product Requirements Document

| | |
|---|---|
| Tim | Tiga Mahasiswa Melawan Bandar |
| Kompetisi | TECHCOMFEST 2027, Web Application, Subtema 3 Smart Lifestyle dan Digital Wellbeing |
| Versi | 1.2, draft untuk persetujuan tim, 28 November 2026 |
| Target | Submission 18 Desember 2026 pukul 23.59 WIB, final 27 Januari 2027 |
| Nama produk | Pulih (nama kerja, belum disetujui sebagai merek final) |

Semua status di dokumen ini adalah rencana, bukan pekerjaan yang sudah selesai. Dokumen pendamping: TDD.md untuk desain teknis, SETUP.md untuk panduan pengembangan, AGENTS.md untuk aturan coding agent, UI-UX-Brief.md untuk panduan desain, Rulebook-WebApp.md dan Rulebook-General.md untuk aturan lomba, dan WBS di Google Sheets untuk jadwal.

## Daftar isi

1. Ringkasan produk
2. Pengguna dan sasaran
3. Ruang lingkup dan gate rilis
4. Alur pengalaman pengguna
5. Kebutuhan fungsional per modul
6. Kebutuhan nonfungsional
7. Tim dan cara kerja
8. Risiko dan kesiapan submission
9. Referensi
10. Arah desain

## 1. Ringkasan produk

Pulih adalah web pendamping pemulihan bagi orang dewasa yang ingin mengurangi atau berhenti dari judi online. Pengguna bisa mengenali kebutuhannya, menyusun rencana, menghadapi dorongan berjudi, mencatat perjalanan secara jujur, membenahi keuangan, dan mencari dukungan. Fitur Karya menambah kesempatan kerja berbayar dari mitra yang sah.

Pulih bukan klinik, bukan pengganti psikolog atau psikiater, bukan aplikasi penghasil uang instan, dan bukan pemblokir seluruh perangkat.

Nilai utamanya: pengguna tidak hanya diberi edukasi untuk berhenti. Ia bisa melakukan tindakan konkret dan melihat kemajuannya di satu tempat. Recovery-to-Opportunity Engine menghubungkan skrining, check-in, Jeda, pemulihan keuangan, dan pengembangan kompetensi. Rekomendasi bersifat transparan dan tidak mengklaim diagnosis maupun keberhasilan klinis.

### 1.1 Masalah dan bukti

- WHO menjelaskan bahwa perjudian dapat merugikan kesehatan mental, keuangan, hubungan, dan kehidupan sosial [R1].
- Analisis PPATK mendokumentasikan dampak sosial judi online di Indonesia [R2].
- Protokol studi CBT berbasis internet di Indonesia menyoroti hambatan akses bantuan dan kebutuhan adaptasi lokal [R3].
- Uji klinis intervensi internet lain [R4] mendukung kelayakan pendekatan digital, tetapi tidak membuktikan efektivitas Pulih.
- Studi GamblingLess [R5] mengeksplorasi bantuan tepat saat dorongan muncul.
- Bukti insentif khusus perjudian masih terbatas [R6].
- Penelitian streak [R7] berasal dari konteks perilaku konsumen, jadi hanya menjadi pertimbangan UX dan bukan bukti klinis.

Jangan menggeneralisasi bahwa semua orang berjudi karena ingin uang cepat.

### 1.2 Kesesuaian dengan kompetisi

- Fokus utama adalah Subtema 3 dan SDG 3 target 3.4 (kesehatan mental dan digital wellbeing). Karya mendukung SDG 8, tetapi bukan fokus utama pitching.
- Bobot penyisihan menurut Rulebook Web Application bagian H: fungsionalitas dan kinerja 30%, relevansi dan solusi 25%, UI/UX 25%, video demo 20%.
- Karya harus orisinal, belum pernah dipublikasikan atau diikutkan lomba sejenis, di-hosting dan bisa diakses publik, disertai tautan GitHub (satu monorepo jika backend dan frontend terpisah) dan video demo di Google Drive dengan akses viewer.
- Dilarang memakai template, website builder (Wix, WordPress), dan konten yang mengandung SARA, pornografi, atau promosi.
- Penggunaan AI diizinkan. Tim tetap bertanggung jawab atas keamanan data pengguna dan harus bisa menjelaskan serta menunjukkan kode yang dibantu AI saat verifikasi.
- Ikon, logo, font, dan aset lain disediakan sendiri oleh tim.
- Pendaftaran Gelombang II berakhir 17 Desember 2026. Verifikasi berkas oleh panitia memakan waktu paling lama 7 hari, dan hanya tim terverifikasi yang boleh mengumpulkan karya. Tanggal registrasi dan konfirmasi finalis berbeda antara dua rulebook, lihat Rulebook-General.md bagian perbedaan.
- Isi rulebook ada di Rulebook-WebApp.md dan Rulebook-General.md. Cek ulang jadwal dan syarat panitia sebelum submit.
- Judi Pasti Rugi [R8] dipakai sebagai inspirasi edukasi, dukungan, dan pelaporan. Desain dan kontennya tidak boleh disalin.

## 2. Pengguna dan sasaran

### 2.1 Aktor

| Aktor | Kebutuhan | Hasil yang diinginkan |
|---|---|---|
| Guest dewasa | Mencari bantuan tanpa membuka identitas | Edukasi, Jeda, dan skrining anonim tanpa akun |
| User dewasa | Rencana pribadi, mengelola dorongan dan uang | Check-in, rekomendasi, aktivitas produktif, bantuan |
| Mitra Karya | Hasil pekerjaan dengan tarif dan kriteria jelas | Menerbitkan pekerjaan terverifikasi, meninjau hasil, membayar |
| Profesional | Membantu sesuai kompetensi dan jadwal | Direktori, booking, koordinasi dengan pengguna terkait |
| Admin | Mengelola konten, moderasi, mitra, konfigurasi, dan operasional | Antrean tindakan yang dapat diaudit dan akses terbatas ke data yang diperlukan |

Persona ilustratif: Andi, 27 tahun, ingin berhenti, berpenghasilan tidak tetap, dan punya utang. Ia mencari bantuan tanpa membuka identitas, memilih pemicu, menyusun alokasi uang, melakukan check-in, lalu membuka Jeda saat dorongan muncul. Ketika siap bekerja, ia memilih Karya sesuai keterampilannya. Seluruh angka dan persona demo adalah data sintetis.

### 2.2 Sasaran dan indikator

Target di bawah ini adalah usulan uji MVP, belum hasil.

| Indikator | Target |
|---|---|
| Akses Jeda | Dari beranda atau dashboard maksimal 2 tindakan, tanpa login |
| Skrining anonim | Jawaban dan hasil tidak dikirim atau disimpan server |
| Check-in | Satu catatan per user per tanggal, koreksi konsisten, hari kosong tidak dianggap bebas judi |
| Karya | Alur klaim, submit, review, dan konfirmasi pembayaran bisa diperagakan, kuota tidak terlampaui |
| Keuangan | Perhitungan rupiah dan kewajiban lulus kasus uji, tanpa transaksi ganda |
| Moderasi | Konten berisi tautan promosi tidak muncul sebelum keputusan moderator |
| Aksesibilitas | Navigasi keyboard, label form, kontras WCAG AA sebagai target, mobile 360px |
| Performa | p95 baca di bawah 500 ms dan mutasi di bawah 1 detik pada 20 pengguna virtual (target awal), diukur dari region uji dan dilaporkan apa adanya |
| UAT | 5 penguji dewasa dengan data sintetis, minimal 4 dari 5 menyelesaikan alur utama tanpa bantuan |

Pengukuran penggunaan bukan bukti kesembuhan. Jangan mengoptimalkan waktu di aplikasi, jumlah klik, atau retensi dengan cara manipulatif. Uji dengan pengguna rentan hanya boleh dilakukan dengan prosedur etis dan pendampingan profesional.

## 3. Ruang lingkup dan gate rilis

P0 wajib ada agar demo koheren. P1 dikerjakan setelah P0 lulus. P2 setelah kompetisi.

| ID | Modul | Prioritas dan batas MVP |
|---|---|---|
| F00 | Fondasi | P0: auth, consent, role, audit, penghapusan data, admin operasional |
| F01 | Kenali Judol | P0: artikel Pulih dan kurasi sumber, pencarian, kalkulator. P1: kuis dan usulan artikel komunitas setelah moderasi siap |
| F02 | Ruang Cerita | P0: feed internal teks saja, komentar, dukung, laporan, block |
| F03 | Nyala | P0: check-in, kalender, dua streak, milestone |
| F04 | Karya | P0: daftar, klaim, submit, review, pembayaran manual. P1: level |
| F05 | Keuangan | P0: transaksi, utang, tujuan. P1: payday checklist |
| F06 | Konsultasi | P0: direktori bantuan resmi. P1: booking dan koordinasi jika mitra valid |
| F07 | Recovery Circles | P1: thread internal, tanpa grup WhatsApp dan tanpa DM antarpengguna |
| F08 | Lapor Judol | P1: formulir privat, deduplikasi, status, rujukan kanal resmi |
| F09 | Skrining | P0 bersyarat: anonim atau personal jika instrumen disetujui. Jika belum, edukasi dan rujukan tanpa skor klinis |
| F10 | Dashboard | P0: ringkasan, rencana, tindakan berikutnya |
| F11 | Jeda | P0: alur bantuan berbasis pemicu dan rujukan, tanpa login |
| F12 | Progressive Benefits | P1: pelatihan, tingkat Karya dari check-in kumulatif, dan keterampilan kerja |
| F13 | Messaging | P1: chat pekerjaan, koordinasi konsultasi jika profesional tersedia |
| F14 | Moderation Center | P0: review, laporan, block, sanksi. Wajib ada sebelum feed publik |

### 3.1 Di luar ruang lingkup

Dompet internal, escrow, hadiah uang berdasarkan abstinensi, iklan berhadiah, spin atau loot box, leaderboard, marketplace publik bebas, chatbot psikolog, grup WhatsApp, DM antarpengguna, video call native, pemblokir peramban, scraping situs judi, pengiriman laporan otomatis ke pemerintah, integrasi rekening, diagnosis, dan terapi klinis.

Fitur opsional tidak boleh menunda submission.

### 3.2 Gate rilis

- Jika moderator belum tersedia, feed hanya baca saja berisi konten demo, atau dinonaktifkan.
- Jika mitra pekerjaan belum terdanai, tampilkan latihan dan direktori secara jujur.
- Jika profesional belum tersedia, tampilkan rujukan resmi saja.
- Peran, pendanaan, dan status demo memakai label SANDBOX yang jelas dengan data terpisah.
- Demo publik tidak memuat identitas, transaksi, atau riwayat perjudian orang nyata.

## 4. Alur pengalaman pengguna

### 4.1 Alur inti

1. Landing. Pengguna memilih Kenali Judol, Skrining Anonim, atau Jeda. Tidak ada paksaan untuk mendaftar.
2. Pengguna yang ingin menyimpan progres mendaftar, verifikasi email, menyetujui versi privasi, mengonfirmasi usia 18 tahun ke atas, lalu memilih nama samaran dan zona waktu.
3. Pengguna memilih alasan berhenti, pemicu, dan tindakan dukungan. Skrining personal bersifat opsional dan tidak menentukan hak mengakses Karya.
4. Dashboard menampilkan check-in, bantuan langsung, tujuan keuangan, dan aktivitas yang relevan. Check-in membentuk kalender dan milestone. Data kosong tampil sebagai tidak diketahui.
5. Saat dorongan muncul, Jeda menawarkan langkah singkat sesuai pemicu. Pengguna tidak dipaksa menyelesaikan pekerjaan saat tertekan. Akses bantuan profesional selalu terlihat.
6. Saat siap, pengguna memakai Karya untuk mencari pekerjaan sesuai kompetensi. Uang yang sudah diterima bisa dicatat di keuangan dengan persetujuan.
7. Review mingguan melihat pemicu yang dilaporkan, pencapaian, dan kondisi keuangan, lalu rencana diperbarui. Kekambuhan bukan dasar hukuman atau pencabutan upah.

```mermaid
flowchart TD
  A[Landing] --> B[Skrining / Edukasi / Jeda]
  A --> C[Registrasi dan consent]
  C --> D[Dashboard pemulihan]
  D --> E[Check-in dan refleksi]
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

- Publik: `/`, `/edukasi`, `/skrining`, `/jeda`, `/bantuan`, `/lapor` (P1).
- User: `/dashboard`, `/check-in`, `/recovery`, `/cerita`, `/karya`, `/karya/saya`, `/keuangan`, `/konsultasi`, `/notifikasi`, `/pengaturan`.
- Workspace khusus: `/partner`, `/professional`, dan `/admin`. Pusat Moderasi ada di `/admin/moderasi`.

Guard di Next.js hanya untuk kenyamanan UX. Akses sebenarnya diperiksa di NestJS. Halaman privat tidak boleh diindeks atau di-cache bersama. Semua menu harus punya tampilan kosong, memuat, galat, dan fitur belum tersedia.

## 5. Kebutuhan fungsional per modul

Setiap modul memuat kebutuhan (FR) dan kriteria penerimaan (AC).

### F00. Akun dan privasi (P0)

Kebutuhan:
- FR-00.1: Guest bisa mengakses materi, bantuan, dan skrining anonim. Registrasi, verifikasi email, login, logout, dan reset password lewat Supabase Auth. Akun demo dipisah dari akun live. Nama publik berupa nama samaran yang unik dan email tidak pernah tampil di feed.
- FR-00.2: Persetujuan terms dan privasi berversi, konfirmasi usia dewasa, preferensi notifikasi, dan zona waktu IANA. Role operasional hanya diberikan lewat verifikasi admin. User bisa mengoreksi data, mengekspor data miliknya, dan meminta penghapusan akun.

Kriteria penerimaan:
- Token tidak valid atau kedaluwarsa ditolak.
- Role tidak bisa diubah lewat profil.
- User A tidak bisa membaca data user B walau mengganti ID.
- Menolak persetujuan opsional tidak menghalangi bantuan publik.

### F01. Kenali Judol (artikel dan kalkulator P0)

Kebutuhan:
- FR-01.1: Artikel berkategori dengan daftar publik, filter kategori, pencarian judul, dan detail berdasarkan slug. Detail memuat sumber, tanggal tinjauan, dan kredit editorial. WBS 2.1 mencakup artikel asli Pulih dan ringkasan orisinal atas sumber eksternal yang mencantumkan sumber asli dan penerbitnya. Keduanya dikerjakan admin dalam satu antrean editorial.
- FR-01.2: Kalkulator pengeluaran (nominal tidak negatif dikali frekuensi 0 sampai 31) dengan proyeksi bulanan dan tahunan berlabel estimasi. Tanpa peluang menang, tanpa simulasi slot, tanpa tautan judi. Kuis mitos dan fakta bersifat opsional (P1).
- FR-01.3 (P1): Setelah kapasitas dan pedoman moderasi siap, pengguna terverifikasi dapat mengirim artikel, melihat status kiriman sendiri, dan menanggapi permintaan revisi. Jalur ini terpisah dari Ruang Cerita. Publikasi tetap dipegang admin dan memakai nama samaran hanya dengan izin penulis.
- Aturan review: admin yang menyetujui harus berbeda dari penulis dan setiap admin yang mengubah substansi naskah itu. Jika admin kedua belum tersedia, artikel tetap menunggu. Materi yang memberi panduan klinis juga memerlukan tinjauan terdokumentasi dari profesional yang sesuai kompetensinya sebelum diterbitkan.

Kriteria penerimaan:
- Hanya artikel terbit yang bisa diakses publik. Naskah draft, menunggu tinjauan, perlu revisi, ditolak, atau diarsipkan tidak muncul di daftar maupun detail publik.
- Publikasi ditolak jika sumber kosong, reviewer ikut menulis atau mengedit substansi, atau tinjauan klinis yang diwajibkan belum ada. Keputusan dan alasan revisi atau penolakan tersimpan untuk audit. Perubahan substansi setelah terbit perlu tinjauan ulang.
- Ringkasan eksternal memberi kredit ke sumber asli tanpa menyalin materi penuh. Sumber dan isi tidak memuat promosi atau tautan judi.
- Rp50.000 dikali 15 menghasilkan Rp750.000 per bulan.
- Input tidak valid ditolak.

### F02 dan F07. Ruang Cerita dan Recovery Circles (P0 dan P1)

Kebutuhan:
- FR-02.1: User terverifikasi membuat post teks maksimal 1.000 karakter dan komentar maksimal 500 karakter. Kategori: perjalanan, dukungan, pencapaian, produktivitas. Feed kronologis dengan paginasi 20 item dan nama samaran. Ada reaksi dukung (unik per user per post), bookmark, edit (kembali ke review), hapus, block atau mute, dan laporan.
- FR-02.2: Tautan eksternal dan kontak ditahan, gambar tidak tersedia di MVP, dan konten baru masuk status pending. Hanya post yang disetujui yang tampil. Notifikasi bersifat privat. Pengalaman perjudian orang lain tidak ditampilkan tanpa izin.
- FR-07.1: Circle internal (pemulihan, keluarga, keuangan, produktivitas) berisi thread, bukan chat realtime. Admin membuat kategori dan aturan. Tidak ada pencarian akun lewat nomor telepon, DM, daftar nomor, atau grup WhatsApp.

Kriteria penerimaan:
- Post pending tidak muncul di feed.
- Block menyembunyikan konten dan interaksi kedua pihak.
- Edit mengembalikan post ke review.
- Panel Admin tidak memberi akses ke jurnal, skrining, atau keuangan pengguna.
- Rate limit dan laporan penyalahgunaan diuji.
- Bila moderator tidak siap, fitur tulis ditutup.

### F03. Nyala (P0)

Kebutuhan:
- FR-03.1: Check-in harian berisi tanggal lokal, status berjudi (ya, tidak, lewati), intensitas dorongan opsional 0 sampai 10, pemicu opsional, dan catatan pribadi opsional. Satu catatan per tanggal. Koreksi diizinkan sampai 7 hari kalender (usulan) dan tanggal masa depan ditolak. Check-in hari ini boleh diperbarui tanpa menambah hitungan.
- FR-03.2: Streak check-in menghitung hari berurutan yang punya check-in. Streak bebas judi hanya menghitung hari berstatus tidak yang berurutan. Hari tanpa catatan atau berstatus lewati memutus kepastian dan tidak dianggap berjudi maupun bebas judi. Hari ini yang belum diisi tidak langsung memutus streak kemarin, dan tampilan diberi label sampai tanggal terakhir.
- FR-03.3: Milestone kumulatif di 1, 7, 14, 30, 60, dan 90 hari check-in. Riwayat penghargaan tidak hilang saat kekambuhan. Nyala bersifat opsional, tanpa notifikasi memaksa, tanpa hadiah acak, tanpa peringkat. Hari tercatat, total hari tidak berjudi, dan hari kosong ditampilkan terpisah.

Kriteria penerimaan:
- Dua request paralel di hari yang sama tetap menghasilkan satu baris.
- Status ya atau lewati tidak menambah streak bebas judi.
- Mengedit check-in memperbarui dashboard.
- Kalender dan hitungan cocok.
- Tidak ada hadiah uang dari laporan sendiri.

### F04. Karya (P0, level P1)

Kebutuhan:
- FR-04.1: Mitra terverifikasi menyusun pekerjaan berisi judul, deskripsi, kompetensi, kuota, tarif IDR tetap, estimasi waktu, tenggat, deliverable, kriteria penerimaan, batas revisi, dan komitmen pembayaran. Admin mengelola katalog kategori dan keterampilan serta meninjau pekerjaan dan pendanaannya. Mitra dapat menutup pekerjaan yang tenggatnya lewat atau menyimpan tenggat baru ke draf untuk diajukan ulang. Tenggat baru berlaku untuk klaim berikutnya. Draf tidak dipublikasikan. Tidak ada deposit, referral berbayar, atau manipulasi ulasan.
- FR-04.2: User bisa melihat katalog dan detail sebelum tingkat pertamanya. Klaim gratis tersedia setelah check-in pada 3 hari berbeda, dengan batas tarif berbayar per pekerjaan sesuai FR-12.1. Klaim juga memerlukan pekerjaan terbuka dan kuota yang cukup. Assignment menyimpan salinan tarif, ketentuan, dan tenggat saat klaim. Kuota dipotong secara atomik. Satu assignment aktif per user per pekerjaan. Mitra tidak melihat riwayat check-in atau profil kesehatan. Klaim independen dari streak, jawaban check-in, dan skrining.
- FR-04.2a: Nama organisasi mitra wajib. Logo organisasi dan sampul pekerjaan bersifat opsional. Profil lama tanpa logo memakai inisial, sementara pekerjaan tanpa sampul memakai gambar sesuai jenis hasil. Admin meninjau sampul bersama draf sebelum pekerjaan tampil di Karya. Mitra dapat mengirim perubahan sampul dan deskripsi pekerjaan terbuka untuk ditinjau ulang. Penugasan yang sudah diambil tetap mengikuti ketentuan saat klaim.
- FR-04.3: Workspace berisi instruksi, submission file privat atau teks, review, revisi terbatas, serta approval atau sengketa. Mitra mengunggah bukti pembayaran langsung, lalu pekerja mengonfirmasi penerimaan atau membuka sengketa. Status Paid bukan saldo platform dan tidak ada penarikan. Rencana SLA (usulan, harus disepakati mitra): review 2 hari, pembayaran 3 hari setelah approval.
- FR-04.4: Setelah pembayaran diterima, user bisa mencatat pendapatan itu satu kali ke keuangan. Portofolio hanya dibuka atas persetujuan dan tidak mengungkap riwayat judi.

Contoh hipotetis: 20 deskripsi produk dengan tarif Rp20.000, atau satu video edukasi Rp50.000. Tarif harus ditinjau sesuai waktu dan beban kerja, dana, serta kesepakatan. Video tidak boleh mewajibkan pengakuan pribadi atau menampilkan perjudian.

Kriteria penerimaan:
- Dua klaim pada slot terakhir hanya menghasilkan satu yang berhasil.
- Salinan tarif tidak berubah setelah klaim.
- User tidak bisa menyetujui hasil kerjanya sendiri.
- Revisi di atas batas ditolak.
- Bukti pembayaran tidak otomatis berarti Paid.
- Pembayaran yang sudah terkonfirmasi tidak hilang saat kekambuhan.
- Tugas yang belum didanai tampil sebagai latihan atau demo, bukan kerja berbayar.

### F05. Pemulihan keuangan (P0, payday P1)

Kebutuhan:
- FR-05.1: Transaksi manual berupa pemasukan atau pengeluaran, kategori, nominal IDR bulat, tanggal, dan catatan opsional. Ringkasan per periode dan kategori. Koreksi atau pembatalan menyimpan jejak tanpa menggandakan total. Pengeluaran perjudian bersifat opsional dan privat.
- FR-05.2: Utang dicatat per alias kreditur dengan saldo, bunga dan biaya jika diketahui, jatuh tempo, dan pembayaran. Rencana pelunasan memakai pendapatan dikurangi kebutuhan pokok, cadangan, dan kewajiban. Jika tidak cukup, tampilkan kekurangan, bukan saran meminjam atau berjudi. Di MVP estimasi pokok tanpa bunga hanya ditampilkan jika dilabeli jelas. Utang berbunga tidak diproyeksikan akurat tanpa data.
- FR-05.3: Tujuan dana berisi alokasi aktual, target, dan progres, dan tidak dianggap saldo bank. Payday plan (P1) berisi tanggal gajian, kategori alokasi, checklist konfirmasi, dan notifikasi opt-in. Tidak ada transfer otomatis.

Kriteria penerimaan:
- Rp6 juta dibagi Rp750 ribu sama dengan 8 bulan tanpa bunga.
- Pembayaran tidak boleh melebihi saldo kewajiban tercatat.
- Impor ulang dari Karya tidak menduplikasi.
- Pengeluaran tidak boleh negatif.
- Anggaran defisit ditampilkan jujur.
- Estimasi dan aktual dipisah.

### F06. Bantuan dan konsultasi (P0 rujukan, P1 booking)

Kebutuhan:
- FR-06.1: Direktori rujukan publik terverifikasi untuk psikolog, psikiater, dan konselor sesuai kewenangan. Healing119 ditampilkan sebagai dukungan krisis, bukan klinik judi [R9]. Tampilkan jam atau ketersediaan yang sudah dicek, bukan janji 24 jam.
- FR-06.2: Hanya profesional dengan kualifikasi, izin, dan persetujuan operasional yang bisa menerima booking. Alurnya: pembuatan slot, permintaan user, konfirmasi atau penolakan profesional, jadwal ulang lewat transaksi atomik, pembatalan, tidak hadir, selesai. Tautan sesi memakai kanal resmi penyedia. Pulih tidak menyediakan video native atau memproses pembayaran konsultasi.
- FR-06.3: Formulir awal bersifat opsional dan koordinasi bersifat administratif, terikat appointment. Chat klinis langsung hanya dibuka setelah penilaian privasi, persetujuan profesional, dan prosedur retensi klinis yang sesuai. Status bawaannya nonaktif. Tidak ada diagnosis otomatis.

Kriteria penerimaan:
- Satu slot tidak bisa dipesan ganda.
- Slot yang sudah lewat ditolak.
- Hanya peserta terkait yang melihat jadwal.
- Panel Admin tidak memberi akses ke percakapan konsultasi.
- Ada rujukan cadangan jika mitra belum tersedia.

Usulan pilot P1:

- Mulai dengan satu psikolog klinis melalui satu klinik yang bisa dikonfirmasi. Profesional memilih menawarkan perkenalan gratis, sesi berbayar, atau keduanya. Angka uji awal adalah sekitar 15 menit untuk perkenalan dan 0–5 slot gratis individual per profesional per bulan. Perkenalan memberi ruang untuk mengetahui pendekatan dan cakupan layanan. Durasi dan tujuan ditampilkan sejak awal.
- Sesi berbayar adalah pemesanan terpisah atas pilihan pengguna. Durasi, tarif, dan penyedia ditampilkan sebelum pengguna memilih. Pembayaran dilakukan lewat kanal resmi penyedia. Klinik atau lembaga bisa menanggung honor slot gratis jika ada kesepakatan. Dana Karya tetap dialokasikan untuk upah pekerjaan. Rujukan krisis tetap tersedia lewat jalur bantuan publik.
- Profil profesional dapat menampilkan profesi dan tempat praktik terverifikasi, pengalaman relevan, pendekatan, serta kontribusi edukasi. Identitas pengguna, riwayat sesi, testimoni, dan klaim hasil pemulihan tidak dipakai untuk profil.
- Admin memeriksa registrasi, kewenangan, dan izin yang sesuai dengan profesi dan praktiknya. Untuk psikolog klinis dan psikiater, periksa STR, SIP yang relevan, dan spesialisasi bila diperlukan. Konfirmasikan afiliasi ke klinik melalui kontak resmi. Utamakan registri atau penerbit dokumen. Minta bukti unggahan secara privat hanya jika diperlukan. Pengajuan tidak dibuka pada demo publik. [R14] [R15]

### F08. Lapor Judol (P1)

Kebutuhan:
- FR-08.1: Guest atau user menyiapkan laporan situs, akun, konten, atau rekening yang diduga terkait. Target dimasukkan sebagai teks yang tidak bisa diklik, bersama platform, waktu pengamatan, deskripsi, dan bukti opsional yang privat. Pengguna tidak diminta mengunjungi situs judi. Sistem tidak mengambil URL target untuk mencegah SSRF dan paparan konten.
- FR-08.2: Target dinormalisasi untuk deduplikasi internal. Admin memeriksa kelengkapan laporan dan mencatat status berdasarkan bukti. Sistem membuat ringkasan aman dan tautan ke kanal resmi AduanKonten atau CekRekening [R10]. Status submitted, review, ready, forwarded, dan external_update hanya berdasarkan bukti. Guest menerima kode acak yang tidak bisa ditebak jika pelacakan diaktifkan. Tidak ada daftar URL publik.

Kriteria penerimaan:
- Target tidak menjadi hyperlink.
- Akses bukti terbatas.
- Laporan duplikat tidak mengungkap pelapor lain.
- Status diblokir tidak dibuat tanpa konfirmasi resmi.
- Tidak ada hadiah per laporan.

### F09. Kenali Diri (P0 bersyarat)

Kebutuhan:
- FR-09.1: Skrining anonim berjalan di sisi klien dan tidak mengirim jawaban atau hasil ke API, analytics, maupun session replay. Instrumen, terjemahan, izin penggunaan, skor, dan interpretasi harus diverifikasi profesional. Kandidatnya SOGS Indonesia [R11] atau PGSI. Pertanyaan dan bobot tidak boleh digabung sembarangan.
- FR-09.2: User boleh memilih menyimpan hasil, dengan versi instrumen dan persetujuan tercatat. Jawaban detail tidak disimpan kecuali benar-benar diperlukan. Hasil berupa indikasi dan saran mencari bantuan, bukan diagnosis atau izin untuk berjudi.

Kriteria penerimaan:
- Fixture skor sesuai instrumen yang disahkan.
- Pemeriksaan jaringan membuktikan jawaban anonim tidak keluar dari peramban.
- Jika persetujuan belum ada, halaman menawarkan refleksi tanpa skor dengan label jelas, bukan tes klinis.

### F10. Dashboard pemulihan (P0)

Kebutuhan:
- FR-10.1: Ringkasan check-in, streak, hari tidak berjudi dan hari tidak diketahui, pola pemicu dari laporan sendiri (minimal 7 catatan, usulan), pendapatan Karya yang terkonfirmasi, tujuan dana aktual, jadwal, dan pekerjaan aktif. Angka dihitung dari sumber otoritatif.
- FR-10.2: Urutan tindakan: bantuan segera selalu tersedia, check-in opsional, evaluasi kekambuhan, rencana keuangan, pekerjaan aktif, bantuan terjadwal. Setiap rekomendasi dijelaskan alasannya. Tidak ada skor risiko klinis. Jika data belum cukup, tampilkan keadaan kosong.

Kriteria penerimaan:
- Perubahan data muncul setelah refresh atau invalidasi.
- Tidak ada hitungan ganda.
- Tanggal dan periode konsisten.
- Semua saran bisa diabaikan.

### F11. Jeda (P0)

Kebutuhan:
- FR-11.1: Bisa diakses publik dengan satu atau dua sentuhan. Pengguna memilih pemicu (tekanan uang atau utang, stres, bosan, ajakan, lainnya), intensitas opsional, melihat tindakan singkat, memilih dukungan, dan boleh mengisi evaluasi. Aturan templat berversi dan sudah direview. Rujukan profesional atau krisis selalu tersedia tanpa skor.
- FR-11.2: User yang login boleh menyimpan sesi atas persetujuan, guest hanya lokal. Tidak ada AI, hitung mundur wajib, diagnosis, atau klaim kondisi aman. Karya hanya ditawarkan saat user memilih siap, bukan otomatis di tengah dorongan tinggi.

Kriteria penerimaan:
- Setiap pemicu menghasilkan langkah yang relevan.
- Melewati langkah tetap mendapat bantuan.
- Sesi guest tidak disimpan.
- Saat distres berat, rujukan segera ditampilkan.
- Tidak ada janji pemantauan realtime.

### F12. Progressive Benefits (P1)

Kebutuhan:
- FR-12.1: Milestone check-in kumulatif membuka rekomendasi pelatihan, penanda pencapaian, dan mentor jika tersedia. Tingkat Karya mengikuti jumlah hari check-in kumulatif, dengan tingkat 1 (3–49 hari, Rp50.000), tingkat 2 (50–99 hari, Rp100.000), dan tingkat 3 (100 hari ke atas, Rp500.000). Tarif di atas batas hanya membatasi klaim baru. Hari kosong, jawaban check-in, dan kekambuhan tidak menurunkan tingkat. Tingkat bersifat privat dan boleh ditampilkan di Ruang Cerita atas pilihan pengguna. Jumlah hari, jawaban check-in, dan batas tarif tetap privat. Tingkat lanjutan memerlukan keputusan pendanaan dan belum masuk lingkup ini.
- FR-12.2: Level Karya dihitung dari kompetensi terverifikasi (latihan, portofolio, hasil kerja). Pengguna berpengalaman boleh langsung mengikuti verifikasi. Tarif mengikuti cakupan pekerjaan, bukan kondisi kesehatan. Sponsor masuk P2 jika pendanaan dan review tersedia. Bantuan kebutuhan pokok tidak dicabut karena kekambuhan.

Kriteria penerimaan:
- Kekambuhan tidak mengurangi level kerja maupun hak atas upah.
- Hanya kompetensi yang menentukan kelayakan.
- Tidak ada saldo poin yang bisa dicairkan.

### F13. Context-based Messaging (P1)

Kebutuhan:
- FR-13.1: Satu conversation per assignment, hanya antara mitra terkait dan pekerja, untuk koordinasi pekerjaan. Pengiriman ditampilkan segera dengan tanda jam, centang satu setelah tersimpan, dan centang dua setelah dibaca lawan bicara. Chat tetap aktif selama menunggu pembayaran. Penugasan Paid, Cancelled, dan Expired dapat dibuka sebagai riwayat baca saja. Selama aktif, pengirim boleh menyunting atau menarik pesan sendiri. Pesan yang ditarik menyisakan tanda pada kedua sisi. Foto JPEG dan PNG privat bisa dipertukarkan di chat Karya. Berkas hasil kerja tetap diserahkan lewat alur tinjauan. Tidak ada pencarian akun dan tidak ada DM umum.
- FR-13.2: Conversation konsultasi hanya untuk appointment yang sudah dikonfirmasi dan hanya untuk koordinasi administratif. Chat klinis langsung ditunda sampai gate privasi dan profesional terpenuhi. Tiket dukungan untuk moderator, bukan kotak masuk bebas. Percakapan konsultasi hanya teks.

Kriteria penerimaan:
- REST menyimpan pesan sebelum disiarkan.
- Reconnect mendapat pesan yang terlewat.
- User di luar conversation mendapat 404 atau 403.
- Sesi yang berakhir membatasi pengiriman.
- Pesan sensitif tidak masuk log atau event global.

### F14. Moderation Center (P0)

Kebutuhan:
- FR-14.1: Antrean post, komentar, dan laporan. Normalisasi Unicode dan spasi, filter URL, kontak, dan indikasi spam, lalu pemeriksaan manual. Tautan promosi dan tawaran deposit ditolak. Tidak ada ban otomatis karena kata kunci pengalaman pemulihan. Chat Karya bisa dilaporkan. Konsultasi tidak masuk antrean sosial umum.
- FR-14.2: Keputusan approve, hold, reject, dan remove disertai alasan, peringatan, dan suspend yang bisa ditinjau. User bisa melapor atau banding lewat tiket. Pusat Moderasi hanya bisa diakses akun `ADMIN`. Admin hanya mengakses konten yang diperlukan. Audit tidak memuat isi kesehatan atau keuangan privat.

Kriteria penerimaan:
- Tautan uji ditahan atau disamarkan.
- Tindakan admin di Pusat Moderasi tercatat.
- User yang dibanned tidak bisa menulis.
- Laporan penyalahgunaan tidak membuka identitas pelapor.
- Fitur sosial nonaktif jika tidak ada petugas moderasi.

## 6. Kebutuhan nonfungsional

| ID | Kebutuhan | Verifikasi |
|---|---|---|
| NFR-01 | TLS HTTPS dan WSS. Autentikasi, role, dan kepemilikan diperiksa di backend | Uji 401, 403, IDOR, dan socket room |
| NFR-02 | Data kesehatan dan keuangan privat, diminimalkan, field sensitif dienkripsi, storage privat | Uji akses silang, redaksi log, signed URL |
| NFR-03 | Idempotensi dan transaksi atomik untuk kuota, check-in, slot, dan pembayaran | Uji integrasi dan konkurensi |
| NFR-04 | p95 baca di bawah 500 ms, mutasi di bawah 1 detik untuk 20 VU, galat di bawah 1% | k6 atau Artillery, laporkan hasil dan kondisi |
| NFR-05 | Mobile first 360px, keyboard, fokus, kontras, reduced motion, bahasa sederhana | QA Figma, Playwright, uji manual |
| NFR-06 | Tidak ada secret di repo atau bundle klien, env dev dan prod berbeda | Secret scan di CI, review konfigurasi |
| NFR-07 | Backup terenkripsi, latihan restore dengan data sintetis, rollback image | Runbook Satria dan bukti restore |
| NFR-08 | Moderasi aktif, bantuan cadangan tetap tersedia saat API gagal | UAT saat gangguan dan feature flag |
| NFR-09 | Tidak ada analytics yang merekam jawaban kesehatan, isi pesan, atau target laporan | Review jaringan dan log |
| NFR-10 | Format Indonesia, WIB sebagai bawaan, nominal IDR tanpa floating point | Uji batas tanggal dan angka |

## 7. Tim dan cara kerja

| Anggota | Peran | Deliverable utama |
|---|---|---|
| Farros | Project Lead dan Backend Engineer | Scope dan decision log, TDD, NestJS, Prisma, auth, otorisasi, domain service, kontrak API, tes backend, review keamanan |
| Iqbal | Frontend Engineer | Next.js, implementasi desain, form, integrasi, chart, klien Socket.IO, responsif, E2E |
| Satria | UI/UX Designer dan DevOps | Alur pengguna, Figma, sistem desain, copy, riset, Vercel, DEPA, Caddy, GHCR, CI, DNS, monitoring, backup, rollback, QA, video demo |

Farros bertanggung jawab atas scope, keamanan, skema, dan rilis. Satria adalah PIC deployment, Farros reviewer backend dan keamanan, Iqbal reviewer frontend. Satria menyelesaikan desain inti lebih dulu (landing, skrining, Jeda, check-in, dashboard, Karya, keuangan), lalu mengalihkan kapasitas ke QA dan DevOps. Iqbal bisa membuat komponen dari kontrak API dan data tiruan bertipe tanpa menunggu backend. Setiap anggota menulis dan menguji kriteria penerimaan pekerjaannya sendiri.

### 7.1 Scrumban dan Git

- Papan: Backlog, Ready, In Progress, Review, Testing, Done.
- Setiap tugas punya ID WBS, FR atau bagian TDD, PIC, estimasi jam, dependensi, kriteria penerimaan, dan bukti PR atau tes. Maksimal 2 tugas aktif per orang.
- Cabang: `main` untuk produksi (terlindungi), `develop` untuk integrasi (terlindungi), dan branch kerja per anggota (`dev-eln`, `dev-iqbal`, `dev-satria`). Alurnya branch kerja ke `develop` lewat PR, lalu `develop` ke `main` saat rilis.
- PR butuh minimal satu reviewer selain penulis dan CI hijau. Perubahan skema, auth, pembayaran, dan chat butuh review Farros.
- Merge ke `main` setelah smoke test dan persetujuan rilis. Jangan push secret, data seed harus fiktif.
- Stand-up 10 menit, review mingguan, perubahan scope dicatat beserta dampaknya.

Definition of Ready: desain atau alur dan kontrak tersedia, kriteria penerimaan jelas, dependensi dan akses siap.

Definition of Done: kode sudah direview, lint, typecheck, dan tes lulus, validasi dan izin backend ada, tampilan mobile dan galat ada, bukti uji ada, dokumen dan migrasi diperbarui, tidak ada PII di log, deployment staging terverifikasi.

### 7.2 Milestone

| Gate | Tanggal | Target |
|---|---|---|
| M1 | 4 Des | Scope, logo, token, sistem desain, kontrak API, monorepo, auth, health check staging |
| M2 | 9 Des | Edukasi, Jeda, check-in, gate skrining, dashboard, feed dan moderasi dasar |
| M3 | 13 Des | Karya dan keuangan, integrasi, uji race condition |
| M4 | 15 Des | Hardening P0, keamanan, UAT, backup dan restore. P1 hanya jika P0 lulus |
| M5 | 18 Des | Demo, persetujuan akhir, repo, hosting, video, submit sebelum 23.59 WIB |
| 19 Des sampai 27 Jan | Jaga uptime, perbaikan sesuai aturan panitia, persiapan final |

Jadwal memakai 21 hari kalender berturut-turut termasuk akhir pekan. WBS memuat 67 tugas induk, 104 deliverable detail, dan 32 kebutuhan atau gate. Estimasi: P0 327 jam, P1 61 jam, total 388 jam. Jam per orang: Farros P0 109 dan P1 28, Iqbal P0 93 dan P1 21, Satria P0 125 dan P1 12. Angka ini estimasi awal dan bukan komitmen. Jika beban tidak realistis, potong P1 lebih dulu, pakai pustaka komponen, serahkan desain bertahap, atau alihkan QA ringan. Jangan menghilangkan keamanan dan otorisasi.

## 8. Risiko dan kesiapan submission

| Risiko atau keputusan | Mitigasi dan pemilik |
|---|---|
| Nama final dan domain belum disetujui | Pulih jadi nama kerja, Satria mengecek merek dan domain |
| Instrumen dan isi intervensi belum disahkan | Farros dan Satria mencari reviewer, cadangannya tanpa skor |
| Mitra dan sumber upah belum tersedia | Karya sandbox terpisah atau latihan dan direktori, tanpa janji uang |
| Profesional belum diverifikasi | Hanya direktori bantuan resmi, booking dan chat klinis nonaktif |
| Penyalahgunaan feed dan chat | Tanpa DM, teks saja, review, block, rate limit, petugas, dan tombol jeda |
| Kebocoran data sensitif | Minimalisasi, bucket privat, enkripsi, otorisasi server, retensi, audit |
| Tenggat dan kapasitas | Gate P0, potong P1, feature flag, keamanan tidak diturunkan |
| VPS 2 GB dan Supabase gratis | Build image di CI, pantau RAM dan disk, uji beban, backup, saldo cadangan |
| Vercel Hobby dan kerja kolaboratif | Verifikasi kelayakan dan syarat, siapkan alternatif sesuai paket |

### 8.1 Demo dan submission

Demo 90 detik: guest membuka Jeda, check-in dengan streak, dashboard dan rekomendasi, klaim pekerjaan contoh yang terdanai di sandbox, review dan pembayaran simulasi berlabel, pendapatan dicatat sekali, rencana utang, lalu konten promosi sintetis tertahan di moderator.

Jangan membuka situs judi atau memakai data nyata. Bukti demo mencakup health check, UAT, dan hasil pengujian. Periksa rulebook untuk format video, status repo (publik atau privat), dan akses juri. Jangan unggah secret. Targetkan submit lebih awal dari batas.

## 9. Referensi

- R1. WHO, Gambling: https://www.who.int/news-room/fact-sheets/detail/gambling
- R2. PPATK, Analisis Strategis Dampak Sosial Judi Online: https://www.ppatk.go.id/publikasi/read/287/analisis-strategis---dampak-sosial-judi-online.html
- R3. Protokol CBT berbasis internet untuk gangguan judi di Indonesia: https://doi.org/10.12688/f1000research.151009.2
- R4. JAMA Network Open, intervensi mandiri berbasis internet (RCT): https://doi.org/10.1001/jamanetworkopen.2024.17282
- R5. GamblingLess: Curb Your Urge, studi kelayakan: https://doi.org/10.2196/25786
- R6. Contingency Management for Harmful Gambling, studi kasus: https://doi.org/10.1016/j.psycr.2024.100227
- R7. On or Off Track: How (Broken) Streaks Affect Consumer Decisions: https://doi.org/10.1093/jcr/ucac029
- R8. Pembanding: https://judipastirugi.com/
- R9. NICE NG248: https://www.nice.org.uk/guidance/ng248/chapter/recommendations dan Healing119: https://healing119.id/
- R10. Kanal resmi: https://aduankonten.id/ dan https://cekrekening.id/
- R11. Validasi SOGS Indonesia: https://pmc.ncbi.nlm.nih.gov/articles/PMC12223672/
- R12. SDG 3: https://sdgs.un.org/goals/goal3 dan UU 27/2022: https://peraturan.bpk.go.id/Details/229798/uu-no-27-tahun-2022
- R13. General Rulebook dan Rulebook Web Application TECHCOMFEST 2027 (dokumen peserta)
- R14. UU 17/2023 tentang Kesehatan dan Permenkes 13/2025 tentang Pengelolaan Sumber Daya Manusia Kesehatan. https://jdih.kemkes.go.id/documents/law-of-the-republic-of-indonesia-number-17-of-2023 dan https://jdih.kemkes.go.id/documents/peraturan-menteri-kesehatan-nomor-13-tahun-2025
- R15. UU 23/2022 tentang Pendidikan dan Layanan Psikologi. https://peraturan.bpk.go.id/Details/218816/uu-no-23-tahun-2022

Referensi kesehatan dan kebijakan harus diperiksa kembali saat materi disusun. Daftar ini meneruskan dasar riset sebelumnya dan bukan validasi klinis terhadap produk. Dokumen ini untuk kompetisi dan prototipe, bukan izin operasional layanan kesehatan atau penyimpanan data kesehatan nyata.

## 10. Arah desain

Pemilik: Satria. Reviewer: Farros (produk, privasi, scope) dan Iqbal (kelayakan, frontend). Status: usulan v1.2, belum merupakan desain Figma final. Nama Pulih dan logo bisa disesuaikan setelah review, dan perubahannya dicatat sebelum handoff.

### 10.1 Nuansa yang dituju

Nuansa yang dituju: hangat, tenang, dewasa, mirip dashboard produktif dengan gaya editorial. Tidak boleh menyerupai situs judi maupun aplikasi penghasil uang.

Gunakan ruang kosong yang lega, hierarki teks yang tegas, satu tombol utama per area, ilustrasi orisinal, dan kartu yang fungsional.

Hindari:
- dashboard penuh gradien
- glassmorphism berlebihan
- efek neon
- maskot kasino
- koin berjatuhan
- animasi jackpot
- efek suara kemenangan

Palet warna, font, ukuran teks, spasi, dan token belum ditetapkan. Satria menentukannya setelah riset (WBS 1.2 dan 1.4), lalu tim menyetujuinya sebelum dikunci. Jangan memakai nilai warna atau font dari dokumen lain sebagai acuan.

Satria menyiapkan dua arah visual sebagai alternatif untuk dibandingkan: arah A yang tenang dan editorial, dan arah B yang modern bergaya layanan publik. Tim memilih satu berdasarkan keterbacaan, kepercayaan, konsistensi, dan waktu implementasi. Jangan mengubah font dan palet per modul tanpa alasan.

### 10.2 Referensi desain

Referensi ini adalah patokan pola, bukan templat.

| Referensi | Pola yang dipelajari | Adaptasi di Pulih |
|---|---|---|
| [Judi Pasti Rugi](https://judipastirugi.com/) | Struktur edukasi, bantuan, cerita, upskilling, pelaporan | Landing dan navigasi bantuan. Jangan salin merek, cerita pengguna, atau teks |
| [Headspace](https://www.headspace.com/) | Pengelompokan layanan wellbeing dan konten bantuan | Moodboard bahasa visual yang suportif, ilustrasi, dan hierarki Jeda |
| [GOV.UK Question Pages](https://design-system.service.gov.uk/patterns/question-pages/) | Form satu fokus pertanyaan, petunjuk, label jelas | Skrining, consent, dan check-in yang mudah dibaca |
| [shadcn/ui Dashboard](https://ui.shadcn.com/examples/dashboard) | Sidebar, kartu data, chart, tabel | Struktur dashboard dan admin. Tata letak akhir harus orisinal |
| [Linear UI redesign](https://linear.app/now/how-we-redesigned-the-linear-ui) | Hierarki navigasi, tata letak workspace, status | Workspace Karya dan antrean moderasi. Hindari kepadatan berlebihan di mobile |
| [YNAB Method](https://www.ynab.com/guide/foundations-the-ynab-method) | Alokasi uang berbasis tujuan dan kategori | Keuangan, tujuan, payday plan. Bedakan angka aktual dan estimasi |

Moodboard memuat tangkapan layar atau tautan bertanggal, catatan pola yang dipakai dan ditolak, serta eksplorasi orisinal. Dilarang mengambil logo, ilustrasi, teks, atau halaman utuh dari referensi. Cek lisensi aset.

### 10.3 Identitas merek dan aset

| Aset | Spesifikasi | Syarat selesai |
|---|---|---|
| Logo | 2 sampai 3 konsep wordmark dan logomark. Hindari simbol slot, kartu, uang, dan logo rumah sakit | Satu dipilih bersama. SVG, PNG transparan, versi mono, terang dan gelap, lockup horizontal, ikon persegi, ruang kosong dan ukuran minimal terdokumentasi |
| Favicon dan ikon aplikasi | SVG dan PNG 32, 192, 512 | Terbaca di 16 sampai 32 px dan tidak bergantung pada teks kecil |
| Warna | Token semantik, tema terang diprioritaskan | Nilai, fungsi, pasangan latar dan teks, uji kontras. Warna bukan satu-satunya penanda |
| Font | Dipilih Satria dengan lisensi tercatat | Mendukung bahasa Indonesia dan angka IDR, tanpa font dekoratif tambahan |
| Ikon | Pustaka outline dengan ketebalan garis konsisten | Ukuran 16, 20, 24 px, ikon tanpa teks punya label aksesibel |
| Ilustrasi | 2 sampai 3 ilustrasi orisinal: hero, keadaan kosong, dukungan | SVG, PNG, atau WebP terkompresi, tanpa stereotip, tanpa foto orang tanpa izin |
| Media dan copy | Hero, gambar OG 1200 x 630, thumbnail video, sampul artikel, teks kosong, galat, dukungan | Daftar aset (nama file, sumber, lisensi, pemilik) dan tanpa data kesehatan pribadi |

### 10.4 Token desain

Nilai token (warna, font, ukuran, spasi, radius) belum ditetapkan dan menjadi keluaran riset Satria. Yang sudah disepakati hanya aturannya:

- Tema terang diprioritaskan di P0. Mode gelap masuk P2 jika ada waktu.
- Target kontras WCAG AA: teks biasa 4,5 banding 1, teks besar 3 banding 1. Semua keadaan diuji ulang.
- Garis fokus harus terlihat.
- Warna tidak boleh jadi satu-satunya penanda status. Jangan memakai merah untuk menghukum kekambuhan dan jangan memakai hijau sebagai bukti sembuh.
- Angka rupiah memakai angka tabular.
- Frame wajib 360 atau 390 px untuk mobile dan 1440 px untuk desktop, tablet 768 px diperiksa.
- Target area sentuh utama 44 x 44 px dan animasi menghormati reduced motion.

Setelah disetujui, token dicatat di `docs/design/tokens.md`.

### 10.5 Inventaris layar dan handoff

Setiap paket punya frame desktop dan mobile, alur interaksi, serta keadaan memuat, kosong, galat, berhasil, dan nonaktif sesuai kebutuhan. Tautan Figma dicatat di Checklist WBS. Iqbal tidak perlu menunggu semua halaman selesai. Satria menyerahkan paket bertahap, dan Farros menyediakan kontrak API serta fixture sintetis. Handoff awal untuk auth dan shell boleh berupa low-fi ditambah token, hi-fi menyusul untuk QA desain.

| Paket dan tenggat | Halaman dan komponen | Keadaan kritis |
|---|---|---|
| 1.3 dan 1.4, 1 sampai 2 Des | Shell navigasi, logo, token, wireframe auth, UI kit | Menu mobile, navigasi per role, fokus, memuat, galat |
| 2.11.1 dan 2.11.2, 2 Des | Landing, artikel, kalkulator, bantuan, login, registrasi, reset, consent, profil | Tanpa login, tidak ada hasil, input tidak valid, belum verifikasi, 18 tahun ke atas |
| 2.11.3 dan 2.11.4, 3 Des | Skrining anonim dan personal, Jeda | Tanpa skor, lewati dan kembali, pemicu dan tindakan, rujukan, API mati |
| 2.11.5 dan 2.11.6, 4 Des | Nyala, kalender, dua streak, dashboard, pengaturan | Tidak diketahui, kekambuhan, opt-out, data kosong, tindakan berikutnya |
| 3.5.1 dan 3.5.2, 4 sampai 5 Des | Ruang Cerita, thread, composer, moderasi, admin | Pending, ditolak, lapor dan block, baca saja, alasan dan flag |
| 3.5.3 sampai 3.5.5, 5 sampai 6 Des | Daftar dan detail Karya, klaim, workspace pekerja dan mitra | Kuota penuh, sandbox, submit, revisi, sengketa, bukti pembayaran versus Paid |
| 3.5.6 dan 3.5.7, 6 Des | Keuangan, transaksi, utang, tujuan, impor Karya | Aktual versus estimasi, defisit, kosong, galat, persetujuan impor |
| 5.13, 10 sampai 12 Des (P1) | Level, payday, chat, booking, circle, laporan | Layak atau tidak layak, tidak tersedia, ruang privat, kanal resmi, tanpa chat klinis |

### 10.6 Struktur tampilan contoh

Ini wireframe konseptual, bukan mockup final. Satria wajib membuat komposisi Figma sendiri. Data dan kalimat contoh bersifat sintetis.

Landing atau halaman publik:
- Header berisi logo, Kenali Judol, Cara Kerja, Bantuan, Masuk.
- Tombol utama "Butuh Jeda sekarang" harus mudah ditemukan.
- Judul hero berfokus pada langkah pemulihan, bukan menakut-nakuti. Contoh: "Mulai kembali, satu langkah setiap hari."
- Hero kiri (7 dari 12 kolom): judul, teks pendek, tombol Jeda, tautan skrining anonim.
- Hero kanan (5 dari 12 kolom): ilustrasi orisinal tentang jalan terbuka atau pertumbuhan. Bukan grafis uang, kasino, atau tangkapan layar judi.
- Bagian kedua: tiga langkah (kenali diri, bangun rutinitas, pulihkan keuangan dan produktivitas).
- Bagian ketiga: kartu edukasi, bantuan resmi, FAQ, dan footer dengan tautan privasi.

Dashboard pemulihan:
- Sidebar desktop: Beranda, Nyala, Ruang Cerita, Karya, Keuangan, Bantuan. Mobile memakai navigasi bawah maksimal empat tujuan utama ditambah "Lainnya".
- Tombol Jeda selalu mudah dijangkau dan bukan modal yang menghalangi.
- 8 dari 12 kolom: "Langkah hari ini" dan check-in, tombol "Saya butuh Jeda" di sampingnya atau di bawahnya pada mobile.
- 4 dari 12 kolom: streak check-in, catatan "berdasarkan laporan Anda", tautan kalender, opsi menyembunyikan.
- 8 dari 12 kolom: tren dorongan dan tanggal tercatat. Data kosong berarti belum ada catatan, bukan nol.
- 4 dari 12 kolom: target keuangan dan pekerjaan aktif, tanpa saldo dompet atau grafik profit palsu.

Workspace Karya:
- Header berisi status dan tarif tetap.
- Tab Instruksi, Hasil, dan Diskusi (jika P1 aktif).
- Pekerja melihat submit, revisi, dan konfirmasi pembayaran. Mitra melihat review dan bukti.
- Tidak ada data kesehatan pekerja.
- Konflik kuota, pembayaran yang belum dikonfirmasi, dan akses ditolak punya pesan yang jelas.
- Panel bantuan berisi panduan sengketa dan larangan deposit.

### 10.7 Design Ready dan Design Done

Ready:
- Tujuan modul, role, FR dan kriteria penerimaan, alur, data dan field, izin, serta batas P0 dan P1 sudah disepakati.
- Referensi dan aset tercatat.

Done:
- Frame bernama dan terhubung ke prototipe.
- Komponen memakai Auto Layout dan variants.
- Tampilan mobile dan desktop ada.
- Matriks keadaan, copy, token, ikon, ekspor aset, label aksesibel, dan redline lengkap.
- Tautan bukti ada di WBS.
- Iqbal menyetujui kelayakan dan Farros mengecek keamanan dan privasi.

Organisasi Figma: `00 Cover dan Changelog`, `01 Riset dan Moodboard`, `02 Foundations`, `03 Components`, `04 Public dan Auth`, `05 Recovery`, `06 Community dan Admin`, `07 Karya`, `08 Keuangan`, `09 P1 (bersyarat)`, `10 QA dan Handoff`. Penamaan frame: `F03 / Check-in / Mobile / Default`.

Aset ke repositori: `apps/web/public/brand/` dan `apps/web/public/illustrations/`. Sumber dan lisensi di `docs/design/ASSETS.md`, nilai token yang sudah disetujui di `docs/design/tokens.md`. Jangan commit berkas Figma rahasia atau aset berlisensi tidak jelas.

QA: bandingkan staging dengan Figma di 360, 768, dan 1440. Periksa keyboard, kontras, fokus, galat form, teks panjang, keadaan kosong dan memuat, jaringan gagal, dan reduced motion. Tulis cacat dengan URL, tangkapan layar, yang diharapkan dan yang terjadi, tingkat keparahan, PIC, dan retest.

### 10.8 Pembagian milestone per anggota

| Milestone | Farros | Iqbal | Satria |
|---|---|---|---|
| M1, 4 Des | Monorepo, skema dev, auth dan guard, kontrak awal | Shell, auth dan consent, mock API | Moodboard, logo, token, pustaka Figma, VPS, CI, staging |
| M2, 9 Des | Recovery, skrining, Jeda, edukasi, feed, moderasi | Publik, Nyala, dashboard, feed, moderasi | Hi-fi recovery dan publik, handoff, copy klinis dan cadangannya |
| M3, 13 Des | Karya dan keuangan, klaim, pembayaran, impor atomik | Alur pekerja, mitra, dan keuangan | Hi-fi sosial, Karya, keuangan, admin, gate mitra, QA, fixture |
| M4, 15 Des | Uji keamanan, konkurensi, beban, P1 dengan gate | E2E dan perbaikan galat | UAT, aksesibilitas, restore dan rollback, desain P1 jika mampu |
| M5, 18 Des | Persetujuan, README, submit | Smoke produksi dan tinjauan penyamaran | Deploy, DNS dan SSL, video demo, monitoring dan runbook |

Status deliverable diperbarui di Checklist WBS dan status tugas induk diubah di tab WBS setelah semua keluaran dan bukti review selesai.
