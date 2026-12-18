DO $demo$
<<uat>>
DECLARE
  profiles jsonb := current_setting('pulih.demo_profiles')::jsonb;
  budi_id uuid := (profiles->>'budi')::uuid;
  sari_id uuid := (profiles->>'sari')::uuid;
  partner_owner_id uuid := (profiles->>'mitra')::uuid;
  professional_owner_id uuid := (profiles->>'professional')::uuid;
  admin_id uuid := (profiles->>'admin1')::uuid;
  partner_id uuid;
  professional_id uuid;
  finance_professional_id uuid;
  habits_professional_id uuid;
  family_professional_id uuid;
  today date := (now() AT TIME ZONE 'Asia/Jakarta')::date;
BEGIN
  SELECT p.id INTO partner_id
    FROM pulih_private.partners p WHERE p.owner_id = partner_owner_id AND p.demo_only;
  IF partner_id IS NULL THEN
    RAISE EXCEPTION 'The UAT partner profile must be a sandbox profile.';
  END IF;

  WITH candidate AS (
    SELECT j.* FROM pulih_private.jobs j
     WHERE j.id = 'f1390001-0000-4000-8000-000000000004'
       AND j.partner_id = uat.partner_id
       AND j.demo_only AND j.funding_status = 'SANDBOX_FUNDED'
       AND j.status = 'OPEN' AND j.deadline_at > now() AND j.claimed_count < j.quota
     FOR UPDATE
  ), assigned AS (
    INSERT INTO pulih_private.job_assignments
      (id, job_id, worker_id, title_snapshot, instructions_snapshot, deliverable_type_snapshot,
       criteria_snapshot, reward_snapshot, deadline_snapshot, revision_limit_snapshot,
       payment_commitment_snapshot, demo_only_snapshot, funding_status_snapshot, updated_at)
    SELECT 'f1390001-0000-4000-8000-000000000007', id, budi_id, title, instructions,
           deliverable_type, acceptance_criteria, reward_idr, deadline_at, revision_limit,
           payment_commitment, true, funding_status, now()
      FROM candidate
    ON CONFLICT DO NOTHING
    RETURNING job_id
  )
  UPDATE pulih_private.jobs j
     SET claimed_count = j.claimed_count + 1, updated_at = now()
    FROM assigned WHERE j.id = assigned.job_id;

  INSERT INTO pulih_private.professionals
    (id, user_id, display_name, category, specialties, service_scope, bio, demo_only,
     verification_status, verified_at)
  VALUES
    ('f1390002-0000-4000-8000-000000000001', professional_owner_id,
     'Arief Nugroho, S.Psi.', 'COUNSELOR',
     '["Rutinitas harian", "Pencegahan kekambuhan", "Aktivitas produktif"]',
     'Mendampingi penyusunan rutinitas harian yang stabil, rencana antisipasi saat dorongan muncul di malam hari, serta pengalihan kebiasaan ke aktivitas produktif.',
     'Konselor pemulihan kebiasaan yang berfokus pada langkah praktis sehari-hari. Membantu klien membangun kembali ritme tidur, manajemen waktu luang, dan rencana darurat saat menghadapi hari berat. Sesi awal gratis 30 menit cocok untuk berkenalan, dilanjutkan sesi lanjutan 45 menit bagi yang ingin evaluasi mingguan.',
     true, 'VERIFIED', now())
  ON CONFLICT (user_id) DO NOTHING;

  SELECT p.id INTO professional_id
    FROM pulih_private.professionals p WHERE p.user_id = professional_owner_id AND p.demo_only;
  IF professional_id IS NULL THEN
    RAISE EXCEPTION 'The UAT professional profile must be a sandbox profile.';
  END IF;

  INSERT INTO pulih_private.professionals
    (id, user_id, display_name, category, specialties, service_scope, bio, demo_only,
     verification_status, verified_at, active)
  VALUES
    ('f0600001-0000-4000-8000-000000000003', NULL,
     'Nadia Larasati, M.Psi.', 'PSYCHOLOGIST',
     '["Dukungan keluarga", "Pemulihan kepercayaan", "Komunikasi sehat"]'::jsonb,
     'Mendampingi komunikasi terbuka dengan pasangan atau keluarga, memulihkan kepercayaan secara bertahap, dan membangun sistem dukungan yang sehat di rumah.',
     'Psikolog pendamping relasi dan keluarga yang membantu proses pemulihan dampak emosional maupun konflik rumah tangga akibat kebiasaan judi online. Menyediakan ruang aman untuk menyusun batasan yang sehat bersama orang terdekat, baik lewat sesi perkenalan gratis 30 menit maupun sesi pendampingan keluarga 60 menit.',
     true, 'VERIFIED', now(), true)
  ON CONFLICT (id) DO NOTHING;

  UPDATE pulih_private.professionals AS p
     SET display_name = topic.title,
         category = topic.category::pulih_private."ProfessionalCategory",
         specialties = topic.specialties::jsonb,
         service_scope = topic.scope,
         bio = topic.bio,
         updated_at = now()
    FROM (VALUES
      (professional_id, 'Arief Nugroho, S.Psi.', 'COUNSELOR',
        '["Rutinitas harian", "Pencegahan kekambuhan", "Aktivitas produktif"]',
        'Mendampingi penyusunan rutinitas harian yang stabil, rencana antisipasi saat dorongan muncul di malam hari, serta pengalihan kebiasaan ke aktivitas produktif.',
        'Konselor pemulihan kebiasaan yang berfokus pada langkah praktis sehari-hari. Membantu klien membangun kembali ritme tidur, manajemen waktu luang, dan rencana darurat saat menghadapi hari berat. Sesi awal gratis 30 menit cocok untuk berkenalan, dilanjutkan sesi lanjutan 45 menit bagi yang ingin evaluasi mingguan.'),
      ('f0600001-0000-4000-8000-000000000001'::uuid, 'Rani Kusuma, M.Psi.', 'PSYCHOLOGIST',
        '["Kebiasaan digital", "Manajemen pemicu", "Regulasi emosi"]',
        'Pendampingan terstruktur untuk mengenali pola pemicu dorongan, menyusun strategi jeda harian, dan membangun kembali kendali atas kebiasaan digital.',
        'Psikolog pendamping yang berfokus pada pemulihan perilaku adiktif non-substansi dan kebiasaan digital pada orang dewasa. Pendekatan dilakukan secara bertahap dan non-menghakimi: sesi perkenalan 30 menit gratis untuk pemetaan situasi awal, serta sesi pendampingan mendalam 45 menit untuk menyusun rencana pengelolaan pemicu harian.'),
      ('f0600001-0000-4000-8000-000000000002'::uuid, 'Dimas Pratama, CFP', 'FINANCIAL_ADVISOR',
        '["Restrukturisasi cicilan", "Arus kas harian", "Dana darurat"]',
        'Membantu memetakan utang dan pengeluaran pasca-kerugian, menyusun urutan prioritas cicilan yang realistis, serta menata arus kas bulanan tanpa pinjaman baru.',
        'Perencana keuangan yang mendampingi pemulihan stabilitas finansial rumah tangga dan pekerja mandiri. Berpengalaman membantu klien keluar dari tekanan cicilan melalui pencatatan pengeluaran sederhana, prioritas kebutuhan pokok, dan tabungan darurat bertahap. Tersedia sesi evaluasi awal gratis 30 menit dan sesi penyusunan rencana keuangan 45 menit.'),
      ('f0600001-0000-4000-8000-000000000003'::uuid, 'Nadia Larasati, M.Psi.', 'PSYCHOLOGIST',
        '["Dukungan keluarga", "Pemulihan kepercayaan", "Komunikasi sehat"]',
        'Mendampingi komunikasi terbuka dengan pasangan atau keluarga, memulihkan kepercayaan secara bertahap, dan membangun sistem dukungan yang sehat di rumah.',
        'Psikolog pendamping relasi dan keluarga yang membantu proses pemulihan dampak emosional maupun konflik rumah tangga akibat kebiasaan judi online. Menyediakan ruang aman untuk menyusun batasan yang sehat bersama orang terdekat, baik lewat sesi perkenalan gratis 30 menit maupun sesi pendampingan keluarga 60 menit.')
    ) AS topic(id, title, category, specialties, scope, bio)
   WHERE p.id = topic.id AND p.demo_only
     AND (p.id = professional_id OR p.user_id IS NULL);

  SELECT p.id INTO finance_professional_id
    FROM pulih_private.professionals p
   WHERE p.id = 'f0600001-0000-4000-8000-000000000002'
     AND p.demo_only AND p.active AND p.verification_status = 'VERIFIED';

  SELECT p.id INTO habits_professional_id
    FROM pulih_private.professionals p
   WHERE p.id = 'f0600001-0000-4000-8000-000000000001'
     AND p.user_id IS NULL AND p.demo_only AND p.active AND p.verification_status = 'VERIFIED';

  SELECT p.id INTO family_professional_id
    FROM pulih_private.professionals p
   WHERE p.id = 'f0600001-0000-4000-8000-000000000003'
     AND p.user_id IS NULL AND p.demo_only AND p.active AND p.verification_status = 'VERIFIED';

  INSERT INTO pulih_private.availability_slots AS target
    (id, professional_id, starts_at, ends_at, kind, fee_idr, status, demo_only)
  SELECT fixture.id::uuid, fixture.owner_id, fixture.starts_at,
         fixture.starts_at + interval '30 minutes', 'FREE_INTRO', 0, 'OPEN', true
    FROM (VALUES
      ('f1390002-0000-4000-8000-000000000002', professional_id,
        (today + 2 + time '10:00') AT TIME ZONE 'Asia/Jakarta'),
      ('f1390002-0000-4000-8000-000000000003', professional_id,
        (today + 4 + time '14:00') AT TIME ZONE 'Asia/Jakarta'),
      ('f1390002-0000-4000-8000-000000000004', professional_id,
        (today + 7 + time '10:30') AT TIME ZONE 'Asia/Jakarta'),
      ('f1390002-0000-4000-8000-000000000005', finance_professional_id,
        (today + 3 + time '10:00') AT TIME ZONE 'Asia/Jakarta'),
      ('f1390002-0000-4000-8000-000000000006', finance_professional_id,
        (today + 5 + time '13:00') AT TIME ZONE 'Asia/Jakarta'),
      ('f1390002-0000-4000-8000-000000000007', finance_professional_id,
        (today + 8 + time '14:00') AT TIME ZONE 'Asia/Jakarta')
    ) AS fixture(id, owner_id, starts_at)
   WHERE fixture.owner_id IS NOT NULL
     AND NOT EXISTS (
       SELECT 1 FROM pulih_private.availability_slots s
        WHERE s.professional_id = fixture.owner_id AND s.id <> fixture.id::uuid
          AND s.status IN ('OPEN', 'HELD', 'BOOKED')
          AND s.starts_at < fixture.starts_at + interval '30 minutes'
          AND s.ends_at > fixture.starts_at
     )
  ON CONFLICT (id) DO UPDATE
  SET starts_at = EXCLUDED.starts_at, ends_at = EXCLUDED.ends_at, fee_idr = 0, updated_at = now()
  WHERE target.professional_id = EXCLUDED.professional_id AND target.demo_only
    AND target.status = 'OPEN' AND target.ends_at <= now()
    AND NOT EXISTS (SELECT 1 FROM pulih_private.appointments a WHERE a.slot_id = target.id);

  INSERT INTO pulih_private.availability_slots AS target
    (id, professional_id, starts_at, ends_at, kind, fee_idr, status, demo_only)
  SELECT fixture.id, fixture.owner_id, fixture.starts_at, fixture.starts_at + fixture.duration,
         fixture.kind, fixture.fee, 'OPEN', true
    FROM (VALUES
      ('f1390002-0000-4000-8000-000000000010'::uuid, professional_id, (today + 3 + time '09:30') AT TIME ZONE 'Asia/Jakarta',
        interval '30 minutes', 'FREE_INTRO'::pulih_private."AvailabilitySlotKind", 0),
      ('f1390002-0000-4000-8000-000000000011', professional_id, (today + 5 + time '15:00') AT TIME ZONE 'Asia/Jakarta',
        interval '45 minutes', 'PAID_EXTERNAL', 120000),
      ('f1390002-0000-4000-8000-000000000016', professional_id, (today + 6 + time '19:00') AT TIME ZONE 'Asia/Jakarta',
        interval '45 minutes', 'PAID_EXTERNAL', 120000),
      ('f1390002-0000-4000-8000-000000000012', habits_professional_id, (today + 2 + time '11:00') AT TIME ZONE 'Asia/Jakarta',
        interval '30 minutes', 'FREE_INTRO', 0),
      ('f1390002-0000-4000-8000-000000000017', habits_professional_id, (today + 3 + time '15:30') AT TIME ZONE 'Asia/Jakarta',
        interval '30 minutes', 'FREE_INTRO', 0),
      ('f1390002-0000-4000-8000-000000000013', habits_professional_id, (today + 4 + time '16:00') AT TIME ZONE 'Asia/Jakarta',
        interval '45 minutes', 'PAID_EXTERNAL', 150000),
      ('f1390002-0000-4000-8000-000000000018', habits_professional_id, (today + 6 + time '14:00') AT TIME ZONE 'Asia/Jakarta',
        interval '45 minutes', 'PAID_EXTERNAL', 150000),
      ('f1390002-0000-4000-8000-000000000014', finance_professional_id, (today + 4 + time '13:00') AT TIME ZONE 'Asia/Jakarta',
        interval '30 minutes', 'FREE_INTRO', 0),
      ('f1390002-0000-4000-8000-000000000015', finance_professional_id, (today + 6 + time '10:30') AT TIME ZONE 'Asia/Jakarta',
        interval '45 minutes', 'PAID_EXTERNAL', 100000),
      ('f1390002-0000-4000-8000-000000000019', finance_professional_id, (today + 7 + time '16:00') AT TIME ZONE 'Asia/Jakarta',
        interval '45 minutes', 'PAID_EXTERNAL', 100000),
      ('f1390002-0000-4000-8000-000000000020', family_professional_id, (today + 2 + time '13:30') AT TIME ZONE 'Asia/Jakarta',
        interval '30 minutes', 'FREE_INTRO', 0),
      ('f1390002-0000-4000-8000-000000000021', family_professional_id, (today + 4 + time '10:00') AT TIME ZONE 'Asia/Jakarta',
        interval '30 minutes', 'FREE_INTRO', 0),
      ('f1390002-0000-4000-8000-000000000022', family_professional_id, (today + 5 + time '16:30') AT TIME ZONE 'Asia/Jakarta',
        interval '60 minutes', 'PAID_EXTERNAL', 175000),
      ('f1390002-0000-4000-8000-000000000023', family_professional_id, (today + 7 + time '19:00') AT TIME ZONE 'Asia/Jakarta',
        interval '60 minutes', 'PAID_EXTERNAL', 175000)
    ) AS fixture(id, owner_id, starts_at, duration, kind, fee)
   WHERE fixture.owner_id IS NOT NULL
     AND NOT EXISTS (
       SELECT 1 FROM pulih_private.availability_slots s
       WHERE s.professional_id = fixture.owner_id AND s.id <> fixture.id
         AND s.status IN ('OPEN', 'HELD', 'BOOKED')
         AND s.starts_at < fixture.starts_at + fixture.duration AND s.ends_at > fixture.starts_at
     )
  ON CONFLICT (id) DO UPDATE
  SET starts_at = EXCLUDED.starts_at, ends_at = EXCLUDED.ends_at, fee_idr = EXCLUDED.fee_idr, updated_at = now()
  WHERE target.professional_id = EXCLUDED.professional_id AND target.demo_only
    AND target.status = 'OPEN' AND target.ends_at <= now()
    AND NOT EXISTS (SELECT 1 FROM pulih_private.appointments a WHERE a.slot_id = target.id);

  INSERT INTO pulih_private.availability_slots
    (id, professional_id, starts_at, ends_at, kind, status, demo_only)
  SELECT 'f1390002-0000-4000-8000-000000000008', professional_id, now() - interval '3 days 30 minutes',
         now() - interval '3 days', 'FREE_INTRO', 'BOOKED', true
   WHERE NOT EXISTS (
     SELECT 1 FROM pulih_private.availability_slots s
      WHERE s.professional_id = uat.professional_id AND s.status IN ('OPEN', 'HELD', 'BOOKED')
        AND s.starts_at < now() - interval '3 days'
        AND s.ends_at > now() - interval '3 days 30 minutes'
   )
  ON CONFLICT (id) DO NOTHING;

  INSERT INTO pulih_private.appointments
    (id, slot_id, professional_id, user_id, status, demo_only, requested_at, confirmed_at, completed_at)
  SELECT 'f1390002-0000-4000-8000-000000000009', s.id, s.professional_id, budi_id, 'COMPLETED',
         true, s.starts_at - interval '1 day', s.starts_at - interval '1 hour', s.ends_at
    FROM pulih_private.availability_slots s
   WHERE s.id = 'f1390002-0000-4000-8000-000000000008' AND s.demo_only AND s.status = 'BOOKED'
  ON CONFLICT DO NOTHING;

  INSERT INTO pulih_private.daily_checkins
    (id, user_id, local_date, timezone_at_entry, gambling_status, urge_level, triggers)
  SELECT ('f1390003-0000-4000-8000-00000000000' || age)::uuid, budi_id, today - age,
         'Asia/Jakarta',
         (CASE WHEN age = 6 THEN 'YES' ELSE 'NO' END)::pulih_private."GamblingStatus",
         (3 + age % 4)::smallint,
         ARRAY[CASE WHEN age % 3 = 0 THEN 'BOREDOM' ELSE 'STRESS' END]::pulih_private."CheckinTrigger"[]
    FROM generate_series(1, 7) AS days(age)
  ON CONFLICT DO NOTHING;

  INSERT INTO pulih_private.transactions
    (id, user_id, category_id, direction, amount_idr, occurred_on, updated_at)
  SELECT fixture.id::uuid, budi_id, category.id, category.direction, fixture.amount,
         today - fixture.age, now()
    FROM (VALUES
      ('f1390004-0000-4000-8000-000000000001', 'SALARY', 2400000, 5),
      ('f1390004-0000-4000-8000-000000000002', 'ESSENTIALS', 175000, 3),
      ('f1390004-0000-4000-8000-000000000003', 'BILLS', 225000, 2),
      ('f1390004-0000-4000-8000-000000000005', 'FREELANCE', 250000, 4),
      ('f1390004-0000-4000-8000-000000000006', 'ESSENTIALS', 75000, 2),
      ('f1390004-0000-4000-8000-000000000007', 'OTHER_EXPENSE', 45000, 1)
    ) AS fixture(id, code, amount, age)
    JOIN pulih_private.transaction_categories category ON category.code = fixture.code
      AND category.user_id IS NULL AND category.active
  ON CONFLICT (id) DO NOTHING;

  INSERT INTO pulih_private.financial_goals (id, user_id, name, target_idr, updated_at)
  VALUES ('f1390004-0000-4000-8000-000000000004', budi_id, 'Dana darurat (Demo)', 1500000, now())
  ON CONFLICT (id) DO NOTHING;

  INSERT INTO pulih_private.posts (id, author_id, category, body, status, created_at, updated_at)
  SELECT fixture.id::uuid, fixture.author_id, fixture.category::pulih_private."PostCategory",
         fixture.body, 'APPROVED', now() - fixture.age * interval '1 day', now()
    FROM (VALUES
      ('f1390005-0000-4000-8000-000000000001', budi_id, 'JOURNEY', '[Demo] Aku mulai menulis satu kalimat tiap malam tentang hal yang membuat hari terasa lebih ringan.', 1),
      ('f1390005-0000-4000-8000-000000000002', sari_id, 'SUPPORT', '[Demo] Saat akhir pekan terasa sepi, aku mengajak teman jalan pagi. Ada ide kegiatan sederhana lain?', 2),
      ('f1390005-0000-4000-8000-000000000003', budi_id, 'MILESTONE', '[Demo] Minggu ini aku berhasil mencatat pengeluaran selama tiga hari. Kelihatannya kecil, tapi membantuku memahami kebiasaan sendiri.', 3),
      ('f1390005-0000-4000-8000-000000000004', sari_id, 'PRODUCTIVITY', '[Demo] Aku menyisihkan 15 menit untuk merapikan meja. Setelah mulai, ternyata lebih mudah untuk lanjut.', 4),
      ('f1390005-0000-4000-8000-000000000005', budi_id, 'SUPPORT', '[Demo] Aku sedang mencoba menyiapkan satu kegiatan pengganti sebelum membuka ponsel pada malam hari.', 5),
      ('f1390005-0000-4000-8000-000000000006', sari_id, 'JOURNEY', '[Demo] Hari ini cukup berat. Aku ambil jeda, makan malam, lalu menghubungi orang yang bisa mendengarkan.', 6)
    ) AS fixture(id, author_id, category, body, age)
  ON CONFLICT (id) DO NOTHING;

  INSERT INTO pulih_private.comments (id, post_id, author_id, body, status, updated_at)
  VALUES
    ('f1390005-0000-4000-8000-000000000007', 'f1390005-0000-4000-8000-000000000001', sari_id,
     '[Demo] Menulis satu kalimat juga terasa lebih mudah buatku. Terima kasih sudah bercerita.', 'APPROVED', now()),
    ('f1390005-0000-4000-8000-000000000008', 'f1390005-0000-4000-8000-000000000002', budi_id,
     '[Demo] Aku biasanya menyiapkan sarapan sederhana atau merawat tanaman sebentar.', 'APPROVED', now())
  ON CONFLICT (id) DO NOTHING;

  INSERT INTO pulih_private.reactions (user_id, post_id)
  VALUES (sari_id, 'f1390005-0000-4000-8000-000000000001'),
         (budi_id, 'f1390005-0000-4000-8000-000000000002')
  ON CONFLICT DO NOTHING;

  INSERT INTO pulih_private.posts (id, author_id, circle_id, category, body, status, updated_at)
  SELECT ('f1390006-0000-4000-8000-' || right(c.id::text, 11) || fixture.entry)::uuid,
         fixture.author_id, c.id, fixture.category::pulih_private."PostCategory",
         fixture.body, 'APPROVED', now()
    FROM pulih_private.circles c
    CROSS JOIN (VALUES
      ('1', budi_id, 'JOURNEY', '[Demo] Pekan ini aku memilih satu rutinitas yang sanggup kulakukan setiap hari. Aku mulai dari aktivitas yang paling mudah.'),
      ('2', sari_id, 'SUPPORT', '[Demo] Kalau rutinitas itu terlewat, besok masih bisa mulai lagi. Aku sedang belajar memberi ruang buat hari yang berat.')
    ) AS fixture(entry, author_id, category, body)
   WHERE c.active AND c.id::text LIKE 'a7f07001-0000-4000-8000-00000000000%'
  ON CONFLICT (id) DO NOTHING;
END uat
$demo$;
