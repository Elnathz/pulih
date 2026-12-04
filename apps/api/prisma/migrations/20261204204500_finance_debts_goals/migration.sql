BEGIN;

CREATE TYPE "pulih_private"."DebtStatus" AS ENUM (
  'ACTIVE',
  'PAID'
);

CREATE TYPE "pulih_private"."FinancialGoalStatus" AS ENUM (
  'ACTIVE',
  'ARCHIVED'
);

CREATE TABLE "pulih_private"."debts" (
  "id" UUID NOT NULL,
  "user_id" UUID NOT NULL,
  "creditor_alias_ciphertext" TEXT NOT NULL,
  "initial_amount_idr" BIGINT NOT NULL,
  "outstanding_idr" BIGINT NOT NULL,
  "interest_bps" INTEGER,
  "fees_idr" BIGINT,
  "due_on" DATE,
  "status" "pulih_private"."DebtStatus" NOT NULL DEFAULT 'ACTIVE',
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "debts_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "debts_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "pulih_private"."profiles"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "debts_initial_amount_idr_check" CHECK ("initial_amount_idr" > 0),
  CONSTRAINT "debts_outstanding_idr_check" CHECK ("outstanding_idr" >= 0 AND "outstanding_idr" <= "initial_amount_idr"),
  CONSTRAINT "debts_interest_bps_check" CHECK ("interest_bps" IS NULL OR ("interest_bps" >= 0 AND "interest_bps" <= 100000)),
  CONSTRAINT "debts_fees_idr_check" CHECK ("fees_idr" IS NULL OR "fees_idr" >= 0),
  CONSTRAINT "debts_status_outstanding_check" CHECK (
    ("status" = 'PAID' AND "outstanding_idr" = 0)
    OR ("status" = 'ACTIVE' AND "outstanding_idr" > 0)
  )
);

CREATE INDEX "debts_user_id_status_due_on_id_idx"
  ON "pulih_private"."debts"("user_id", "status", "due_on" ASC, "id" ASC);

CREATE TABLE "pulih_private"."debt_payments" (
  "id" UUID NOT NULL,
  "debt_id" UUID NOT NULL,
  "transaction_id" UUID NOT NULL,
  "principal_idr" BIGINT NOT NULL,
  "interest_idr" BIGINT NOT NULL DEFAULT 0,
  "fee_idr" BIGINT NOT NULL DEFAULT 0,
  "paid_on" DATE NOT NULL,
  "voided_at" TIMESTAMPTZ(3),
  "void_reason" VARCHAR(250),
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "debt_payments_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "debt_payments_transaction_id_key" UNIQUE ("transaction_id"),
  CONSTRAINT "debt_payments_debt_id_fkey" FOREIGN KEY ("debt_id") REFERENCES "pulih_private"."debts"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "debt_payments_transaction_id_fkey" FOREIGN KEY ("transaction_id") REFERENCES "pulih_private"."transactions"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "debt_payments_non_negative_check" CHECK ("principal_idr" >= 0 AND "interest_idr" >= 0 AND "fee_idr" >= 0),
  CONSTRAINT "debt_payments_total_positive_check" CHECK (("principal_idr" + "interest_idr" + "fee_idr") > 0),
  CONSTRAINT "debt_payments_void_consistency_check" CHECK (
    ("voided_at" IS NULL AND "void_reason" IS NULL)
    OR ("voided_at" IS NOT NULL AND "void_reason" IS NOT NULL AND char_length("void_reason") BETWEEN 3 AND 250)
  )
);

CREATE INDEX "debt_payments_debt_id_paid_on_created_at_id_idx"
  ON "pulih_private"."debt_payments"("debt_id", "paid_on" DESC, "created_at" DESC, "id" DESC);

CREATE TABLE "pulih_private"."financial_goals" (
  "id" UUID NOT NULL,
  "user_id" UUID NOT NULL,
  "name" VARCHAR(80) NOT NULL,
  "target_idr" BIGINT NOT NULL,
  "status" "pulih_private"."FinancialGoalStatus" NOT NULL DEFAULT 'ACTIVE',
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "financial_goals_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "financial_goals_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "pulih_private"."profiles"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "financial_goals_name_check" CHECK (char_length("name") BETWEEN 2 AND 80),
  CONSTRAINT "financial_goals_target_idr_check" CHECK ("target_idr" > 0)
);

CREATE INDEX "financial_goals_user_id_status_created_at_id_idx"
  ON "pulih_private"."financial_goals"("user_id", "status", "created_at" DESC, "id" DESC);

CREATE TABLE "pulih_private"."goal_allocations" (
  "id" UUID NOT NULL,
  "goal_id" UUID NOT NULL,
  "user_id" UUID NOT NULL,
  "amount_idr" BIGINT NOT NULL,
  "allocated_on" DATE NOT NULL,
  "voided_at" TIMESTAMPTZ(3),
  "void_reason" VARCHAR(250),
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "goal_allocations_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "goal_allocations_goal_id_fkey" FOREIGN KEY ("goal_id") REFERENCES "pulih_private"."financial_goals"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "goal_allocations_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "pulih_private"."profiles"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "goal_allocations_amount_idr_check" CHECK ("amount_idr" > 0),
  CONSTRAINT "goal_allocations_void_consistency_check" CHECK (
    ("voided_at" IS NULL AND "void_reason" IS NULL)
    OR ("voided_at" IS NOT NULL AND "void_reason" IS NOT NULL AND char_length("void_reason") BETWEEN 3 AND 250)
  )
);

CREATE INDEX "goal_allocations_goal_id_allocated_on_created_at_id_idx"
  ON "pulih_private"."goal_allocations"("goal_id", "allocated_on" DESC, "created_at" DESC, "id" DESC);

CREATE INDEX "goal_allocations_user_id_goal_id_voided_at_idx"
  ON "pulih_private"."goal_allocations"("user_id", "goal_id", "voided_at");

REVOKE ALL ON
  "pulih_private"."debts",
  "pulih_private"."debt_payments",
  "pulih_private"."financial_goals",
  "pulih_private"."goal_allocations"
  FROM PUBLIC, anon, authenticated;

GRANT SELECT, INSERT, UPDATE ON
  "pulih_private"."debts",
  "pulih_private"."debt_payments",
  "pulih_private"."financial_goals",
  "pulih_private"."goal_allocations"
  TO pulih_runtime;

COMMIT;
