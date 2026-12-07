# Kebijakan Privasi Pulih

Versi: `2026-12-07-v2`
Status: Aktif untuk demo dan evaluasi kompetisi TECHCOMFEST 2027 (berlaku sejak 6 Desember 2026).

Kebijakan Privasi ini menjelaskan data apa saja yang dikumpulkan Pulih, bagaimana data tersebut digunakan dan dilindungi, serta hak pengguna atas datanya.

## 1. Status data sensitif dan cakupan demo kompetisi

Data dan informasi kesehatan serta data keuangan pribadi termasuk data pribadi yang bersifat spesifik menurut Undang-Undang Pelindungan Data Pribadi (UU PDP). Catatan pemulihan bisa memuat informasi kesehatan, sehingga Pulih memperlakukannya sebagai data sensitif.

Pulih pada tahap ini disiapkan untuk demo kompetisi TECHCOMFEST 2027. Alamat email yang dapat kamu akses digunakan untuk verifikasi dan pemulihan akun. Gunakan nama samaran untuk profil dan data sintetis saat mencoba fitur. Jangan masukkan identitas resmi, kondisi kesehatan nyata, informasi rekening bank, atau bukti pembayaran nyata ke dalam demo.

## 2. Data yang dikumpulkan dan tujuannya

Pulih membatasi data yang dikumpulkan sesuai kebutuhan fitur yang tersedia.

1. Data autentikasi dan profil dasar
   - Alamat email (dikelola oleh layanan autentikasi Supabase Auth untuk pendaftaran, verifikasi email, masuk akun, dan atur ulang kata sandi). Alamat email tidak ditampilkan di ruang publik atau feed komunitas.
   - Nama samaran, zona waktu, bahasa tampilan, dan catatan waktu konfirmasi usia dewasa (18 tahun ke atas).
   - Jika kamu memilih masuk atau mendaftar melalui Google (opsional), Supabase Auth menerima identitas akun Google dan alamat email terverifikasi untuk membuat atau menyambungkan sesi. Pulih tidak memakai nama lengkap asli atau foto profil Google untuk profil publik, dan tetap mewajibkan pemilihan nama samaran, konfirmasi usia dewasa (18 tahun ke atas), serta persetujuan dokumen di tahap onboarding.

2. Data persetujuan (consent) dan log audit
   - Catatan persetujuan per tujuan dan versi dokumen, meliputi tujuan wajib (`terms` dan `privacy`) serta tujuan opsional (`screening`, `intervention`, `partner_summary`, dan `notifications`), lengkap dengan waktu pemberian dan waktu pencabutan.
   - Log audit untuk peristiwa penting, seperti pemberian dan pencabutan persetujuan. Log audit tidak mencatat kata sandi, token sesi, isi catatan pribadi, jawaban skrining, atau pesan privat.

3. Data pemulihan dan keuangan privat (jika fitur tersedia dan kamu menggunakannya)
   - Check-in harian Nyala, pemicu, dan catatan pribadi yang dimasukkan pengguna.
   - Catatan transaksi, utang, dan tujuan menabung manual di fitur Keuangan.
   - Penyimpanan hasil skrining personal atau riwayat sesi Jeda hanya dilakukan bila pengguna secara eksplisit mengaktifkan persetujuan opsional yang sesuai.

4. Skrining anonim dan akses tanpa akun
   - Edukasi, Jeda dasar, dan Skrining anonim dirancang untuk bisa digunakan tanpa akun saat fiturnya tersedia.
   - Skrining anonim hanya menghitung jawaban dan hasil di peramban. Pulih tidak mengirimkannya ke server atau analitik.

## 3. Siapa yang dapat melihat data kamu

- Fitur pemulihan dan keuangan membatasi akses dari aplikasi ke pemilik akun yang sudah masuk. Pengelola tidak memiliki akses bebas ke catatan privat pengguna.
- Mitra Karya tidak pernah diberi akses ke data kesehatan, riwayat check-in, hasil skrining, atau catatan keuangan pengguna.
- Moderator hanya melihat konten komunitas, laporan, dan konteks minimal yang diperlukan untuk keputusan moderasi, dan tidak memiliki akses menyeluruh ke catatan konsultasi privat.
- Pulih tidak menjual data pengguna, tidak menayangkan iklan, dan tidak memasang pelacak pihak ketiga atau perekam sesi yang merekam data sensitif.

## 4. Keamanan dan penyimpanan data

- Sesi web dikelola melalui cookie terverifikasi dan verifikasi token dilakukan secara kriptografis di sisi server.
- API Pulih menggunakan `Cache-Control: no-store` pada respons privat untuk membatasi penyimpanan di cache.
- Tabel bisnis disimpan pada skema database privat dengan pemisahan kredensial runtime dan kredensial migrasi.
- Bidang sensitif seperti catatan pribadi, pengenal keuangan, hasil skrining tersimpan, dan isi pesan dirancang memakai enkripsi tingkat aplikasi di sisi server. Pulih tidak mengklaim enkripsi ujung-ke-ujung (end-to-end encryption / E2EE).
- Lampiran operasional (jika diaktifkan pada fitur terkait) disimpan pada penyimpanan privat dan hanya diakses melalui tautan bertanda tangan berumur pendek setelah pemeriksaan kepemilikan.

## 5. Penyedia layanan pihak ketiga yang digunakan

Pada lingkungan pengujian dan demo, Pulih menggunakan penyedia berikut untuk menyiapkan dan menjalankan layanan.
- Supabase (autentikasi email dan basis data PostgreSQL).
- Brevo (pengiriman email transaksional untuk verifikasi akun dan atur ulang kata sandi melalui Supabase Auth).
- VPS DEPA (hosting aplikasi web Next.js, layanan API, dan reverse proxy Caddy dengan enkripsi HTTPS; lihat D-027).
- Cloudflare (pengelolaan DNS domain Pulih).
- Google (penyedia autentikasi OAuth opsional bila kamu memilih masuk atau mendaftar dengan akun Google melalui Supabase Auth).

## 6. Hak pengguna dan kendali persetujuan

- Persetujuan awal: setelah verifikasi email dan pembuatan profil, kamu dapat membuka kedua dokumen dan menyetujui masing-masing versi yang ditampilkan. Persetujuan aktif atas kedua dokumen diperlukan untuk menggunakan fitur akun. Akses publik, penyiapan profil, dan pengaturan persetujuan dikecualikan dari syarat ini.
- Persetujuan opsional: kamu dapat meminta pencabutan melalui kontak pengelola jika pengaturannya belum tersedia di demo. Pencabutan menghentikan pemrosesan berikutnya untuk tujuan tersebut. Pulih menyimpan catatan pemberian dan pencabutan untuk audit.
- Koreksi, akses, ekspor, atau penghapusan: ajukan permintaan melalui kontak pengelola. Pulih perlu memverifikasi pemilik akun sebelum menindaklanjuti permintaan. Ekspor dan penghapusan mandiri masih dalam pengembangan.

## 7. Penyimpanan dan penghapusan

Pulih memakai data sintetis akun demo untuk menjalankan dan menguji alur aplikasi kompetisi TECHCOMFEST 2027. Data skrining anonim hanya diproses di memori peramban tanpa catatan server. Data pemulihan dan keuangan personal disimpan sampai pengguna mengajukan permintaan penghapusan terverifikasi (target pembersihan maksimal 30 hari), sedangkan metadata audit dan moderasi tanpa teks sensitif disimpan paling lama 180 hari (default rekayasa pilot sintetis, lihat [TDD bagian 8.1](../TDD.md#81-usulan-retensi)).

> Setelah periode evaluasi dan final kompetisi TECHCOMFEST 2027 selesai, data uji sintetis pada lingkungan demo dapat dibersihkan secara berkala oleh pengelola.

## 8. Perubahan kebijakan dan kontak

Jika kebijakan ini berubah secara substansial, Pulih menerbitkan versi baru dan menjelaskan perubahannya. Jika perubahan memerlukan persetujuan, Pulih meminta persetujuan sebelum memproses data untuk tujuan tersebut.

Tim Pulih mengelola data demo TECHCOMFEST 2027. Untuk pertanyaan atau permintaan terkait data uji, hubungi `senyumbersamapulih@gmail.com`. Sebutkan jenis permintaan dan akun yang dimaksud. Jangan kirim kata sandi, kode verifikasi, dokumen identitas, atau catatan sensitif melalui email.
