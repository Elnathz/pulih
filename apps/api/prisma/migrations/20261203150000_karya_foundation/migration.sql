BEGIN;

CREATE TYPE "pulih_private"."PartnerStatus" AS ENUM ('PENDING', 'VERIFIED', 'SUSPENDED');
CREATE TYPE "pulih_private"."JobDeliverableType" AS ENUM ('TEXT', 'FILE', 'TEXT_AND_FILE');
CREATE TYPE "pulih_private"."JobFundingStatus" AS ENUM ('UNFUNDED', 'SANDBOX_FUNDED', 'CONFIRMED');
CREATE TYPE "pulih_private"."JobStatus" AS ENUM ('DRAFT', 'REVIEW', 'OPEN', 'CLOSED', 'CANCELLED');

CREATE TABLE "pulih_private"."partners" (
  "id" UUID NOT NULL,
  "owner_id" UUID NOT NULL,
  "display_name" VARCHAR(120) NOT NULL,
  "description" TEXT NOT NULL,
  "demo_only" BOOLEAN NOT NULL DEFAULT true,
  "status" "pulih_private"."PartnerStatus" NOT NULL DEFAULT 'PENDING',
  "verified_by" UUID,
  "verified_at" TIMESTAMPTZ(3),
  "review_reason_code" VARCHAR(64),
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "partners_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "partners_owner_id_key" UNIQUE ("owner_id"),
  CONSTRAINT "partners_owner_id_fkey" FOREIGN KEY ("owner_id") REFERENCES "pulih_private"."profiles"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "partners_verified_by_fkey" FOREIGN KEY ("verified_by") REFERENCES "pulih_private"."profiles"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "partners_display_name_length_check" CHECK (char_length("display_name") BETWEEN 2 AND 120),
  CONSTRAINT "partners_description_length_check" CHECK (char_length("description") BETWEEN 10 AND 1000)
);

CREATE INDEX "partners_status_created_at_id_idx"
  ON "pulih_private"."partners"("status", "created_at" DESC, "id" DESC);

CREATE TABLE "pulih_private"."skills" (
  "id" UUID NOT NULL,
  "code" VARCHAR(48) NOT NULL,
  "name" VARCHAR(100) NOT NULL,
  "active" BOOLEAN NOT NULL DEFAULT true,
  CONSTRAINT "skills_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "skills_code_key" UNIQUE ("code")
);

CREATE TABLE "pulih_private"."jobs" (
  "id" UUID NOT NULL,
  "partner_id" UUID NOT NULL,
  "title" VARCHAR(160) NOT NULL,
  "description" TEXT NOT NULL,
  "instructions" TEXT NOT NULL,
  "deliverable_type" "pulih_private"."JobDeliverableType" NOT NULL,
  "acceptance_criteria" TEXT NOT NULL,
  "estimated_minutes" INTEGER NOT NULL,
  "reward_idr" BIGINT NOT NULL,
  "quota" INTEGER NOT NULL,
  "claimed_count" INTEGER NOT NULL DEFAULT 0,
  "deadline_at" TIMESTAMPTZ(3) NOT NULL,
  "revision_limit" INTEGER NOT NULL DEFAULT 2,
  "payment_commitment" TEXT NOT NULL,
  "funding_status" "pulih_private"."JobFundingStatus" NOT NULL DEFAULT 'UNFUNDED',
  "status" "pulih_private"."JobStatus" NOT NULL DEFAULT 'DRAFT',
  "demo_only" BOOLEAN NOT NULL DEFAULT true,
  "revision" INTEGER NOT NULL DEFAULT 1,
  "reviewed_by" UUID,
  "reviewed_at" TIMESTAMPTZ(3),
  "review_reason_code" VARCHAR(64),
  "review_note" VARCHAR(500),
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "jobs_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "jobs_partner_id_fkey" FOREIGN KEY ("partner_id") REFERENCES "pulih_private"."partners"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "jobs_reviewed_by_fkey" FOREIGN KEY ("reviewed_by") REFERENCES "pulih_private"."profiles"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "jobs_title_length_check" CHECK (char_length("title") BETWEEN 5 AND 160),
  CONSTRAINT "jobs_estimated_minutes_check" CHECK ("estimated_minutes" BETWEEN 5 AND 10080),
  CONSTRAINT "jobs_reward_idr_check" CHECK ("reward_idr" >= 0),
  CONSTRAINT "jobs_quota_check" CHECK ("quota" BETWEEN 1 AND 1000),
  CONSTRAINT "jobs_claimed_count_check" CHECK ("claimed_count" >= 0 AND "claimed_count" <= "quota"),
  CONSTRAINT "jobs_revision_limit_check" CHECK ("revision_limit" BETWEEN 0 AND 5),
  CONSTRAINT "jobs_revision_positive_check" CHECK ("revision" > 0)
);

CREATE INDEX "jobs_status_deadline_at_id_idx"
  ON "pulih_private"."jobs"("status", "deadline_at" ASC, "id" ASC);
CREATE INDEX "jobs_partner_id_created_at_id_idx"
  ON "pulih_private"."jobs"("partner_id", "created_at" DESC, "id" DESC);

CREATE TABLE "pulih_private"."job_skill_requirements" (
  "job_id" UUID NOT NULL,
  "skill_id" UUID NOT NULL,
  "min_level" SMALLINT NOT NULL DEFAULT 1,
  CONSTRAINT "job_skill_requirements_pkey" PRIMARY KEY ("job_id", "skill_id"),
  CONSTRAINT "job_skill_requirements_job_id_fkey" FOREIGN KEY ("job_id") REFERENCES "pulih_private"."jobs"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "job_skill_requirements_skill_id_fkey" FOREIGN KEY ("skill_id") REFERENCES "pulih_private"."skills"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "job_skill_requirements_min_level_check" CHECK ("min_level" BETWEEN 1 AND 4)
);

INSERT INTO "pulih_private"."skills" ("id", "code", "name", "active") VALUES
  ('8a100000-0000-4000-8000-000000000001', 'CONTENT_WRITING', 'Penulisan Konten', true),
  ('8a100000-0000-4000-8000-000000000002', 'DATA_ENTRY', 'Entri & Rapikan Data', true),
  ('8a100000-0000-4000-8000-000000000003', 'GRAPHIC_DESIGN', 'Desain Grafis Dasar', true),
  ('8a100000-0000-4000-8000-000000000004', 'VIDEO_EDITING', 'Penyuntingan Video Singkat', true),
  ('8a100000-0000-4000-8000-000000000005', 'ADMIN_SUPPORT', 'Dukungan Administrasi', true),
  ('8a100000-0000-4000-8000-000000000006', 'CUSTOMER_SUPPORT', 'Layanan Pelanggan Teks', true)
ON CONFLICT ("code") DO NOTHING;

REVOKE ALL ON
  "pulih_private"."partners",
  "pulih_private"."skills",
  "pulih_private"."jobs",
  "pulih_private"."job_skill_requirements"
  FROM PUBLIC, anon, authenticated;

GRANT SELECT ON "pulih_private"."skills" TO pulih_runtime;
GRANT SELECT, INSERT, UPDATE ON
  "pulih_private"."partners",
  "pulih_private"."jobs"
  TO pulih_runtime;
GRANT SELECT, INSERT, DELETE ON
  "pulih_private"."job_skill_requirements"
  TO pulih_runtime;

COMMIT;
