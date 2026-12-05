# Paket Validasi Pekerjaan Karya dan SOP Pembayaran (WBS 3.6 / Gate G03)

Tanggal: 5 Desember 2026
PIC: Satria (`dev-satria`)
Handoff ke: Farros (`dev-eln`, persetujuan Gate G03 dan acuan seed) dan Iqbal (`dev-iqbal`, kesesuaian copy dan label demo)
Status: Siap review Farros (mengunci dasar WBS 4.12)
Acuan: `PRD.md` F04 (`FR-04.1` sampai `FR-04.4`, tabel mitigasi risiko), `TDD.md` bagian 3.1, 4.5, 5.2, 6.2, dan 8, `AGENTS.md` bagian 4 dan 9, `D-029`, rancangan WBS 4.1, 4.3, dan 4.4, serta `apps/api/src/modules/karya/karya-rules.ts`

---

## 1. Keputusan Gate G03 (Mitra Nyata vs Mode Sandbox)

### 1.1 Kondisi aktual tim per 5 Desember 2026

Hingga 5 Desember 2026, tim Pulih belum memiliki mitra eksternal nyata yang terverifikasi maupun komitmen dana upah sungguhan untuk rilis TECHCOMFEST 2027. Sesuai prinsip kejujuran produk (`AGENTS.md` bagian 0 dan 9) dan ketentuan mitigasi risiko di `PRD.md`, Pulih dilarang mengarang nama mitra nyata, memalsukan testimoni, atau menjanjikan bayaran uang sungguhan yang tidak ada dananya.

### 1.2 Keputusan operasional rilis lomba

Untuk seluruh lingkungan demo dan penilaian TECHCOMFEST 2027, modul Karya resmi menggunakan jalur fallback **Mode Sandbox Terlabel**:

1. Seluruh akun mitra uji menggunakan profil sintetis dengan `demoOnly: true` dan `status: VERIFIED` (disetujui admin melalui alur resmi tanpa self-verification).
2. Seluruh pekerjaan contoh menggunakan `demoOnly: true` dan `fundingStatus: SANDBOX_FUNDED`, terpisah penuh dari pekerjaan live (`CONFIRMED`).
3. Label `Sandbox Demo (Simulasi)` dan pemberitahuan berikut wajib selalu tampil di kartu daftar, halaman detail, workspace pekerja, dan workspace mitra:
   - Pemberitahuan sandbox: `Pekerjaan SANDBOX (demo simulasi): tidak menjanjikan pembayaran uang sungguhan dan terpisah penuh dari pekerjaan live.`
   - Pemberitahuan bukan escrow: `Pendanaan terkonfirmasi adalah hasil verifikasi komitmen mitra, bukan saldo dompet digital atau escrow Pulih. Pembayaran dilakukan langsung oleh mitra dan dikonfirmasi oleh pekerja.`
4. Tidak ada klaim pendapatan nyata, tidak ada dompet digital, dan tidak ada penarikan dana. Sesuai `TDD.md` bagian 4.5 (pemisahan penuh saldo sandbox dari live) dan rencana WBS 4.9 (PR #45, menunggu merge ke `develop`), pembayaran pekerjaan sandbox (`demoOnly: true`) ditolak (`422`) untuk diimpor ke modul Keuangan (`POST /finance/import-karya/:paymentId`), sehingga angka simulasi tidak pernah tercampur ke catatan keuangan nyata. Impor satu kali ke Keuangan hanya aktif untuk pembayaran pekerjaan live (`CONFIRMED`) atas persetujuan eksplisit pekerja.

### 1.3 Checklist aktivasi mitra nyata (pasca-lomba atau bila mitra nyata tersedia)

Pekerjaan live (`demoOnly: false`, `fundingStatus: CONFIRMED`) hanya boleh diaktifkan jika seluruh syarat berikut terpenuhi dan disetujui Farros (Project Lead):

- Identitas badan usaha atau penanggung jawab mitra terverifikasi dan terdokumentasi di luar database publik.
- Komitmen dana upah untuk seluruh kuota (`rewardIdr x quota`) dikonfirmasi secara tertulis sebelum admin menekan `APPROVE` pada pekerjaan.
- Mitra menyepakati SOP review, batas revisi, SLA pembayaran manual, dan mekanisme sengketa pada Bagian 4 dokumen ini.
- Mitra menyepakati batas privasi (tidak meminta atau mengakses data pemulihan, kesehatan, maupun keuangan pekerja).
- Profil mitra memiliki `demoOnly: false` dan diverifikasi oleh admin selain pemilik akun mitra (`403` untuk self-verification).

---

## 2. Standar Kurasi Mitra dan Larangan Pekerjaan Karya

Aturan ini menjadi panduan admin saat meninjau pengajuan mitra (`/admin` tab Mitra) dan publikasi pekerjaan (`/admin` tab Pekerjaan), selaras dengan `karya-rules.ts` dan Rulebook Web Application:

### 2.1 Pekerjaan yang diizinkan

- Tugas digital terukur dengan ruang lingkup jelas, waktu pengerjaan masuk akal (`5` sampai `10080` menit), dan kriteria penerimaan objektif.
- Memakai tarif IDR bulat tetap (`rewardIdr`) yang tertulis sebelum pekerja mengklaim dan terkunci pada salinan assignment (`rewardSnapshot`).
- Klaim gratis tanpa potongan, tanpa uang jaminan, dan tidak bergantung pada streak bebas judi atau hasil skrining.

### 2.2 Pekerjaan yang wajib ditolak

Penegakan larangan dibagi menjadi dua lapisan agar tidak ada asumsi berlebih terhadap filter otomatis:

1. **Blokir otomatis oleh backend (`422`)** sesuai `rawHtmlPattern` dan `prohibitedKaryaPattern` di `apps/api/src/modules/karya/karya-rules.ts`:
   - Markup HTML mentah (`<`, `>`).
   - Frasa terlarang spesifik: `wajib deposit`, `deposit dulu`, `biaya pendaftaran`, `biaya daftar`, `uang jaminan`, `transfer deposit`, `referral berbayar`, `review palsu`, `ulasan palsu`, `manipulasi ulasan`, `beli bintang 5`, `slot gacor`, `link alternatif`, `bonus deposit`, `joki balik modal`, `wajib mengaku pernah berjudi`, dan `pengakuan judi wajib`.
2. **Kurasi wajib manual oleh admin (`REQUEST_CHANGES` atau `CANCEL` saat status `REVIEW`)** karena tidak dideteksi otomatis oleh regex backend dan dapat lolos ke `OPEN` bila tidak diperiksa admin:
   - Permintaan deposit, biaya pendaftaran, potongan, uang jaminan, atau transfer di muka dari pekerja yang memakai redaksi di luar daftar frasa otomatis di atas.
   - Skema referral berbayar, rekrutmen berjenjang, atau promosi situs/layanan judi online secara umum.
   - Manipulasi ulasan palsu, pembelian rating, komentar bot, atau penipuan konsumen dalam bentuk apa pun.
   - Paksaan mengungkap identitas asli di luar kebutuhan pembayaran sah atau paksaan mengaku pernah berjudi.
   - Konten SARA, pornografi, atau tautan promosi komersial yang melanggar aturan lomba.

---

## 3. Paket Contoh Pekerjaan Sintetis (Job Sample Pack)

Seluruh contoh di bawah memakai profil mitra sintetis dan enam kode keterampilan resmi pada migrasi `20261203150000_karya_foundation` (`CONTENT_WRITING`, `DATA_ENTRY`, `GRAPHIC_DESIGN`, `VIDEO_EDITING`, `ADMIN_SUPPORT`, `CUSTOMER_SUPPORT`). Semua teks sudah bersih dari HTML mentah dan frasa terlarang sehingga siap dipakai langsung sebagai seed dev/staging serta skenario UAT WBS 4.12.

### 3.1 Profil mitra sintetis acuan

| Field | Nilai sintetis |
|---|---|
| `displayName` | Studio Sintetis Aksara (Sandbox) |
| `description` | Mitra demo sintetis untuk memperagakan alur Karya Pulih: pembuatan draf, peninjauan hasil, revisi terbatas, dan simulasi bukti pembayaran tanpa uang sungguhan. |
| `demoOnly` | `true` |
| `status` | `VERIFIED` (setelah keputusan admin `APPROVE` / `PARTNER_VERIFIED`) |

### 3.2 Ringkasan 6 contoh pekerjaan

| Kode | Judul | Keterampilan (`minLevel`) | Bentuk hasil | Estimasi | Tarif simulasi (IDR) | Kuota | Batas revisi |
|---|---|---|---|---:|---:|---:|---:|
| KRY-01 | Ringkas Panduan Literasi Keuangan Rumah Tangga | `CONTENT_WRITING` (1) | `TEXT` | 45 menit | `35000` | 3 | 2 |
| KRY-02 | Rapikan Tabel Katalog Produk UMKM dari Catatan Teks | `DATA_ENTRY` (1) | `FILE` | 60 menit | `45000` | 2 | 2 |
| KRY-03 | Buat 3 Poster Edukasi Hemat Pengeluaran Harian | `GRAPHIC_DESIGN` (1) | `TEXT_AND_FILE` | 90 menit | `75000` | 2 | 2 |
| KRY-04 | Susun Naskah dan Potongan Video Edukasi 45 Detik | `VIDEO_EDITING` (2) | `TEXT_AND_FILE` | 120 menit | `95000` | 1 | 2 |
| KRY-05 | Rekap Jadwal Kegiatan Bulanan ke Lembar Kerja Terstruktur | `ADMIN_SUPPORT` (1) | `FILE` | 50 menit | `40000` | 2 | 1 |
| KRY-06 | Susun 8 Templat Balasan Ramah untuk Pertanyaan Pelanggan | `CUSTOMER_SUPPORT` (1) | `TEXT` | 40 menit | `35000` | 3 | 2 |

Catatan kuota uji race condition (TDD 5.2 / WBS 4.12): `KRY-04` sengaja memiliki `quota: 1` agar mudah dipakai menguji skenario perebutan slot terakhir (`201` untuk pemenang pertama dan `409 SLOT_UNAVAILABLE` untuk permintaan bersamaan kedua).

Catatan `skillRequirements` dan `minLevel` (acuan UAT WBS 4.12): `minLevel` pada `skillRequirements` (contohnya `KRY-04` dengan `VIDEO_EDITING` level 2) saat ini hanya bersifat label informatif. Backend belum menegakkan syarat level keterampilan saat pekerja mengklaim pekerjaan karena tabel `user_skills` baru masuk WBS 5.1 (P1), sehingga skenario UAT WBS 4.12 tidak boleh mengharapkan penolakan klaim karena level.

### 3.3 Rincian lengkap dan rubrik penerimaan per contoh pekerjaan

#### KRY-01 — Ringkas Panduan Literasi Keuangan Rumah Tangga

- `deliverableType`: `TEXT`
- `estimatedMinutes`: `45`
- `rewardIdr`: `"35000"`
- `quota`: `3`
- `revisionLimit`: `2`
- `demoOnly`: `true` (`fundingStatus`: `SANDBOX_FUNDED`)
- `skillRequirements`: `[{ "skillCode": "CONTENT_WRITING", "minLevel": 1 }]`
- `description`: `Menyusun ringkasan praktis 5 poin tentang pencatatan arus kas harian rumah tangga dengan bahasa Indonesia yang tenang, netral, dan mudah dipahami pembaca dewasa.`
- `instructions`: `1. Tulis 5 poin ringkasan pengelolaan pengeluaran harian (kebutuhan pokok, tagihan rutin, dana cadangan, batas belanja impulsif, dan evaluasi mingguan). 2. Tiap poin terdiri dari judul singkat dan penjelasan 2 sampai 3 kalimat. 3. Gunakan bahasa netral tanpa nada menghakimi dan tanpa ajakan produk finansial tertentu.`
- `acceptanceCriteria`: `1. Memuat tepat 5 poin sesuai topik instruksi. 2. Total panjang 250 sampai 500 kata dalam bahasa Indonesia baku yang rapi. 3. Tidak menyalin mentah artikel lain, tidak memuat tautan promosi, dan tidak memakai istilah yang menghakimi.`
- `paymentCommitment`: `Simulasi Sandbox: pada mode nyata, upah tetap Rp 35.000 dibayarkan langsung oleh mitra maksimal 3 hari kerja setelah kiriman disetujui, di luar sistem Pulih.`

#### KRY-02 — Rapikan Tabel Katalog Produk UMKM dari Catatan Teks

- `deliverableType`: `FILE`
- `estimatedMinutes`: `60`
- `rewardIdr`: `"45000"`
- `quota`: `2`
- `revisionLimit`: `2`
- `demoOnly`: `true` (`fundingStatus`: `SANDBOX_FUNDED`)
- `skillRequirements`: `[{ "skillCode": "DATA_ENTRY", "minLevel": 1 }]`
- `description`: `Mengubah daftar 25 item barang sintetis menjadi tabel CSV yang bersih, konsisten format harganya, dan bebas duplikasi nama produk.`
- `instructions`: `1. Buat berkas CSV dengan kolom: kode_produk, nama_produk, kategori, satuan, dan harga_idr. 2. Gunakan 25 data sintetis barang kebutuhan rumah tangga dengan angka harga bulat tanpa simbol mata uang di kolom numerik. 3. Pastikan tidak ada baris kosong di tengah tabel atau kode produk ganda. 4. Unggah 1 berkas hasil dalam format .csv (maksimal 10 MiB).`
- `acceptanceCriteria`: `1. Berkas berformat .csv valid dengan ukuran di bawah 10 MiB. 2. Memiliki tepat 5 kolom sesuai urutan instruksi dan minimal 25 baris data sintetis unik. 3. Seluruh nilai harga_idr berupa bilangan bulat positif tanpa salah ketik.`
- `paymentCommitment`: `Simulasi Sandbox: pada mode nyata, upah tetap Rp 45.000 ditransfer langsung oleh mitra maksimal 3 hari kerja setelah hasil disetujui, diikuti unggah bukti transfer.`

#### KRY-03 — Buat 3 Poster Edukasi Hemat Pengeluaran Harian

- `deliverableType`: `TEXT_AND_FILE`
- `estimatedMinutes`: `90`
- `rewardIdr`: `"75000"`
- `quota`: `2`
- `revisionLimit`: `2`
- `demoOnly`: `true` (`fundingStatus`: `SANDBOX_FUNDED`)
- `skillRequirements`: `[{ "skillCode": "GRAPHIC_DESIGN", "minLevel": 1 }]`
- `description`: `Merancang 3 poster visual rasio 4:5 bertema kebiasaan belanja sadar dan pencatatan pengeluaran harian menggunakan gaya bersih dengan kontras teks yang nyaman dibaca.`
- `instructions`: `1. Buat 3 poster rasio 4:5 (1080x1350 piksel) berformat PNG atau PDF dengan tema: catat pengeluaran kecil, bedakan butuh dan ingin, serta cek tagihan sebelum akhir bulan. 2. Gunakan aset orisinal atau bebas lisensi tanpa ilustrasi koin kasino atau simbol judi. 3. Tuliskan ringkasan konsep warna dan sumber aset di kolom teks kiriman.`
- `acceptanceCriteria`: `1. Minimal 1 berkas PNG atau PDF (boleh digabung 3 halaman PDF atau 3 berkas PNG) terunggah dengan resolusi tajam dan teks terbaca jelas. 2. Kolom teks menjelaskan konsep dan kejelasan lisensi aset. 3. Bebas elemen pemicu judi dan bebas watermark stok berbayar.`
- `paymentCommitment`: `Simulasi Sandbox: pada mode nyata, upah tetap Rp 75.000 dibayarkan mitra langsung melalui transfer bank atau e-wallet di luar Pulih maksimal 3 hari kerja setelah disetujui.`

#### KRY-04 — Susun Naskah dan Potongan Video Edukasi 45 Detik

- `deliverableType`: `TEXT_AND_FILE`
- `estimatedMinutes`: `120`
- `rewardIdr`: `"95000"`
- `quota`: `1`
- `revisionLimit`: `2`
- `demoOnly`: `true` (`fundingStatus`: `SANDBOX_FUNDED`)
- `skillRequirements`: `[{ "skillCode": "VIDEO_EDITING", "minLevel": 2 }]`
- `description`: `Menyusun naskah ringkas dan storyboard atau paket aset visual untuk video edukasi berdurasi 45 detik tentang cara mengambil jeda singkat saat dorongan belanja impulsif muncul.`
- `instructions`: `1. Tulis naskah berdurasi 45 detik (sekitar 90 sampai 110 kata) beserta pembagian adegan per 15 detik di kolom teks kiriman. 2. Lampirkan 1 berkas PDF storyboard berisi slide adegan dan daftar subtitle (ukuran maksimal 10 MiB). 3. Hindari audio atau visual sensasional yang memicu kecemasan.`
- `acceptanceCriteria`: `1. Naskah teks terstruktur dalam 3 segmen waktu (0-15, 15-30, 30-45 detik) dengan bahasa tenang. 2. Lampiran PDF storyboard valid (di bawah 10 MiB) dan sesuai isi naskah. 3. Tidak mengandung klaim medis, diagnosis, atau tautan eksternal promosi.`
- `paymentCommitment`: `Simulasi Sandbox: pada mode nyata, upah tetap Rp 95.000 dibayarkan langsung oleh mitra maksimal 3 hari kerja setelah persetujuan akhir, tanpa melalui saldo Pulih.`

#### KRY-05 — Rekap Jadwal Kegiatan Bulanan ke Lembar Kerja Terstruktur

- `deliverableType`: `FILE`
- `estimatedMinutes`: `50`
- `rewardIdr`: `"40000"`
- `quota`: `2`
- `revisionLimit`: `1`
- `demoOnly`: `true` (`fundingStatus`: `SANDBOX_FUNDED`)
- `skillRequirements`: `[{ "skillCode": "ADMIN_SUPPORT", "minLevel": 1 }]`
- `description`: `Menyusun kalender kerja bulanan sintetis untuk operasional komunitas kecil ke dalam berkas CSV atau PDF yang rapi dan mudah dipantau.`
- `instructions`: `1. Buat jadwal 4 pekan berisi minimal 12 agenda operasional sintetis (rapat mingguan, publikasi artikel, rekap administrasi, dan evaluasi bulanan). 2. Sertakan kolom pekan, tanggal, nama kegiatan, penanggung jawab sintetis, dan status rencana. 3. Unggah hasil dalam format .csv atau .pdf (maksimal 10 MiB).`
- `acceptanceCriteria`: `1. Berkas .csv atau .pdf dapat dibuka tanpa galat (di bawah 10 MiB) dengan minimal 12 baris kegiatan yang tidak bentrok tanggalnya. 2. Semua kolom wajib terisi rapi dan konsisten format tanggalnya. 3. Tidak menggunakan data pribadi orang nyata.`
- `paymentCommitment`: `Simulasi Sandbox: pada mode nyata, upah tetap Rp 40.000 ditransfer langsung oleh mitra maksimal 3 hari kerja setelah kiriman disetujui.`

#### KRY-06 — Susun 8 Templat Balasan Ramah untuk Pertanyaan Pelanggan

- `deliverableType`: `TEXT`
- `estimatedMinutes`: `40`
- `rewardIdr`: `"35000"`
- `quota`: `3`
- `revisionLimit`: `2`
- `demoOnly`: `true` (`fundingStatus`: `SANDBOX_FUNDED`)
- `skillRequirements`: `[{ "skillCode": "CUSTOMER_SUPPORT", "minLevel": 1 }]`
- `description`: `Menulis 8 templat balasan singkat dan sopan untuk layanan pelanggan usaha ritel sintetis (jam operasional, status pesanan, penukaran barang, dan keluhan keterlambatan).`
- `instructions`: `1. Susun 8 templat balasan dengan label topik di tiap nomor. 2. Tiap templat maksimal 4 kalimat, menggunakan nada empatik, jelas, dan langsung memberi langkah lanjut. 3. Jangan menyertakan nomor telepon, alamat, atau nama merek nyata.`
- `acceptanceCriteria`: `1. Berisi tepat 8 templat berbeda sesuai cakupan instruksi. 2. Bahasa Indonesia sopan, ringkas, dan tidak kaku. 3. Tidak menyertakan kontak nyata atau frasa promosi terlarang.`
- `paymentCommitment`: `Simulasi Sandbox: pada mode nyata, upah tetap Rp 35.000 dibayarkan langsung oleh mitra maksimal 3 hari kerja setelah kiriman disetujui, lalu dikonfirmasi pekerja.`

---

## 4. SOP Alur Kerja, Peninjauan, Pembayaran Manual, dan Sengketa

Alur berikut mengikuti state machine `TDD.md` bagian 5.2 dan implementasi `apps/api/src/modules/karya/`.

```mermaid
flowchart LR
  A["DRAFT (Mitra)"] --> B["REVIEW (Admin)"]
  B -->|REQUEST_CHANGES| A
  B -->|APPROVE + Funding Gate| C["OPEN (Tayang)"]
  C -->|Klaim Atomik| D["ASSIGNED / IN_PROGRESS"]
  D -->|Kirim Hasil| E["SUBMITTED / UNDER_REVIEW"]
  E -->|REVISE dalam batas| R["REVISION_REQUESTED"]
  R -->|Kirim Revisi| E
  E -->|REJECT| J["CANCELLED"]
  E -->|APPROVE| F["AWAITING_PAYMENT"]
  F -->|Mitra unggah bukti| G["PROOF_SUBMITTED"]
  G -->|Pekerja konfirmasi| H["PAID (Selesai)"]
  E -->|Buka sengketa| I["DISPUTED"]
  R -->|Buka sengketa| I
  F -->|Buka sengketa| I
  G -->|Buka sengketa| I
  I -->|Admin: PREVIOUS| K["Status Sebelumnya"]
  I -->|Admin: AWAITING_PAYMENT| F
  I -->|Admin: CANCELLED| J
```

### 4.1 Tahap publikasi dan klaim

1. Mitra menyusun draf pekerjaan (`DRAFT`) berisi deskripsi, instruksi, bentuk hasil, rubrik penerimaan, tarif bulat tetap, estimasi menit, kuota, batas revisi, tenggat masa depan, dan komitmen pembayaran.
2. Mitra mengirim draf untuk ditinjau (`DRAFT -> REVIEW`).
3. Admin memeriksa kepatuhan aturan produk dan kecocokan status pendanaan (`SANDBOX_FUNDED` untuk `demoOnly: true`; `CONFIRMED` hanya untuk mitra dan pekerjaan live `demoOnly: false`). Admin tidak boleh menyetujui pekerjaannya sendiri (`403`).
4. Pekerja mengklaim pekerjaan `OPEN` secara atomik (`ASSIGNED`). Seluruh ketentuan (`title`, `instructions`, `acceptanceCriteria`, `rewardIdr`, `deadlineAt`, `revisionLimit`, `paymentCommitment`, `demoOnly`, `fundingStatus`) disalin permanen ke snapshot assignment sehingga perubahan setelah klaim tidak merugikan pekerja.
5. Sesuai `TDD.md` bagian 4.5, hitungan klaim adalah jumlah kursi yang pernah dialokasikan. Assignment yang dibatalkan atau kedaluwarsa tidak otomatis mengembalikan kuota di MVP untuk mencegah klaim ganda; membuka slot baru harus melalui pekerjaan baru yang disetujui admin.

### 4.2 Tahap pengerjaan, kiriman, dan revisi terbatas

1. Pekerja mengirim hasil kerja berversi (`v1`, `v2`, dst., append-only) sebelum `deadlineSnapshot`:
   - `TEXT`: wajib teks polos (1 sampai 10.000 karakter) tanpa berkas.
   - `FILE`: wajib 1 sampai 5 berkas valid.
   - `TEXT_AND_FILE`: wajib teks dan minimal 1 berkas valid.
2. Aturan berkas kiriman (`TDD 8`, `D-029`, WBS 4.4 `KARYA_SUBMISSION`):
   - Maksimal `10 MiB` (`10.485.760` byte) per berkas, maksimal 5 berkas per versi.
   - Disimpan di bucket privat `pulih-private-uploads` dengan kunci yang disusun server (`karya/assignments/<assignmentId>/submissions/<uuid>-<nama-file>`), diakses lewat `POST /uploads/sign-download` berjangka pendek (maksimal 5 menit), bukan URL publik.
   - Format diizinkan: `PDF`, `PNG`, `JPEG`, `TXT`, dan `CSV` (ekstensi berbahaya seperti `.svg`, `.html`, `.exe`, `.js` serta format di luar allowlist ditolak `422`).
3. Mitra meninjau versi terbaru dalam batas SLA usulan **2 hari kerja** sejak `SUBMITTED`:
   - `APPROVE`: hasil diterima; sistem memindahkan assignment ke `APPROVED -> AWAITING_PAYMENT` dan membuat baris `job_payments` (`AWAITING`) secara atomik dalam transaksi yang sama.
   - `REVISE`: hanya boleh bila `revisionsUsed < revisionLimitSnapshot` dan wajib disertai alasan 5 sampai 1.000 karakter yang merujuk ke rubrik penerimaan.
   - `REJECT`: hanya bila hasil tidak memenuhi kriteria atau melanggar aturan, wajib disertai alasan 5 sampai 1.000 karakter. Pada implementasi MVP saat ini (`apps/api/src/modules/karya/karya.service.ts`), `REJECT` langsung memindahkan assignment ke `CANCELLED`, dan status `CANCELLED` tidak termasuk dalam `disputableStatuses` sehingga pekerja belum dapat membuka sengketa di dalam sistem setelah penolakan. Catatan terbuka untuk keputusan Farros (pemilik state machine): apakah jalur `REJECT` perlu diubah di iterasi lanjutan agar pekerja bisa menyengketakan penolakan, atau cukup ditangani lewat eskalasi manual ke admin.

### 4.3 SOP pembayaran manual dan verifikasi bukti bayar (Proof Workflow)

Pulih tidak menyimpan saldo, tidak memproses transfer otomatis, dan tidak menyediakan escrow:

1. **Pemicu pembayaran**: Segera setelah status menjadi `AWAITING_PAYMENT`, mitra berkewajiban menyelesaikan transfer upah sesuai `rewardSnapshot` langsung kepada pekerja melalui kanal pembayaran di luar Pulih dalam batas SLA usulan **3 hari kerja**.
2. **Pengunggahan bukti bayar oleh mitra (`AWAITING_PAYMENT -> PROOF_SUBMITTED`)**:
   - Mitra mengunggah bukti transfer melalui `POST /uploads/sign` (`KARYA_PAYMENT_PROOF`: format `PDF`, `PNG`, atau `JPEG`, maksimal `5 MiB` / `5.242.880` byte, rate limit 20 permintaan per 10 menit) ke bucket privat (`karya/assignments/<assignmentId>/payment-proof/<uuid>-<nama-file>`), lalu mengirim `POST /karya/assignments/:id/payment-proof` dengan nominal persis sama dengan `rewardSnapshot` (diverifikasi keberadaan objek dan ukuran aktual di server).
   - Pada mode **Sandbox**, unggahan bukti memakai berkas simulasi sintetis bertanda jelas "BUKTI SIMULASI SANDBOX" tanpa nomor rekening atau data pribadi nyata.
   - Tangkapan layar bukti transfer **tidak otomatis** menandai pembayaran lunas (`PAID`).
3. **Konfirmasi penerimaan oleh pekerja (`PROOF_SUBMITTED -> PAID`)**:
   - Pekerja memeriksa mutasi rekening atau kanal penerimaan di luar Pulih (atau memeriksa alur simulasi pada mode Sandbox), lalu menekan konfirmasi penerimaan di workspace `/karya/saya`.
   - Konfirmasi pekerja memindahkan status assignment ke `PAID` dan status `job_payments` ke `CONFIRMED` secara atomik.
   - Status `PAID` bersifat permanen dan tidak pernah dicabut bila pengguna mengalami relapse di modul pemulihan.
4. **Impor opsional ke modul Keuangan (`FR-04.4`, `TDD.md` bagian 4.5 dan 5.2, rencana WBS 4.9 / PR #45)**:
   - Hanya berlaku untuk pembayaran pekerjaan **live** (`demoOnly: false`, `fundingStatus: CONFIRMED`) yang sudah berstatus `PAID`. Pembayaran pekerjaan **Sandbox** (`demoOnly: true`) ditolak (`422`) oleh `POST /finance/import-karya/:paymentId` (direncanakan di WBS 4.9 / PR #45, menunggu merge ke `develop`) agar saldo sintetis tidak pernah muncul sebagai pemasukan nyata di buku Keuangan.
   - Atas persetujuan eksplisit pekerja (`confirmImport: true`), nominal tersebut dapat dicatat satu kali sebagai pemasukan di `/keuangan`. Sistem menjamin idempotensi lewat kunci unik `user_id + source_type (KARYA) + source_id` sehingga satu pembayaran tidak bisa diimpor dua kali.

### 4.4 SOP penanganan sengketa (Dispute Workflow)

1. **Kapan sengketa boleh dibuka**: Baik pekerja maupun mitra dapat membuka sengketa (`DISPUTED`) pada status `SUBMITTED`, `UNDER_REVIEW`, `REVISION_REQUESTED`, `AWAITING_PAYMENT`, atau `PROOF_SUBMITTED` dengan alasan minimal 10 karakter (maksimal 2.000 karakter). Status `CANCELLED` (termasuk setelah keputusan `REJECT` mitra) tidak termasuk status yang dapat membuka sengketa di sistem pada MVP saat ini.
2. **Kasus umum sengketa**:
   - Mitra melewati SLA pembayaran 3 hari kerja tanpa bukti valid.
   - Bukti transfer yang diunggah tidak sesuai nominal `rewardSnapshot` atau dana belum diterima pekerja.
   - Permintaan revisi (`REVISION_REQUESTED`) dianggap tidak sesuai rubrik penerimaan yang dikunci di snapshot, atau peninjauan tertahan melewati batas SLA pada status `SUBMITTED`/`UNDER_REVIEW`.
   - Mitra tiba-tiba meminta deposit, potongan, atau informasi sensitif di luar ketentuan.
3. **Pembekuan saat sengketa aktif**: Hanya boleh ada satu sengketa `OPEN` per assignment. Selama `DISPUTED`, aksi destruktif dan perubahan status sepihak dibekukan sampai admin meninjau bukti dan riwayat event.
4. **Resolusi oleh admin**:
   - Admin yang menangani tidak boleh merupakan pekerja maupun pemilik mitra pada assignment tersebut (`403` anti self-resolution).
   - Keputusan admin dibatasi ke tiga target aman: `PREVIOUS` (kembali ke status sebelumnya), `AWAITING_PAYMENT` (meminta mitra mengirim ulang bukti bayar yang sah), atau `CANCELLED` (dibatalkan dengan catatan audit).
   - **Tidak ada status `PAID` otomatis dari admin**; konfirmasi dana diterima tetap melalui alur bukti dan pekerja (atau penyelesaian di luar sistem dengan catatan audit jelas).

---

## 5. Batas Privasi, Pelabelan, dan Rujukan Handoff

1. **Isolasi data pekerja**: Mitra hanya dapat melihat username pekerja, kiriman hasil kerja, catatan review, status pembayaran, dan sengketa untuk assignment miliknya. Mitra tidak pernah melihat data check-in, streak, hasil skrining, catatan Jeda, utang, transaksi keuangan, atau riwayat judi pekerja (`AGENTS.md` bagian 9).
2. **Keamanan berkas**: Seluruh berkas kiriman dan bukti pembayaran disimpan di bucket privat (`pulih-private-uploads`), diakses melalui signed URL berjangka pendek setelah pemeriksaan kepemilikan di backend, dan tidak pernah dipublikasikan lewat URL permanen.
3. **Kejelasan status SLA**: Batas 2 hari kerja review dan 3 hari kerja pembayaran pada dokumen ini adalah usulan operasional baseline sesuai `PRD.md` (`FR-04.3`) yang akan disepakati tertulis dengan mitra nyata bila suatu saat mode live diaktifkan.
4. **Tindak lanjut handoff**:
   - **Farros**: Tinjau keputusan Gate G03 (fallback Sandbox terlabel), catatan terbuka state machine `REJECT -> CANCELLED` terhadap hak sengketa pekerja pada Bagian 4.2, dan 6 contoh pekerjaan pada Bagian 3; catat keputusan G03 di `docs/decisions.md` pada PR lanjutan dan pakai 6 contoh ini sebagai acuan seed dev/staging Karya.
   - **Iqbal**: Pastikan teks label sandbox dan bukan escrow pada UI Karya (WBS 4.5 dan 4.6) tetap menampilkan `fundingLabel` dan `nonEscrowNotice` dari backend tanpa disembunyikan.
   - **Satria (lanjutan WBS 4.12)**: Gunakan 6 contoh pekerjaan (`KRY-01` sampai `KRY-06`) dan alur SOP Bagian 4 sebagai dasar skenario UAT lintas peran serta bahan demo sintetis.
