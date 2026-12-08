# Rancangan WBS 2.7.1 Kenali Diri

Status rancangan untuk persetujuan Farros. Dasar PRD FR-09.1 dan FR-09.2, TDD 3.3, 4.3, 5.1, 6.2, 8 dan T09, serta D-017 hingga D-021.

## Tujuan dan batas

Iqbal membutuhkan kontrak untuk WBS 2.8 agar pengguna bisa membuka refleksi tanpa akun, tanpa skor, dan tanpa mengirim jawaban. Gate G02 untuk instrumen dan reviewer profesional masih `Belum mulai` saat rancangan ini dibuat. Kontrak perlu menyatakan mode yang tersedia secara eksplisit.

Penyimpanan hasil personal baru dibuka setelah instrumen, terjemahan, izin penggunaan, aturan skor, interpretasi, dan cara menangani data disetujui. Hasil tidak dipakai untuk membuka Karya, menentukan hak pengguna, atau memberi diagnosis.

## Pendekatan

1. **Mulai dari refleksi tanpa skor.** Rilis satu kontrak publik yang bisa dipakai Iqbal sekarang. Tunda skema penilaian dan pemrosesan jawaban sampai G02 menyediakan instrumen yang nyata. Pisahkan tahap ini dari pekerjaan instrumen personal di Checklist 2.7.1.
2. **Bangun semua rute dan tabel sekaligus dengan fitur dimatikan.** Pendekatan ini menyiapkan lebih banyak kode, tetapi format instrumen, pemetaan jawaban, dan tes pembanding masih belum bisa ditentukan dari bukti yang ada.

Pendekatan 1 mengikuti arahan untuk memulai dari jalur yang aman. Tabel dan rute penyimpanan masuk pada tahap persetujuan instrumen, ketika keduanya punya data dan kriteria penerimaan yang bisa diverifikasi.

## Tahap A untuk WBS 2.8

- `GET /api/v1/screening/instruments/current` terbuka untuk guest. Respons `200` berisi `{ "data": { "mode": "REFLECTION_ONLY" } }`. `mode` menentukan cabang UI. Endpoint mengembalikan respons ini tanpa membaca basis data dan memakai aturan cache API yang sudah berlaku.
- Web menyediakan refleksi tanpa skor dan rujukan. Jika API gagal, web memakai alur refleksi statis. Teks pertanyaan atau pilihan refleksi disepakati bersama pemilik konten dan desain pada WBS 2.8 dan 2.12.
- Web menyimpan isian refleksi di memori halaman saja. Jawaban dan hasil tidak masuk API, query string, penyimpanan browser, analitik, atau session replay. Kontrak tahap ini tidak menyediakan operasi simpan atau riwayat percobaan. Konfigurasi versi consent `screening` tetap tidak diaktifkan untuk tahap ini.
- Perubahan backend meliputi modul dan controller screening, DTO respons, registrasi di `AppModule`, tes HTTP, OpenAPI, katalog TDD, dan handoff Iqbal. Tahap ini tidak memerlukan migrasi. `dev-eln` sedang dipakai PR #15, jadi perubahan persiapan dan implementasi dipisah dari PR Jeda.

## Tahap B setelah G02

- `screening_instruments` berada di skema privat. Identitas versi unik berdasarkan `(code, version, locale)`. Satu instrumen utama dipilih untuk setiap bahasa melalui konfigurasi rilis eksplisit. Versi yang sudah dipublikasikan tidak diedit. Penggantian memakai versi baru dan versi lama tetap dapat dirujuk oleh riwayat.
- Hanya versi dengan persetujuan profesional yang terdokumentasi, izin penggunaan, sumber, konfigurasi, dan fixture skor yang sah masuk katalog publik sebagai `APPROVED_INSTRUMENT`. Tanpa kandidat valid yang cocok dengan konfigurasi, respons tetap `REFLECTION_ONLY`. Backend hanya memublikasikan daftar field yang diperlukan untuk menghitung hasil anonim di peramban.
- `POST /api/v1/screening/attempts` ditambahkan saat penyimpanan personal dibuka. `USER` aktif, profil sendiri, consent wajib, versi instrumen yang aktif, dan consent opsional `screening` dengan versi dokumen yang berlaku diperiksa server. Permintaan simpan juga meminta pilihan eksplisit pengguna. Versi instrumen dan versi dokumen consent diperiksa secara terpisah.
- Cadangan untuk perlombaan tetap mode refleksi selama G02 belum terpenuhi. Setelah G02, rilis penilaian anonim dan penyimpanan personal dievaluasi terpisah. Penyimpanan tetap nonaktif sampai persyaratan privasinya disetujui. Persetujuan tidak diciptakan dari `saveConsent` di body. Simpan dan pencabutan memakai penguncian profil yang sama seperti `ConsentService`. `Idempotency-Key` UUID menjaga retry. Key yang sama dengan payload berbeda menghasilkan `409`. Jika perlu fingerprint jawaban, gunakan HMAC dengan konteks khusus dan masa simpan ledger terbatas. Jawaban tidak masuk ledger atau audit.
- Scoring hanya memakai algoritme versi yang telah disetujui dan diuji dengan fixture resmi. Backend menghitung ulang dari jawaban yang diproses sementara. `screening_attempts` menyimpan ID pemilik, versi instrumen, ID consent, waktu, dan hasil minimal terenkripsi. Skor dan interpretasi sensitif tidak disimpan dalam kolom plaintext atau log. `GET /screening/attempts` mengambil riwayat milik sendiri dengan paginasi dan `no-store`.
- Pencabutan menghentikan simpan baru. Sebelum mengaktifkan hasil personal, Farros menetapkan aturan akses riwayat setelah pencabutan atau penggantian versi consent, masa simpan dan penghapusan, serta apakah permintaan hapus per hasil ditangani lewat pengaturan akun. Runtime hanya mendapat hak yang diperlukan. Migrasi dev dan aktivasi dinilai sebagai langkah rollout tersendiri.

## Verifikasi dan handoff

1. Tahap A dimulai dari tes HTTP guest tanpa token. Verifikasi mode dan field persis, header cache, serta bahwa endpoint simpan dan riwayat belum tersedia. Regenerasi kontrak dan jalankan lint, typecheck, tes, E2E, dan build.
2. Handoff WBS 2.8 mencatat cara memilih fallback dan uji jaringan browser yang membuktikan jawaban tidak keluar. WBS 2.7.1 tetap terbuka untuk versioning dan penyimpanan personal sampai G02 serta tes yang terkait terpenuhi.
3. Tahap B memerlukan tes kandidat tidak disetujui atau kedaluwarsa, consent hilang atau dicabut, simpan serentak dengan pencabutan, retry, pemilik berbeda, enkripsi hasil, dan fixture perhitungan versi instrumen. Uji PostgreSQL memakai data sintetis di database tes terpisah.
