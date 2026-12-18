BEGIN;

CREATE TYPE "pulih_private"."GamblingReportCategory" AS ENUM (
  'SITE_URL',
  'SOCIAL_ACCOUNT',
  'PROMO_CONTENT',
  'BANK_OR_EWALLET_ACCOUNT'
);

CREATE TYPE "pulih_private"."GamblingReportStatus" AS ENUM (
  'SUBMITTED',
  'UNDER_REVIEW',
  'NEEDS_INFO',
  'READY_TO_REPORT',
  'FORWARDED',
  'EXTERNAL_UPDATE',
  'REJECTED'
);

CREATE TYPE "pulih_private"."GamblingReportChannel" AS ENUM (
  'ADUAN_KONTEN',
  'CEK_REKENING',
  'SELF_REPORTED_OFFICIAL'
);

CREATE TYPE "pulih_private"."GamblingReportReasonCode" AS ENUM (
  'INCOMPLETE_DETAILS',
  'NOT_GAMBLING_RELATED',
  'DUPLICATE_MERGED',
  'READY_FOR_OFFICIAL_CHANNEL',
  'FORWARDED_WITH_REFERENCE',
  'EXTERNAL_STATUS_RECEIVED',
  'INVALID_OR_ABUSE',
  'OTHER'
);

CREATE TABLE "pulih_private"."gambling_reports" (
  "id" UUID NOT NULL,
  "reporter_id" UUID,
  "guest_token_hash" VARCHAR(64),
  "tracking_enabled" BOOLEAN NOT NULL DEFAULT true,
  "guest_idempotency_key" UUID,
  "guest_request_hash" VARCHAR(64),
  "category" "pulih_private"."GamblingReportCategory" NOT NULL,
  "platform" VARCHAR(80) NOT NULL,
  "target_ciphertext" TEXT NOT NULL,
  "target_hash" VARCHAR(64) NOT NULL,
  "description_ciphertext" TEXT,
  "observed_at" TIMESTAMPTZ(3) NOT NULL,
  "status" "pulih_private"."GamblingReportStatus" NOT NULL DEFAULT 'SUBMITTED',
  "revision" INTEGER NOT NULL DEFAULT 1,
  "forwarding_channel" "pulih_private"."GamblingReportChannel",
  "official_reference_ciphertext" TEXT,
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "gambling_reports_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "gambling_reports_reporter_id_fkey" FOREIGN KEY ("reporter_id") REFERENCES "pulih_private"."profiles"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "gambling_reports_actor_xor_check" CHECK (("reporter_id" IS NOT NULL) <> ("guest_token_hash" IS NOT NULL)),
  CONSTRAINT "gambling_reports_platform_check" CHECK (char_length("platform") BETWEEN 2 AND 80),
  CONSTRAINT "gambling_reports_target_hash_check" CHECK (char_length("target_hash") = 64),
  CONSTRAINT "gambling_reports_revision_check" CHECK ("revision" >= 1),
  CONSTRAINT "gambling_reports_guest_idempotency_check" CHECK (
    ("guest_idempotency_key" IS NULL AND "guest_request_hash" IS NULL)
    OR ("reporter_id" IS NULL AND "guest_idempotency_key" IS NOT NULL AND "guest_request_hash" IS NOT NULL)
  ),
  CONSTRAINT "gambling_reports_forwarded_ref_check" CHECK (
    "status" NOT IN ('FORWARDED', 'EXTERNAL_UPDATE')
    OR ("forwarding_channel" IS NOT NULL AND "official_reference_ciphertext" IS NOT NULL)
  )
);

CREATE INDEX "gambling_reports_target_hash_idx"
  ON "pulih_private"."gambling_reports"("target_hash");

CREATE INDEX "gambling_reports_status_created_at_id_idx"
  ON "pulih_private"."gambling_reports"("status", "created_at" DESC, "id" DESC);

CREATE INDEX "gambling_reports_reporter_id_created_at_id_idx"
  ON "pulih_private"."gambling_reports"("reporter_id", "created_at" DESC, "id" DESC);

CREATE UNIQUE INDEX "gambling_reports_guest_token_hash_uidx"
  ON "pulih_private"."gambling_reports"("guest_token_hash")
  WHERE "guest_token_hash" IS NOT NULL;

CREATE UNIQUE INDEX "gambling_reports_guest_idempotency_key_uidx"
  ON "pulih_private"."gambling_reports"("guest_idempotency_key")
  WHERE "guest_idempotency_key" IS NOT NULL;

CREATE TABLE "pulih_private"."report_evidences" (
  "id" UUID NOT NULL,
  "report_id" UUID NOT NULL,
  "object_key" TEXT NOT NULL,
  "mime" VARCHAR(120) NOT NULL,
  "size_bytes" INTEGER NOT NULL,
  "uploaded_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "report_evidences_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "report_evidences_object_key_key" UNIQUE ("object_key"),
  CONSTRAINT "report_evidences_report_id_fkey" FOREIGN KEY ("report_id") REFERENCES "pulih_private"."gambling_reports"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "report_evidences_size_bytes_check" CHECK ("size_bytes" > 0 AND "size_bytes" <= 5242880)
);

CREATE INDEX "report_evidences_report_id_uploaded_at_idx"
  ON "pulih_private"."report_evidences"("report_id", "uploaded_at" ASC);

CREATE TABLE "pulih_private"."report_status_histories" (
  "id" UUID NOT NULL,
  "report_id" UUID NOT NULL,
  "actor_id" UUID,
  "from_status" "pulih_private"."GamblingReportStatus",
  "to_status" "pulih_private"."GamblingReportStatus" NOT NULL,
  "reason_code" "pulih_private"."GamblingReportReasonCode" NOT NULL,
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "report_status_histories_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "report_status_histories_report_id_fkey" FOREIGN KEY ("report_id") REFERENCES "pulih_private"."gambling_reports"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "report_status_histories_actor_id_fkey" FOREIGN KEY ("actor_id") REFERENCES "pulih_private"."profiles"("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

CREATE INDEX "report_status_histories_report_id_created_at_idx"
  ON "pulih_private"."report_status_histories"("report_id", "created_at" ASC);

REVOKE ALL ON
  "pulih_private"."gambling_reports",
  "pulih_private"."report_evidences",
  "pulih_private"."report_status_histories"
  FROM PUBLIC, anon, authenticated;

GRANT SELECT, INSERT, UPDATE ON
  "pulih_private"."gambling_reports"
  TO pulih_runtime;

GRANT SELECT, INSERT ON
  "pulih_private"."report_evidences",
  "pulih_private"."report_status_histories"
  TO pulih_runtime;

COMMIT;
