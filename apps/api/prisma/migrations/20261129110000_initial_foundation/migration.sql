-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "pulih_private";

-- CreateEnum
CREATE TYPE "pulih_private"."ProfileStatus" AS ENUM ('ACTIVE', 'SUSPENDED', 'DELETION_PENDING');

-- CreateTable
CREATE TABLE "pulih_private"."profiles" (
    "id" UUID NOT NULL,
    "auth_user_id" UUID NOT NULL,
    "username" VARCHAR(32) NOT NULL,
    "timezone" VARCHAR(64) NOT NULL,
    "adult_confirmed_at" TIMESTAMPTZ(6),
    "status" "pulih_private"."ProfileStatus" NOT NULL,
    "locale" VARCHAR(8) NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "profiles_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "pulih_private"."roles" (
    "id" UUID NOT NULL,
    "code" VARCHAR(32) NOT NULL,
    "label" VARCHAR(80) NOT NULL,

    CONSTRAINT "roles_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "pulih_private"."user_roles" (
    "user_id" UUID NOT NULL,
    "role_id" UUID NOT NULL,
    "granted_by" UUID,

    CONSTRAINT "user_roles_pkey" PRIMARY KEY ("user_id","role_id")
);

-- CreateTable
CREATE TABLE "pulih_private"."consents" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "purpose" TEXT NOT NULL,
    "version" TEXT NOT NULL,
    "granted_at" TIMESTAMPTZ(6) NOT NULL,
    "revoked_at" TIMESTAMPTZ(6),

    CONSTRAINT "consents_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "pulih_private"."audit_logs" (
    "id" UUID NOT NULL,
    "actor_id" UUID,
    "action" TEXT NOT NULL,
    "entity_type" TEXT NOT NULL,
    "entity_id" UUID,
    "request_id" UUID NOT NULL,
    "metadata" JSONB NOT NULL,
    "occurred_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "audit_logs_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "profiles_auth_user_id_key" ON "pulih_private"."profiles"("auth_user_id");

-- CreateIndex
CREATE UNIQUE INDEX "roles_code_key" ON "pulih_private"."roles"("code");

-- CreateIndex
CREATE INDEX "user_roles_role_id_idx" ON "pulih_private"."user_roles"("role_id");

-- CreateIndex
CREATE INDEX "consents_user_id_purpose_granted_at_idx" ON "pulih_private"."consents"("user_id", "purpose", "granted_at");

-- CreateIndex
CREATE INDEX "audit_logs_entity_type_entity_id_occurred_at_idx" ON "pulih_private"."audit_logs"("entity_type", "entity_id", "occurred_at");

-- CreateIndex
CREATE INDEX "audit_logs_actor_id_idx" ON "pulih_private"."audit_logs"("actor_id");

-- AddForeignKey
ALTER TABLE "pulih_private"."user_roles" ADD CONSTRAINT "user_roles_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "pulih_private"."profiles"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "pulih_private"."user_roles" ADD CONSTRAINT "user_roles_role_id_fkey" FOREIGN KEY ("role_id") REFERENCES "pulih_private"."roles"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "pulih_private"."consents" ADD CONSTRAINT "consents_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "pulih_private"."profiles"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "pulih_private"."audit_logs" ADD CONSTRAINT "audit_logs_actor_id_fkey" FOREIGN KEY ("actor_id") REFERENCES "pulih_private"."profiles"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Prisma cannot represent this case-insensitive uniqueness constraint.
CREATE UNIQUE INDEX "profiles_username_lower_key" ON "pulih_private"."profiles" (lower("username"));

-- Supabase owns auth.users; deletion must follow an explicit privacy workflow.
ALTER TABLE "pulih_private"."profiles" ADD CONSTRAINT "profiles_auth_user_id_fkey"
    FOREIGN KEY ("auth_user_id") REFERENCES "auth"."users"("id") ON DELETE RESTRICT;

-- The runtime role must be provisioned separately with its own credential.
-- A missing role intentionally makes migration fail rather than grant broad access.
REVOKE ALL ON SCHEMA "pulih_private" FROM PUBLIC, anon, authenticated;
REVOKE ALL ON ALL TABLES IN SCHEMA "pulih_private" FROM PUBLIC, anon, authenticated;
GRANT USAGE ON SCHEMA "pulih_private" TO pulih_runtime;
GRANT SELECT, INSERT, UPDATE, DELETE ON "pulih_private"."profiles", "pulih_private"."user_roles", "pulih_private"."consents" TO pulih_runtime;
GRANT SELECT ON "pulih_private"."roles" TO pulih_runtime;
GRANT SELECT, INSERT ON "pulih_private"."audit_logs" TO pulih_runtime;
