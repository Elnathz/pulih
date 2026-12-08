BEGIN;

CREATE TYPE "pulih_private"."JobAssignmentStatus" AS ENUM (
  'ASSIGNED',
  'IN_PROGRESS',
  'SUBMITTED',
  'UNDER_REVIEW',
  'REVISION_REQUESTED',
  'APPROVED',
  'AWAITING_PAYMENT',
  'PROOF_SUBMITTED',
  'PAID',
  'DISPUTED',
  'EXPIRED',
  'CANCELLED'
);

CREATE TABLE "pulih_private"."job_assignments" (
  "id" UUID NOT NULL,
  "job_id" UUID NOT NULL,
  "worker_id" UUID NOT NULL,
  "status" "pulih_private"."JobAssignmentStatus" NOT NULL DEFAULT 'ASSIGNED',
  "title_snapshot" VARCHAR(160) NOT NULL,
  "instructions_snapshot" TEXT NOT NULL,
  "deliverable_type_snapshot" "pulih_private"."JobDeliverableType" NOT NULL,
  "criteria_snapshot" TEXT NOT NULL,
  "reward_snapshot" BIGINT NOT NULL,
  "deadline_snapshot" TIMESTAMPTZ(3) NOT NULL,
  "revision_limit_snapshot" INTEGER NOT NULL,
  "payment_commitment_snapshot" TEXT NOT NULL,
  "demo_only_snapshot" BOOLEAN NOT NULL,
  "funding_status_snapshot" "pulih_private"."JobFundingStatus" NOT NULL,
  "revisions_used" INTEGER NOT NULL DEFAULT 0,
  "assigned_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "started_at" TIMESTAMPTZ(3),
  "expires_at" TIMESTAMPTZ(3),
  "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "job_assignments_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "job_assignments_job_id_worker_id_key" UNIQUE ("job_id", "worker_id"),
  CONSTRAINT "job_assignments_job_id_fkey" FOREIGN KEY ("job_id") REFERENCES "pulih_private"."jobs"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "job_assignments_worker_id_fkey" FOREIGN KEY ("worker_id") REFERENCES "pulih_private"."profiles"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "job_assignments_reward_snapshot_check" CHECK ("reward_snapshot" >= 0),
  CONSTRAINT "job_assignments_revision_limit_snapshot_check" CHECK ("revision_limit_snapshot" BETWEEN 0 AND 5),
  CONSTRAINT "job_assignments_revisions_used_check" CHECK ("revisions_used" >= 0 AND "revisions_used" <= "revision_limit_snapshot")
);

CREATE INDEX "job_assignments_worker_id_status_assigned_at_id_idx"
  ON "pulih_private"."job_assignments"("worker_id", "status", "assigned_at" DESC, "id" DESC);
CREATE INDEX "job_assignments_job_id_status_assigned_at_id_idx"
  ON "pulih_private"."job_assignments"("job_id", "status", "assigned_at" DESC, "id" DESC);

CREATE TABLE "pulih_private"."job_status_events" (
  "id" UUID NOT NULL,
  "assignment_id" UUID NOT NULL,
  "actor_id" UUID,
  "from_status" "pulih_private"."JobAssignmentStatus",
  "to_status" "pulih_private"."JobAssignmentStatus" NOT NULL,
  "reason_code" VARCHAR(64) NOT NULL,
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "job_status_events_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "job_status_events_assignment_id_fkey" FOREIGN KEY ("assignment_id") REFERENCES "pulih_private"."job_assignments"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "job_status_events_actor_id_fkey" FOREIGN KEY ("actor_id") REFERENCES "pulih_private"."profiles"("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

CREATE INDEX "job_status_events_assignment_id_created_at_id_idx"
  ON "pulih_private"."job_status_events"("assignment_id", "created_at" ASC, "id" ASC);

REVOKE ALL ON
  "pulih_private"."job_assignments",
  "pulih_private"."job_status_events"
  FROM PUBLIC, anon, authenticated;

GRANT SELECT, INSERT, UPDATE ON "pulih_private"."job_assignments" TO pulih_runtime;
GRANT SELECT, INSERT ON "pulih_private"."job_status_events" TO pulih_runtime;

COMMIT;
