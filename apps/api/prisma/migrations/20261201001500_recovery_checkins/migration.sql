BEGIN;

CREATE TYPE "pulih_private"."GamblingStatus" AS ENUM ('NO', 'YES', 'SKIP');
CREATE TYPE "pulih_private"."CheckinTrigger" AS ENUM ('MONEY_STRESS', 'STRESS', 'BOREDOM', 'PEER_INVITATION', 'OTHER');

CREATE TABLE "pulih_private"."daily_checkins" (
  "id" UUID NOT NULL,
  "user_id" UUID NOT NULL,
  "local_date" DATE NOT NULL,
  "timezone_at_entry" VARCHAR(64) NOT NULL,
  "gambling_status" "pulih_private"."GamblingStatus" NOT NULL,
  "urge_level" SMALLINT,
  "triggers" "pulih_private"."CheckinTrigger"[] NOT NULL DEFAULT '{}',
  "note_ciphertext" TEXT,
  "revision" INTEGER NOT NULL DEFAULT 1,
  CONSTRAINT "daily_checkins_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "daily_checkins_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "pulih_private"."profiles"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "daily_checkins_urge_level_check" CHECK ("urge_level" BETWEEN 0 AND 10),
  CONSTRAINT "daily_checkins_trigger_count_check" CHECK (cardinality("triggers") <= 5),
  CONSTRAINT "daily_checkins_revision_check" CHECK ("revision" > 0)
);

CREATE UNIQUE INDEX "daily_checkins_user_id_local_date_key" ON "pulih_private"."daily_checkins"("user_id", "local_date");

CREATE TABLE "pulih_private"."milestones" (
  "id" UUID NOT NULL,
  "code" VARCHAR(48) NOT NULL,
  "threshold" INTEGER NOT NULL,
  "label" VARCHAR(100) NOT NULL,
  "enabled" BOOLEAN NOT NULL DEFAULT true,
  CONSTRAINT "milestones_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "milestones_threshold_check" CHECK ("threshold" > 0)
);

CREATE UNIQUE INDEX "milestones_code_key" ON "pulih_private"."milestones"("code");

CREATE TABLE "pulih_private"."user_milestones" (
  "user_id" UUID NOT NULL,
  "milestone_id" UUID NOT NULL,
  "unlocked_at" TIMESTAMPTZ(3) NOT NULL,
  CONSTRAINT "user_milestones_pkey" PRIMARY KEY ("user_id", "milestone_id"),
  CONSTRAINT "user_milestones_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "pulih_private"."profiles"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "user_milestones_milestone_id_fkey" FOREIGN KEY ("milestone_id") REFERENCES "pulih_private"."milestones"("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

INSERT INTO "pulih_private"."milestones" ("id","code","threshold","label") VALUES
  ('95d03b44-b728-4ad2-83eb-34e57999f901','FIRST_CHECKIN',1,'Check-in pertama'),
  ('95d03b44-b728-4ad2-83eb-34e57999f907','CHECKIN_7',7,'7 hari check-in'),
  ('95d03b44-b728-4ad2-83eb-34e57999f914','CHECKIN_14',14,'14 hari check-in'),
  ('95d03b44-b728-4ad2-83eb-34e57999f930','CHECKIN_30',30,'30 hari check-in'),
  ('95d03b44-b728-4ad2-83eb-34e57999f960','CHECKIN_60',60,'60 hari check-in'),
  ('95d03b44-b728-4ad2-83eb-34e57999f990','CHECKIN_90',90,'90 hari check-in');

REVOKE ALL ON "pulih_private"."daily_checkins", "pulih_private"."milestones", "pulih_private"."user_milestones"
  FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE ON "pulih_private"."daily_checkins" TO pulih_runtime;
GRANT SELECT ON "pulih_private"."milestones" TO pulih_runtime;
GRANT SELECT, INSERT ON "pulih_private"."user_milestones" TO pulih_runtime;

COMMIT;
