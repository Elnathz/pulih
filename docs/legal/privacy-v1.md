# Kebijakan Privasi Pulih

Versi: `2026-11-30-v1`
Tanggal berlaku: 30 November 2026
Layanan: Pulih (web pendamping pemulihan dan digital wellbeing)

Kebijakan Privasi ini menjelaskan data apa saja yang dikumpulkan Pulih, bagaimana data tersebut digunakan dan dilindungi, serta hak pengguna atas datanya.

## 1. Status data sensitif dan cakupan demo kompetisi

Data yang berkaitan dengan kebiasaan pemulihan, kesehatan mental, dan catatan keuangan pribadi tergolong data pribadi yang bersifat spesifik menurut Undang-Undang Pelindungan Data Pribadi (UU PDP) di Indonesia.

Pada tahap saat ini, Pulih beroperasi khusus sebagai demo kompetisi TECHCOMFEST 2027. Pengguna dan penguji wajib memakai data sintetis dan dilarang memasukkan data identitas resmi, kondisi kesehatan nyata, informasi rekening bank nyata, atau bukti pembayaran nyata ke dalam aplikasi demo. Peluncuran untuk pengguna publik nyata memerlukan peninjauan hukum, privasi, klinis, dan operasional terpisah.

## 2. Data yang dikumpulkan dan tujuannya

Pulih menerapkan prinsip minimisasi data sesuai kebutuhan fitur:

1. Data autentikasi dan profil dasar
   - Alamat email (dikelola oleh layanan autentikasi Supabase Auth untuk pendaftaran, verifikasi email, masuk akun, dan atur ulang kata sandi). Alamat email tidak ditampilkan di ruang publik atau feed komunitas.
   - Nama samaran, zona waktu, bahasa tampilan, dan catatan waktu konfirmasi usia dewasa (18 tahun ke atas).

2. Data persetujuan (consent) dan log audit
   - Catatan persetujuan per tujuan dan versi dokumen, meliputi tujuan wajib (`terms` dan `privacy`) serta tujuan opsional (`screening`, `intervention`, `partner_summary`, dan `notifications`), lengkap dengan waktu pemberian dan waktu pencabutan.
   - Log audit untuk peristiwa penting seperti perubahan persetujuan, moderasi, perubahan peran, dan status operasional. Log audit tidak mencatat kata sandi, token sesi, isi catatan pribadi, jawaban skrining, atau pesan privat.

3. Data pemulihan dan keuangan privat (hanya saat fitur dipakai pengguna)
   - Check-in harian Nyala, pemicu, dan catatan pribadi yang dimasukkan pengguna.
   - Catatan transaksi, utang, dan tujuan menabung manual di fitur Keuangan.
   - Penyimpanan hasil skrining personal atau riwayat sesi Jeda hanya dilakukan bila pengguna secara eksplisit mengaktifkan persetujuan opsional yang sesuai.

4. Skrining anonim dan akses tanpa akun
   - Edukasi, Jeda dasar, dan Skrining anonim dapat diakses tanpa login.
   - Jawaban dan hasil Skrining anonim dihitung secara lokal di peramban pengguna dan tidak dikirim ke server maupun dicatat ke analitik.

## 3. Siapa yang dapat melihat data kamu

- Data privat pemulihan dan keuangan hanya dapat diakses oleh pemilik akun yang terautentikasi.
- Mitra Karya tidak pernah diberi akses ke data kesehatan, riwayat check-in, hasil skrining, atau catatan keuangan pengguna.
- Moderator hanya melihat konten komunitas, laporan, dan konteks minimal yang diperlukan untuk keputusan moderasi, dan tidak memiliki akses menyeluruh ke catatan konsultasi privat.
- Pulih tidak menjual data pengguna, tidak menayangkan iklan, dan tidak memasang pelacak pihak ketiga atau perekam sesi yang merekam data sensitif.

## 4. Keamanan dan penyimpanan data

- Sesi web dikelola melalui cookie terverifikasi dan verifikasi token dilakukan secara kriptografis di sisi server.
- Halaman dan respons API yang berisi data personal diberi header `no-store` agar tidak disimpan di cache publik maupun diindeks mesin pencari.
- Tabel bisnis disimpan pada skema database privat dengan pemisahan kredensial runtime dan kredensial migrasi.
- Bidang sensitif seperti catatan pribadi, pengenal keuangan, hasil skrining tersimpan, dan isi pesan dirancang memakai enkripsi tingkat aplikasi di sisi server. Pulih tidak mengklaim enkripsi ujung-ke-ujung (end-to-end encryption / E2EE).
- Lampiran operasional (jika diaktifkan pada fitur terkait) disimpan pada penyimpanan privat dan hanya diakses melalui tautan bertanda tangan berumur pendek setelah pemeriksaan kepemilikan.

## 5. Penyedia layanan pihak ketiga yang digunakan

Dalam menjalankan aplikasi demo, Pulih menggunakan penyedia infrastruktur berikut sesuai peran teknisnya:
- Supabase (autentikasi email dan basis data PostgreSQL).
- Brevo (pengiriman email transaksional untuk verifikasi akun dan atur ulang kata sandi melalui Supabase Auth).
- Vercel (hosting antarmuka web) dan VPS DEPA dengan Caddy serta Cloudflare DNS (hosting layanan API dan keamanan transport HTTPS).

## 6. Hak pengguna dan kendali persetujuan

- Melihat dan mencabut persetujuan: kamu dapat melihat persetujuan aktif dan mencabut persetujuan opsional kapan saja melalui halaman Pengaturan. Pencabutan menghentikan penyimpanan atau pembagian untuk aktivitas berikutnya, sementara catatan riwayat persetujuan dan pencabutan tetap dipertahankan untuk audit.
- Persetujuan wajib: fitur akun memerlukan persetujuan aktif atas versi terbaru Ketentuan Layanan dan Kebijakan Privasi. Tanpa keduanya, akses tetap dibatasi pada halaman pengaturan profil dan persetujuan.
- Koreksi data: kamu dapat memperbarui nama samaran dan zona waktu melalui halaman Pengaturan.
- Ekspor data dan penghapusan akun: Pulih merancang alur eksplisit untuk permintaan ekspor data dan penghapusan akun dengan tetap memperhatikan kewajiban retensi bukti operasional dan audit. Pada tahap fondasi saat ini, tombol ekspor data dan penghapusan akun mandiri masih dalam pengembangan dan belum aktif di antarmuka.

## 7. Perubahan kebijakan dan kontak

Perubahan substansial pada Kebijakan Privasi akan diterbitkan dengan nomor versi baru dan memerlukan persetujuan eksplisit sebelum berlaku.

Untuk pertanyaan privasi atau permintaan terkait data uji dalam cakupan demo kompetisi TECHCOMFEST 2027, hubungi pengelola Pulih di `senyumbersamapulih@gmail.com`.
