BEGIN;

CREATE TYPE "pulih_private"."ModerationTargetType" AS ENUM ('POST', 'COMMENT');
CREATE TYPE "pulih_private"."ModerationDecision" AS ENUM ('APPROVE', 'HOLD', 'REJECT', 'REMOVE');

CREATE TABLE "pulih_private"."moderation_actions" (
  "id" UUID NOT NULL,
  "moderator_id" UUID NOT NULL,
  "report_id" UUID,
  "target_type" "pulih_private"."ModerationTargetType" NOT NULL,
  "target_id" UUID NOT NULL,
  "decision" "pulih_private"."ModerationDecision" NOT NULL,
  "reason_code" VARCHAR(64) NOT NULL,
  "note" VARCHAR(500),
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "moderation_actions_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "moderation_actions_moderator_id_fkey" FOREIGN KEY ("moderator_id") REFERENCES "pulih_private"."profiles"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "moderation_actions_report_id_fkey" FOREIGN KEY ("report_id") REFERENCES "pulih_private"."content_reports"("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

CREATE INDEX "moderation_actions_target_type_target_id_created_at_idx"
  ON "pulih_private"."moderation_actions"("target_type", "target_id", "created_at" DESC);
CREATE INDEX "moderation_actions_moderator_id_created_at_idx"
  ON "pulih_private"."moderation_actions"("moderator_id", "created_at" DESC);
CREATE INDEX "moderation_actions_report_id_idx"
  ON "pulih_private"."moderation_actions"("report_id");

ALTER TABLE "pulih_private"."sanctions"
  ADD COLUMN "issued_by" UUID,
  ADD COLUMN "revoked_by" UUID,
  ADD CONSTRAINT "sanctions_issued_by_fkey" FOREIGN KEY ("issued_by") REFERENCES "pulih_private"."profiles"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  ADD CONSTRAINT "sanctions_revoked_by_fkey" FOREIGN KEY ("revoked_by") REFERENCES "pulih_private"."profiles"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

REVOKE ALL ON "pulih_private"."moderation_actions" FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT ON "pulih_private"."moderation_actions" TO pulih_runtime;

COMMIT;
