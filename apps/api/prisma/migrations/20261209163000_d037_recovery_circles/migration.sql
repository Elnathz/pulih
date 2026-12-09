BEGIN;

CREATE TABLE "pulih_private"."circles" (
  "id" UUID NOT NULL,
  "slug" VARCHAR(48) NOT NULL,
  "title" VARCHAR(80) NOT NULL,
  "description" TEXT NOT NULL,
  "rules" TEXT NOT NULL,
  "active" BOOLEAN NOT NULL DEFAULT true,
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "circles_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "circles_slug_key" UNIQUE ("slug"),
  CONSTRAINT "circles_slug_check" CHECK (char_length("slug") BETWEEN 2 AND 48),
  CONSTRAINT "circles_title_check" CHECK (char_length("title") BETWEEN 2 AND 80)
);

CREATE INDEX "circles_active_slug_idx"
  ON "pulih_private"."circles"("active", "slug");

CREATE TABLE "pulih_private"."circle_members" (
  "circle_id" UUID NOT NULL,
  "user_id" UUID NOT NULL,
  "joined_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "circle_members_pkey" PRIMARY KEY ("circle_id", "user_id"),
  CONSTRAINT "circle_members_circle_id_fkey" FOREIGN KEY ("circle_id") REFERENCES "pulih_private"."circles"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "circle_members_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "pulih_private"."profiles"("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

CREATE INDEX "circle_members_user_id_joined_at_idx"
  ON "pulih_private"."circle_members"("user_id", "joined_at" DESC);

ALTER TABLE "pulih_private"."posts"
  ADD COLUMN "circle_id" UUID,
  ADD CONSTRAINT "posts_circle_id_fkey" FOREIGN KEY ("circle_id") REFERENCES "pulih_private"."circles"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

CREATE INDEX "posts_circle_id_status_created_at_id_idx"
  ON "pulih_private"."posts"("circle_id", "status", "created_at" DESC, "id" DESC);

INSERT INTO "pulih_private"."circles" ("id", "slug", "title", "description", "rules", "active")
VALUES
  (
    'a7f07001-0000-4000-8000-000000000001',
    'pemulihan',
    'Lingkar Pemulihan Harian',
    'Ruang berbagi langkah kecil, pemicu harian, dan strategi menahan dorongan tanpa menghakimi.',
    'Gunakan nama samaran, hindari tautan atau kontak pribadi, dan saling dukung tanpa menghakimi kekambuhan.',
    true
  ),
  (
    'a7f07001-0000-4000-8000-000000000002',
    'keluarga',
    'Lingkar Dukungan Keluarga',
    'Diskusi sehat seputar membangun ulang kepercayaan, komunikasi jujur, dan batas aman bersama orang terdekat.',
    'Jaga privasi anggota keluarga, jangan sebut nama asli atau nomor telepon, dan fokus pada langkah komunikasi konstruktif.',
    true
  ),
  (
    'a7f07001-0000-4000-8000-000000000003',
    'keuangan',
    'Lingkar Tata Ulang Keuangan',
    'Berbagi disiplin anggaran, checklist gajian, dan cara menata cicilan tanpa pinjaman berisiko.',
    'Dilarang menawarkan pinjaman, jasa pelunasan, tautan investasi, atau meminta data rekening dan nominal pribadi orang lain.',
    true
  ),
  (
    'a7f07001-0000-4000-8000-000000000004',
    'produktivitas',
    'Lingkar Aktivitas & Karya',
    'Saling menyemangati mengisi waktu luang dengan kebiasaan baru, belajar keterampilan, dan pekerjaan sah.',
    'Bagikan pengalaman belajar dan aktivitas produktif yang sah; dilarang promosi situs judi, referral, atau tautan eksternal.',
    true
  )
ON CONFLICT ("slug") DO NOTHING;

REVOKE ALL ON
  "pulih_private"."circles",
  "pulih_private"."circle_members"
  FROM PUBLIC, anon, authenticated;

GRANT SELECT, INSERT, UPDATE ON
  "pulih_private"."circles"
  TO pulih_runtime;

GRANT SELECT, INSERT, DELETE ON
  "pulih_private"."circle_members"
  TO pulih_runtime;

COMMIT;
