BEGIN;

CREATE TYPE "pulih_private"."InterventionTemplateStatus" AS ENUM ('DRAFT', 'APPROVED', 'ARCHIVED');

CREATE TABLE "pulih_private"."intervention_templates" (
  "id" UUID NOT NULL,
  "trigger_code" "pulih_private"."CheckinTrigger" NOT NULL,
  "version" INTEGER NOT NULL,
  "title" VARCHAR(120) NOT NULL,
  "steps_json" JSONB NOT NULL,
  "support_options_json" JSONB NOT NULL,
  "high_distress_threshold" SMALLINT NOT NULL DEFAULT 8,
  "clinical_reviewed" BOOLEAN NOT NULL DEFAULT false,
  "reviewed_at" TIMESTAMPTZ(3),
  "source_url" TEXT NOT NULL,
  "status" "pulih_private"."InterventionTemplateStatus" NOT NULL DEFAULT 'DRAFT',
  CONSTRAINT "intervention_templates_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "intervention_templates_version_check" CHECK ("version" > 0),
  CONSTRAINT "intervention_templates_steps_check" CHECK (
    jsonb_typeof("steps_json") = 'array' AND jsonb_array_length("steps_json") > 0
  ),
  CONSTRAINT "intervention_templates_support_check" CHECK (
    jsonb_typeof("support_options_json") = 'array' AND jsonb_array_length("support_options_json") > 0
  ),
  CONSTRAINT "intervention_templates_threshold_check" CHECK ("high_distress_threshold" BETWEEN 1 AND 10),
  CONSTRAINT "intervention_templates_clinical_review_check" CHECK (
    NOT "clinical_reviewed" OR "reviewed_at" IS NOT NULL
  ),
  CONSTRAINT "intervention_templates_source_url_check" CHECK ("source_url" ~ '^https://')
);

CREATE UNIQUE INDEX "intervention_templates_trigger_code_version_key"
  ON "pulih_private"."intervention_templates"("trigger_code", "version");

CREATE UNIQUE INDEX "intervention_templates_one_approved_per_trigger_key"
  ON "pulih_private"."intervention_templates"("trigger_code")
  WHERE "status" = 'APPROVED';

CREATE TABLE "pulih_private"."intervention_sessions" (
  "id" UUID NOT NULL,
  "user_id" UUID NOT NULL,
  "template_id" UUID NOT NULL,
  "trigger_code" "pulih_private"."CheckinTrigger" NOT NULL,
  "before_level" SMALLINT,
  "after_level" SMALLINT,
  "chosen_actions" JSONB NOT NULL DEFAULT '[]'::jsonb,
  "skipped_steps" BOOLEAN NOT NULL DEFAULT false,
  "ready_for_karya" BOOLEAN NOT NULL DEFAULT false,
  "consent_id" UUID NOT NULL,
  "completed_at" TIMESTAMPTZ(3),
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "intervention_sessions_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "intervention_sessions_user_id_fkey" FOREIGN KEY ("user_id")
    REFERENCES "pulih_private"."profiles"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "intervention_sessions_template_id_fkey" FOREIGN KEY ("template_id")
    REFERENCES "pulih_private"."intervention_templates"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "intervention_sessions_consent_id_fkey" FOREIGN KEY ("consent_id")
    REFERENCES "pulih_private"."consents"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "intervention_sessions_before_level_check" CHECK (
    "before_level" IS NULL OR "before_level" BETWEEN 0 AND 10
  ),
  CONSTRAINT "intervention_sessions_after_level_check" CHECK (
    "after_level" IS NULL OR "after_level" BETWEEN 0 AND 10
  ),
  CONSTRAINT "intervention_sessions_chosen_actions_check" CHECK (
    jsonb_typeof("chosen_actions") = 'array'
  )
);

CREATE INDEX "intervention_sessions_user_id_created_at_id_idx"
  ON "pulih_private"."intervention_sessions"("user_id", "created_at", "id");

INSERT INTO "pulih_private"."intervention_templates" (
  "id",
  "trigger_code",
  "version",
  "title",
  "steps_json",
  "support_options_json",
  "high_distress_threshold",
  "clinical_reviewed",
  "reviewed_at",
  "source_url",
  "status"
) VALUES
(
  '6b0f1b60-2c4d-4d8e-9f11-000000000001',
  'MONEY_STRESS',
  1,
  'Jeda saat tekanan uang atau utang',
  '[
    {"stepId":"money-pause","title":"Tunda keputusan keuangan 10 menit","description":"Letakkan ponsel sejenak. Tarik napas perlahan sebelum membuka aplikasi pembayaran atau situs apa pun.","optional":true},
    {"stepId":"money-reality","title":"Ingat bahwa taruhan tidak menutup utang","description":"Mencoba mengejar kekalahan justru memperbesar beban tagihan. Fokus pada uang yang masih aman hari ini.","optional":true},
    {"stepId":"money-list","title":"Catat satu kebutuhan pokok hari ini","description":"Tulis satu kebutuhan mendesak atau tagihan nyata yang bisa ditangani bertahap tanpa spekulasi.","optional":true}
  ]'::jsonb,
  '[
    {"code":"SELF_FINANCE_PLAN","label":"Susun catatan keuangan manual saat kondisi sudah tenang","route":"/keuangan"},
    {"code":"OFFICIAL_HELP","label":"Lihat daftar kanal bantuan resmi","route":"/bantuan"}
  ]'::jsonb,
  8,
  false,
  NULL,
  'https://www.who.int/news-room/fact-sheets/detail/gambling',
  'APPROVED'
),
(
  '6b0f1b60-2c4d-4d8e-9f11-000000000002',
  'STRESS',
  1,
  'Jeda saat stres atau emosi berat',
  '[
    {"stepId":"stress-breathe","title":"Atur napas perlahan","description":"Tarik napas 4 hitungan, tahan 4 hitungan, lalu hembuskan perlahan 6 hitungan sebanyak 3 kali.","optional":true},
    {"stepId":"stress-ground","title":"Alihkan perhatian ke sekitar","description":"Sebutkan 3 benda yang terlihat di ruangan dan rasakan pijakan kaki di lantai untuk menurunkan ketegangan.","optional":true},
    {"stepId":"stress-step-away","title":"Jauhkan perangkat sejenak","description":"Minum air putih atau keluar ruangan beberapa menit sampai dorongan mulai mereda.","optional":true}
  ]'::jsonb,
  '[
    {"code":"TRUSTED_CONTACT","label":"Hubungi teman atau keluarga tepercaya","route":"/bantuan"},
    {"code":"OFFICIAL_HELP","label":"Akses layanan konseling dan rujukan resmi","route":"/bantuan"}
  ]'::jsonb,
  8,
  false,
  NULL,
  'https://www.who.int/news-room/fact-sheets/detail/gambling',
  'APPROVED'
),
(
  '6b0f1b60-2c4d-4d8e-9f11-000000000003',
  'BOREDOM',
  1,
  'Jeda saat bosan atau waktu luang',
  '[
    {"stepId":"boredom-switch","title":"Ganti posisi dan ruangan","description":"Berdiri dari tempat duduk, peregangan singkat, atau jalan sebentar selama 5 menit.","optional":true},
    {"stepId":"boredom-mute","title":"Tutup tab dan matikan notifikasi pemicu","description":"Tutup browser atau media sosial yang menampilkan iklan maupun promosi permainan.","optional":true},
    {"stepId":"boredom-task","title":"Pilih satu aktivitas singkat 15 menit","description":"Kerjakan hal ringan yang jelas hasilnya, seperti merapikan meja, membaca materi edukasi, atau menyiapkan rencana besok.","optional":true}
  ]'::jsonb,
  '[
    {"code":"READ_EDUCATION","label":"Baca materi edukasi Kenali Judol","route":"/edukasi"},
    {"code":"OFFICIAL_HELP","label":"Lihat daftar kanal bantuan resmi","route":"/bantuan"}
  ]'::jsonb,
  8,
  false,
  NULL,
  'https://www.who.int/news-room/fact-sheets/detail/gambling',
  'APPROVED'
),
(
  '6b0f1b60-2c4d-4d8e-9f11-000000000004',
  'PEER_INVITATION',
  1,
  'Jeda saat ada ajakan teman atau lingkungan',
  '[
    {"stepId":"peer-delay","title":"Jangan balas segera","description":"Beri jeda sebelum membalas pesan atau ajakan. Kamu tidak wajib langsung menjawab.","optional":true},
    {"stepId":"peer-script","title":"Pakai jawaban singkat untuk menolak","description":"Gunakan kalimat sederhana seperti: Maaf, aku sedang tidak ikut dulu hari ini.","optional":true},
    {"stepId":"peer-leave","title":"Keluar dari percakapan pemicu","description":"Senyapkan sementara obrolan yang membicarakan taruhan dan pindah ke aktivitas lain.","optional":true}
  ]'::jsonb,
  '[
    {"code":"COMMUNITY_READ","label":"Baca pengalaman pemulihan di Ruang Cerita","route":"/cerita"},
    {"code":"OFFICIAL_HELP","label":"Lihat daftar kanal bantuan resmi","route":"/bantuan"}
  ]'::jsonb,
  8,
  false,
  NULL,
  'https://www.who.int/news-room/fact-sheets/detail/gambling',
  'APPROVED'
),
(
  '6b0f1b60-2c4d-4d8e-9f11-000000000005',
  'OTHER',
  1,
  'Jeda umum saat dorongan muncul',
  '[
    {"stepId":"other-stop","title":"Berhenti sejenak dari layar","description":"Tutup aplikasi yang memicu dorongan dan letakkan ponsel di luar jangkauan tangan selama beberapa menit.","optional":true},
    {"stepId":"other-breathe","title":"Tarik napas pelan dan amati dorongan","description":"Dorongan biasanya naik lalu turun seperti gelombang jika tidak segera diikuti.","optional":true},
    {"stepId":"other-support","title":"Pilih langkah bantuan terdekat","description":"Hubungi orang tepercaya atau buka daftar layanan bantuan resmi jika dorongan terasa berat.","optional":true}
  ]'::jsonb,
  '[
    {"code":"READ_EDUCATION","label":"Baca panduan Kenali Judol","route":"/edukasi"},
    {"code":"OFFICIAL_HELP","label":"Lihat daftar kanal bantuan resmi","route":"/bantuan"}
  ]'::jsonb,
  8,
  false,
  NULL,
  'https://www.who.int/news-room/fact-sheets/detail/gambling',
  'APPROVED'
);

REVOKE ALL ON "pulih_private"."intervention_templates", "pulih_private"."intervention_sessions"
  FROM PUBLIC, anon, authenticated;
GRANT SELECT ON "pulih_private"."intervention_templates" TO pulih_runtime;
GRANT SELECT, INSERT ON "pulih_private"."intervention_sessions" TO pulih_runtime;

COMMIT;
