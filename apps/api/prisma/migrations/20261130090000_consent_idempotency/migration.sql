CREATE TABLE "pulih_private"."idempotency_keys" (
  "user_id" UUID NOT NULL REFERENCES "pulih_private"."profiles"("id") ON DELETE RESTRICT,
  "key" UUID NOT NULL,
  "operation" VARCHAR(48) NOT NULL,
  "request_hash" VARCHAR(64) NOT NULL,
  "resource_id" UUID NOT NULL,
  "result_status" INTEGER NOT NULL,
  "expires_at" TIMESTAMPTZ(6) NOT NULL,
  PRIMARY KEY ("user_id", "operation", "key")
);
CREATE INDEX "idempotency_keys_user_id_operation_expires_at_idx" ON "pulih_private"."idempotency_keys"("user_id", "operation", "expires_at");
REVOKE ALL ON "pulih_private"."idempotency_keys" FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, DELETE ON "pulih_private"."idempotency_keys" TO pulih_runtime;
