BEGIN;

CREATE TYPE "pulih_private"."JobReviewDecision" AS ENUM (
  'APPROVE',
  'REVISE',
  'REJECT'
);

CREATE TYPE "pulih_private"."JobPaymentStatus" AS ENUM (
  'AWAITING',
  'PROOF_SUBMITTED',
  'CONFIRMED',
  'DISPUTED'
);

CREATE TYPE "pulih_private"."JobDisputeStatus" AS ENUM (
  'OPEN',
  'RESOLVED'
);

CREATE TABLE "pulih_private"."job_submissions" (
  "id" UUID NOT NULL,
  "assignment_id" UUID NOT NULL,
  "version" INTEGER NOT NULL,
  "text_body" TEXT,
  "submitted_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "job_submissions_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "job_submissions_assignment_id_version_key" UNIQUE ("assignment_id", "version"),
  CONSTRAINT "job_submissions_assignment_id_fkey" FOREIGN KEY ("assignment_id") REFERENCES "pulih_private"."job_assignments"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "job_submissions_version_check" CHECK ("version" > 0),
  CONSTRAINT "job_submissions_text_body_check" CHECK ("text_body" IS NULL OR char_length("text_body") BETWEEN 1 AND 10000)
);

CREATE TABLE "pulih_private"."job_submission_files" (
  "id" UUID NOT NULL,
  "submission_id" UUID NOT NULL,
  "object_key" TEXT NOT NULL,
  "mime" VARCHAR(120) NOT NULL,
  "size_bytes" BIGINT NOT NULL,
  CONSTRAINT "job_submission_files_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "job_submission_files_object_key_key" UNIQUE ("object_key"),
  CONSTRAINT "job_submission_files_submission_id_fkey" FOREIGN KEY ("submission_id") REFERENCES "pulih_private"."job_submissions"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "job_submission_files_object_key_check" CHECK (char_length("object_key") BETWEEN 1 AND 512),
  CONSTRAINT "job_submission_files_size_bytes_check" CHECK ("size_bytes" BETWEEN 1 AND 26214400)
);

CREATE INDEX "job_submission_files_submission_id_id_idx"
  ON "pulih_private"."job_submission_files"("submission_id", "id");

CREATE TABLE "pulih_private"."job_reviews" (
  "id" UUID NOT NULL,
  "submission_id" UUID NOT NULL,
  "reviewer_id" UUID NOT NULL,
  "decision" "pulih_private"."JobReviewDecision" NOT NULL,
  "reason" TEXT,
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "job_reviews_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "job_reviews_submission_id_key" UNIQUE ("submission_id"),
  CONSTRAINT "job_reviews_submission_id_fkey" FOREIGN KEY ("submission_id") REFERENCES "pulih_private"."job_submissions"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "job_reviews_reviewer_id_fkey" FOREIGN KEY ("reviewer_id") REFERENCES "pulih_private"."profiles"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "job_reviews_reason_check" CHECK (
    ("decision" = 'APPROVE' AND ("reason" IS NULL OR char_length("reason") <= 1000))
    OR ("decision" IN ('REVISE', 'REJECT') AND "reason" IS NOT NULL AND char_length("reason") BETWEEN 5 AND 1000)
  )
);

CREATE INDEX "job_reviews_reviewer_id_created_at_idx"
  ON "pulih_private"."job_reviews"("reviewer_id", "created_at" DESC);

CREATE TABLE "pulih_private"."job_payments" (
  "id" UUID NOT NULL,
  "assignment_id" UUID NOT NULL,
  "amount_idr" BIGINT NOT NULL,
  "status" "pulih_private"."JobPaymentStatus" NOT NULL DEFAULT 'AWAITING',
  "proof_object_key" TEXT,
  "paid_claimed_at" TIMESTAMPTZ(3),
  "confirmed_at" TIMESTAMPTZ(3),
  "payer_id" UUID,
  "receiver_id" UUID NOT NULL,
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "job_payments_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "job_payments_assignment_id_key" UNIQUE ("assignment_id"),
  CONSTRAINT "job_payments_assignment_id_fkey" FOREIGN KEY ("assignment_id") REFERENCES "pulih_private"."job_assignments"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "job_payments_payer_id_fkey" FOREIGN KEY ("payer_id") REFERENCES "pulih_private"."profiles"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "job_payments_receiver_id_fkey" FOREIGN KEY ("receiver_id") REFERENCES "pulih_private"."profiles"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "job_payments_amount_idr_check" CHECK ("amount_idr" >= 0),
  CONSTRAINT "job_payments_proof_object_key_check" CHECK ("proof_object_key" IS NULL OR char_length("proof_object_key") BETWEEN 1 AND 512)
);

CREATE INDEX "job_payments_receiver_id_status_created_at_idx"
  ON "pulih_private"."job_payments"("receiver_id", "status", "created_at" DESC);

CREATE TABLE "pulih_private"."job_disputes" (
  "id" UUID NOT NULL,
  "assignment_id" UUID NOT NULL,
  "opened_by" UUID NOT NULL,
  "previous_status" "pulih_private"."JobAssignmentStatus" NOT NULL,
  "reason" TEXT NOT NULL,
  "status" "pulih_private"."JobDisputeStatus" NOT NULL DEFAULT 'OPEN',
  "resolution" TEXT,
  "resolved_by" UUID,
  "resolved_at" TIMESTAMPTZ(3),
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "job_disputes_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "job_disputes_assignment_id_fkey" FOREIGN KEY ("assignment_id") REFERENCES "pulih_private"."job_assignments"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "job_disputes_opened_by_fkey" FOREIGN KEY ("opened_by") REFERENCES "pulih_private"."profiles"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "job_disputes_resolved_by_fkey" FOREIGN KEY ("resolved_by") REFERENCES "pulih_private"."profiles"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "job_disputes_reason_check" CHECK (char_length("reason") BETWEEN 10 AND 2000),
  CONSTRAINT "job_disputes_resolution_check" CHECK (
    ("status" = 'OPEN' AND "resolution" IS NULL AND "resolved_by" IS NULL AND "resolved_at" IS NULL)
    OR ("status" = 'RESOLVED' AND "resolution" IS NOT NULL AND char_length("resolution") BETWEEN 10 AND 2000 AND "resolved_by" IS NOT NULL AND "resolved_at" IS NOT NULL)
  )
);

CREATE UNIQUE INDEX "job_disputes_open_assignment_uidx"
  ON "pulih_private"."job_disputes"("assignment_id")
  WHERE "status" = 'OPEN';

CREATE INDEX "job_disputes_status_created_at_id_idx"
  ON "pulih_private"."job_disputes"("status", "created_at" ASC, "id" ASC);

CREATE INDEX "job_disputes_assignment_id_created_at_idx"
  ON "pulih_private"."job_disputes"("assignment_id", "created_at" DESC);

REVOKE ALL ON
  "pulih_private"."job_submissions",
  "pulih_private"."job_submission_files",
  "pulih_private"."job_reviews",
  "pulih_private"."job_payments",
  "pulih_private"."job_disputes"
  FROM PUBLIC, anon, authenticated;

GRANT SELECT, INSERT ON
  "pulih_private"."job_submissions",
  "pulih_private"."job_submission_files",
  "pulih_private"."job_reviews"
  TO pulih_runtime;

GRANT SELECT, INSERT, UPDATE ON
  "pulih_private"."job_payments",
  "pulih_private"."job_disputes"
  TO pulih_runtime;

COMMIT;
