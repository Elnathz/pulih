DO $demo$
<<uat>>
DECLARE
  profiles jsonb := current_setting('pulih.demo_profiles')::jsonb;
  partner_owner_id uuid := (profiles->>'mitra')::uuid;
  admin_id uuid := (profiles->>'admin1')::uuid;
  partner_id uuid;
BEGIN
  INSERT INTO pulih_private.partners
    (id, owner_id, display_name, description, status, demo_only, verified_by, verified_at)
  VALUES
    ('f1390001-0000-4000-8000-000000000001', partner_owner_id, 'Studio Aksara',
     'Studio konten yang membantu komunitas merapikan naskah, katalog, dan informasi kegiatan.', 'VERIFIED', true, admin_id, now())
  ON CONFLICT (owner_id) DO NOTHING;

  SELECT p.id INTO partner_id
    FROM pulih_private.partners p WHERE p.owner_id = partner_owner_id AND p.demo_only;
  IF partner_id IS NULL THEN
    RAISE EXCEPTION 'The UAT partner profile must be a sandbox profile.';
  END IF;

  INSERT INTO pulih_private.jobs
    (id, partner_id, title, description, instructions, deliverable_type, acceptance_criteria,
     estimated_minutes, reward_idr, quota, deadline_at, payment_commitment, funding_status,
     status, demo_only, reviewed_by, reviewed_at)
  VALUES
    ('f1390001-0000-4000-8000-000000000002', partner_id, 'Periksa Ejaan Artikel Edukasi',
     'Studio Aksara sedang menyiapkan artikel tentang kebiasaan digital untuk buletin komunitas. Periksa ejaan dan tanda baca, lalu catat perbaikan yang membantu pembaca memahami naskah.', 'Tulis tiga contoh perbaikan ejaan.',
     'TEXT', 'Sertakan kalimat awal dan perbaikannya.', 30, 35000, 3, now() + interval '21 days',
     'Tanpa bayaran.', 'SANDBOX_FUNDED', 'OPEN',
     true, admin_id, now()),
    ('f1390001-0000-4000-8000-000000000003', partner_id, 'Susun Teks Alternatif Ilustrasi',
     'Bantu tim Studio Aksara membuat ilustrasi pada dashboard kegiatan lebih mudah dipahami. Tulis deskripsi singkat yang menyampaikan informasi penting bagi pembaca yang memakai pembaca layar.',
     'Tulis tiga teks alternatif untuk ilustrasi navigasi, ringkasan aktivitas, dan agenda pada dashboard.',
     'TEXT', 'Teks menjelaskan isi utama setiap ilustrasi dengan ringkas.', 45, 50000, 2,
     now() + interval '21 days', 'Tanpa bayaran.',
     'SANDBOX_FUNDED', 'REVIEW', true, NULL, NULL),
    ('f1390001-0000-4000-8000-000000000004', partner_id, 'Buat Daftar Bacaan Perpustakaan',
     'Perpustakaan warga ingin menerbitkan daftar bacaan akhir pekan. Kelompokkan enam judul berdasarkan topik supaya pengunjung bisa menemukan buku sesuai minatnya.', 'Kelompokkan enam judul dalam satu dokumen.',
     'FILE', 'Kirim satu PDF berisi daftar yang sudah dikelompokkan.', 35, 40000, 4, now() + interval '21 days',
     'Tanpa bayaran.', 'SANDBOX_FUNDED', 'OPEN',
     true, admin_id, now()),
    ('f1390001-0000-4000-8000-000000000005', partner_id, 'Ringkas Panduan Hemat Energi',
     'Buat ringkasan satu halaman untuk buletin warga tentang cara menghemat listrik di rumah. Pilih langkah praktis yang bisa diterapkan dengan peralatan sehari-hari.', 'Susun satu halaman ringkasan dan tuliskan dua poin utama.',
     'TEXT_AND_FILE', 'Sertakan ringkasan tertulis dan satu berkas PDF.', 45, 50000, 4, now() + interval '21 days',
     'Tanpa bayaran.', 'SANDBOX_FUNDED', 'OPEN',
     true, admin_id, now()),
    ('f1390001-0000-4000-8000-000000000006', partner_id, 'Rapikan Daftar Kegiatan Warga',
     'Rangkum jadwal kegiatan dari pengurus lingkungan menjadi daftar agenda yang mudah dipindai warga. Urutkan berdasarkan tanggal dan cantumkan informasi penting setiap acara.',
     'Susun tiga agenda dari yang terdekat dan ringkas keterangannya.',
     'TEXT', 'Setiap agenda memuat tanggal dan satu kalimat keterangan.', 30, 35000, 4,
     now() + interval '21 days', 'Tanpa bayaran.',
     'SANDBOX_FUNDED', 'OPEN', true, admin_id, now())
  ON CONFLICT (id) DO UPDATE SET
    description = CASE WHEN jobs.description IN (
      'Tugas sandbox untuk memeriksa teks edukasi singkat.',
      'Tugas sandbox untuk menulis teks alternatif yang mudah dipahami.',
      'Tugas sandbox untuk mengurutkan daftar bacaan menurut topik.',
      'Tugas sandbox untuk merangkum kebiasaan hemat energi.',
      'Tugas sandbox untuk menyusun jadwal kegiatan komunitas dari contoh teks.'
    ) THEN EXCLUDED.description ELSE jobs.description END,
    payment_commitment = CASE WHEN jobs.payment_commitment = 'Simulasi tarif untuk UAT. Tidak ada pembayaran nyata.'
      THEN EXCLUDED.payment_commitment ELSE jobs.payment_commitment END,
    revision = jobs.revision + 1,
    updated_at = now()
  WHERE jobs.partner_id = uat.partner_id AND jobs.demo_only
    AND jobs.funding_status = 'SANDBOX_FUNDED'
    AND (jobs.payment_commitment = 'Simulasi tarif untuk UAT. Tidak ada pembayaran nyata.' OR jobs.description IN (
      'Tugas sandbox untuk memeriksa teks edukasi singkat.',
      'Tugas sandbox untuk menulis teks alternatif yang mudah dipahami.',
      'Tugas sandbox untuk mengurutkan daftar bacaan menurut topik.',
      'Tugas sandbox untuk merangkum kebiasaan hemat energi.',
      'Tugas sandbox untuk menyusun jadwal kegiatan komunitas dari contoh teks.'
    ));

END
$demo$;
