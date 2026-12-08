BEGIN;

CREATE TYPE "pulih_private"."TransactionDirection" AS ENUM (
  'INCOME',
  'EXPENSE'
);

CREATE TYPE "pulih_private"."TransactionSourceType" AS ENUM (
  'MANUAL',
  'KARYA',
  'DEBT'
);

CREATE TABLE "pulih_private"."transaction_categories" (
  "id" UUID NOT NULL,
  "user_id" UUID,
  "code" VARCHAR(48) NOT NULL,
  "label" VARCHAR(80) NOT NULL,
  "direction" "pulih_private"."TransactionDirection" NOT NULL,
  "is_gambling_related" BOOLEAN NOT NULL DEFAULT FALSE,
  "active" BOOLEAN NOT NULL DEFAULT TRUE,
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "transaction_categories_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "transaction_categories_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "pulih_private"."profiles"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "transaction_categories_code_check" CHECK (char_length("code") BETWEEN 2 AND 48),
  CONSTRAINT "transaction_categories_label_check" CHECK (char_length("label") BETWEEN 2 AND 80)
);

CREATE UNIQUE INDEX "transaction_categories_system_code_uidx"
  ON "pulih_private"."transaction_categories"("code")
  WHERE "user_id" IS NULL;

CREATE UNIQUE INDEX "transaction_categories_user_code_uidx"
  ON "pulih_private"."transaction_categories"("user_id", "code")
  WHERE "user_id" IS NOT NULL;

CREATE INDEX "transaction_categories_user_id_direction_active_idx"
  ON "pulih_private"."transaction_categories"("user_id", "direction", "active");

CREATE TABLE "pulih_private"."transactions" (
  "id" UUID NOT NULL,
  "user_id" UUID NOT NULL,
  "category_id" UUID NOT NULL,
  "direction" "pulih_private"."TransactionDirection" NOT NULL,
  "amount_idr" BIGINT NOT NULL,
  "occurred_on" DATE NOT NULL,
  "note_ciphertext" TEXT,
  "source_type" "pulih_private"."TransactionSourceType" NOT NULL DEFAULT 'MANUAL',
  "source_id" UUID,
  "voided_at" TIMESTAMPTZ(3),
  "void_reason" VARCHAR(250),
  "replacement_of" UUID,
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "transactions_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "transactions_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "pulih_private"."profiles"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "transactions_category_id_fkey" FOREIGN KEY ("category_id") REFERENCES "pulih_private"."transaction_categories"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "transactions_replacement_of_fkey" FOREIGN KEY ("replacement_of") REFERENCES "pulih_private"."transactions"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "transactions_amount_idr_check" CHECK ("amount_idr" > 0),
  CONSTRAINT "transactions_replacement_not_self_check" CHECK ("replacement_of" IS NULL OR "replacement_of" <> "id"),
  CONSTRAINT "transactions_void_consistency_check" CHECK (
    ("voided_at" IS NULL AND "void_reason" IS NULL)
    OR ("voided_at" IS NOT NULL AND "void_reason" IS NOT NULL AND char_length("void_reason") BETWEEN 3 AND 250)
  )
);

CREATE UNIQUE INDEX "transactions_active_source_uidx"
  ON "pulih_private"."transactions"("user_id", "source_type", "source_id")
  WHERE "source_id" IS NOT NULL AND "voided_at" IS NULL;

CREATE UNIQUE INDEX "transactions_replacement_of_uidx"
  ON "pulih_private"."transactions"("replacement_of")
  WHERE "replacement_of" IS NOT NULL;

CREATE INDEX "transactions_user_id_occurred_on_created_at_id_idx"
  ON "pulih_private"."transactions"("user_id", "occurred_on" DESC, "created_at" DESC, "id" DESC);

CREATE INDEX "transactions_user_id_voided_at_occurred_on_idx"
  ON "pulih_private"."transactions"("user_id", "voided_at", "occurred_on");

INSERT INTO "pulih_private"."transaction_categories"
  ("id", "user_id", "code", "label", "direction", "is_gambling_related", "active")
VALUES
  ('9a100000-0000-4000-8000-000000000001', NULL, 'SALARY', 'Gaji atau Upah', 'INCOME', FALSE, TRUE),
  ('9a100000-0000-4000-8000-000000000002', NULL, 'KARYA', 'Pendapatan Karya', 'INCOME', FALSE, TRUE),
  ('9a100000-0000-4000-8000-000000000003', NULL, 'FREELANCE', 'Pekerjaan Sampingan', 'INCOME', FALSE, TRUE),
  ('9a100000-0000-4000-8000-000000000004', NULL, 'OTHER_INCOME', 'Pemasukan Lainnya', 'INCOME', FALSE, TRUE),
  ('9a100000-0000-4000-8000-000000000005', NULL, 'ESSENTIALS', 'Kebutuhan Pokok', 'EXPENSE', FALSE, TRUE),
  ('9a100000-0000-4000-8000-000000000006', NULL, 'BILLS', 'Tagihan dan Cicilan', 'EXPENSE', FALSE, TRUE),
  ('9a100000-0000-4000-8000-000000000007', NULL, 'DEBT_PAYMENT', 'Pembayaran Utang', 'EXPENSE', FALSE, TRUE),
  ('9a100000-0000-4000-8000-000000000008', NULL, 'SAVINGS_GOAL', 'Alokasi Tujuan Dana', 'EXPENSE', FALSE, TRUE),
  ('9a100000-0000-4000-8000-000000000009', NULL, 'GAMBLING_LOSS', 'Pengeluaran Perjudian (Privat)', 'EXPENSE', TRUE, TRUE),
  ('9a100000-0000-4000-8000-000000000010', NULL, 'OTHER_EXPENSE', 'Pengeluaran Lainnya', 'EXPENSE', FALSE, TRUE)
ON CONFLICT DO NOTHING;

REVOKE ALL ON
  "pulih_private"."transaction_categories",
  "pulih_private"."transactions"
  FROM PUBLIC, anon, authenticated;

GRANT SELECT, INSERT ON "pulih_private"."transaction_categories" TO pulih_runtime;
GRANT SELECT, INSERT, UPDATE ON "pulih_private"."transactions" TO pulih_runtime;

COMMIT;
