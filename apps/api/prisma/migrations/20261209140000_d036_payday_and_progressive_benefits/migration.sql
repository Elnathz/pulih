BEGIN;

ALTER TABLE "pulih_private"."profiles"
  ADD COLUMN "hide_streak" BOOLEAN NOT NULL DEFAULT false;

CREATE TYPE "pulih_private"."UserSkillSource" AS ENUM (
  'SELF_DECLARED',
  'VERIFIED_WORK',
  'ADMIN_VERIFIED'
);

CREATE TABLE "pulih_private"."user_skills" (
  "user_id" UUID NOT NULL,
  "skill_id" UUID NOT NULL,
  "level" SMALLINT NOT NULL,
  "source" "pulih_private"."UserSkillSource" NOT NULL,
  "verified_at" TIMESTAMPTZ(3),
  "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "user_skills_pkey" PRIMARY KEY ("user_id", "skill_id"),
  CONSTRAINT "user_skills_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "pulih_private"."profiles"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "user_skills_skill_id_fkey" FOREIGN KEY ("skill_id") REFERENCES "pulih_private"."skills"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "user_skills_level_check" CHECK ("level" BETWEEN 1 AND 4),
  CONSTRAINT "user_skills_verified_at_check" CHECK (
    ("source" = 'SELF_DECLARED' AND "verified_at" IS NULL)
    OR ("source" <> 'SELF_DECLARED' AND "verified_at" IS NOT NULL)
  )
);

CREATE INDEX "user_skills_skill_id_level_idx"
  ON "pulih_private"."user_skills"("skill_id", "level");

CREATE TABLE "pulih_private"."payday_plans" (
  "id" UUID NOT NULL,
  "user_id" UUID NOT NULL,
  "payday_day" SMALLINT NOT NULL,
  "reminder_opt_in" BOOLEAN NOT NULL DEFAULT false,
  "note_ciphertext" TEXT,
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "payday_plans_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "payday_plans_user_id_key" UNIQUE ("user_id"),
  CONSTRAINT "payday_plans_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "pulih_private"."profiles"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "payday_plans_payday_day_check" CHECK ("payday_day" BETWEEN 1 AND 31)
);

CREATE TABLE "pulih_private"."payday_plan_items" (
  "id" UUID NOT NULL,
  "plan_id" UUID NOT NULL,
  "label" VARCHAR(80) NOT NULL,
  "target_idr" BIGINT NOT NULL,
  "sort_order" SMALLINT NOT NULL DEFAULT 0,
  "active" BOOLEAN NOT NULL DEFAULT true,
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "payday_plan_items_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "payday_plan_items_plan_id_fkey" FOREIGN KEY ("plan_id") REFERENCES "pulih_private"."payday_plans"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "payday_plan_items_label_check" CHECK (char_length("label") BETWEEN 2 AND 80),
  CONSTRAINT "payday_plan_items_target_idr_check" CHECK ("target_idr" > 0),
  CONSTRAINT "payday_plan_items_sort_order_check" CHECK ("sort_order" >= 0)
);

CREATE INDEX "payday_plan_items_plan_id_active_sort_order_id_idx"
  ON "pulih_private"."payday_plan_items"("plan_id", "active", "sort_order" ASC, "id" ASC);

CREATE TABLE "pulih_private"."payday_check_completions" (
  "id" UUID NOT NULL,
  "user_id" UUID NOT NULL,
  "item_id" UUID NOT NULL,
  "cycle_month" VARCHAR(7) NOT NULL,
  "completed_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "payday_check_completions_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "payday_check_completions_item_id_cycle_month_key" UNIQUE ("item_id", "cycle_month"),
  CONSTRAINT "payday_check_completions_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "pulih_private"."profiles"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "payday_check_completions_item_id_fkey" FOREIGN KEY ("item_id") REFERENCES "pulih_private"."payday_plan_items"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "payday_check_completions_cycle_month_check" CHECK ("cycle_month" ~ '^[0-9]{4}-(0[1-9]|1[0-2])$')
);

CREATE INDEX "payday_check_completions_user_id_cycle_month_idx"
  ON "pulih_private"."payday_check_completions"("user_id", "cycle_month");

REVOKE ALL ON
  "pulih_private"."user_skills",
  "pulih_private"."payday_plans",
  "pulih_private"."payday_plan_items",
  "pulih_private"."payday_check_completions"
  FROM PUBLIC, anon, authenticated;

GRANT SELECT, INSERT, UPDATE, DELETE ON
  "pulih_private"."user_skills"
  TO pulih_runtime;

GRANT SELECT, INSERT, UPDATE ON
  "pulih_private"."payday_plans",
  "pulih_private"."payday_plan_items"
  TO pulih_runtime;

GRANT SELECT, INSERT, DELETE ON
  "pulih_private"."payday_check_completions"
  TO pulih_runtime;

COMMIT;
