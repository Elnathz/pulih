BEGIN;

CREATE TYPE "pulih_private"."ProfessionalCategory" AS ENUM (
  'PSYCHOLOGIST',
  'COUNSELOR',
  'FINANCIAL_ADVISOR'
);

CREATE TYPE "pulih_private"."ProfessionalVerificationStatus" AS ENUM (
  'PENDING',
  'VERIFIED',
  'SUSPENDED'
);

CREATE TYPE "pulih_private"."AvailabilitySlotKind" AS ENUM (
  'FREE_INTRO',
  'PAID_EXTERNAL'
);

CREATE TYPE "pulih_private"."AvailabilitySlotStatus" AS ENUM (
  'OPEN',
  'HELD',
  'BOOKED',
  'CLOSED'
);

CREATE TYPE "pulih_private"."AppointmentStatus" AS ENUM (
  'REQUESTED',
  'CONFIRMED',
  'COMPLETED',
  'REJECTED',
  'CANCELLED',
  'NO_SHOW',
  'EXPIRED'
);

CREATE TYPE "pulih_private"."ConversationKind" AS ENUM (
  'JOB',
  'CONSULTATION'
);

CREATE TYPE "pulih_private"."ConversationStatus" AS ENUM (
  'OPEN',
  'READ_ONLY',
  'CLOSED'
);

CREATE TABLE "pulih_private"."professionals" (
  "id" UUID NOT NULL,
  "user_id" UUID,
  "display_name" VARCHAR(120) NOT NULL,
  "category" "pulih_private"."ProfessionalCategory" NOT NULL,
  "specialties" JSONB NOT NULL DEFAULT '[]'::jsonb,
  "service_scope" TEXT NOT NULL,
  "bio" TEXT NOT NULL,
  "demo_only" BOOLEAN NOT NULL DEFAULT true,
  "verification_status" "pulih_private"."ProfessionalVerificationStatus" NOT NULL DEFAULT 'PENDING',
  "verified_at" TIMESTAMPTZ(3),
  "active" BOOLEAN NOT NULL DEFAULT true,
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "professionals_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "professionals_user_id_key" UNIQUE ("user_id"),
  CONSTRAINT "professionals_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "pulih_private"."profiles"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "professionals_display_name_check" CHECK (char_length("display_name") BETWEEN 2 AND 120)
);

CREATE INDEX "professionals_active_verification_status_display_name_idx"
  ON "pulih_private"."professionals"("active", "verification_status", "display_name");

CREATE TABLE "pulih_private"."availability_slots" (
  "id" UUID NOT NULL,
  "professional_id" UUID NOT NULL,
  "starts_at" TIMESTAMPTZ(3) NOT NULL,
  "ends_at" TIMESTAMPTZ(3) NOT NULL,
  "kind" "pulih_private"."AvailabilitySlotKind" NOT NULL DEFAULT 'FREE_INTRO',
  "fee_idr" BIGINT,
  "status" "pulih_private"."AvailabilitySlotStatus" NOT NULL DEFAULT 'OPEN',
  "demo_only" BOOLEAN NOT NULL DEFAULT true,
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "availability_slots_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "availability_slots_professional_id_fkey" FOREIGN KEY ("professional_id") REFERENCES "pulih_private"."professionals"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "availability_slots_time_range_check" CHECK ("starts_at" < "ends_at"),
  CONSTRAINT "availability_slots_fee_check" CHECK ("fee_idr" IS NULL OR "fee_idr" >= 0),
  CONSTRAINT "availability_slots_kind_fee_check" CHECK (
    ("kind" = 'FREE_INTRO' AND ("fee_idr" IS NULL OR "fee_idr" = 0))
    OR ("kind" = 'PAID_EXTERNAL')
  )
);

CREATE INDEX "availability_slots_professional_id_starts_at_id_idx"
  ON "pulih_private"."availability_slots"("professional_id", "starts_at" ASC, "id" ASC);

CREATE TABLE "pulih_private"."appointments" (
  "id" UUID NOT NULL,
  "slot_id" UUID NOT NULL,
  "professional_id" UUID NOT NULL,
  "user_id" UUID NOT NULL,
  "status" "pulih_private"."AppointmentStatus" NOT NULL DEFAULT 'REQUESTED',
  "demo_only" BOOLEAN NOT NULL DEFAULT true,
  "note_ciphertext" TEXT,
  "cancel_reason" VARCHAR(250),
  "supersedes_id" UUID,
  "requested_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "confirmed_at" TIMESTAMPTZ(3),
  "cancelled_at" TIMESTAMPTZ(3),
  "completed_at" TIMESTAMPTZ(3),
  "expires_at" TIMESTAMPTZ(3),
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "appointments_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "appointments_slot_id_fkey" FOREIGN KEY ("slot_id") REFERENCES "pulih_private"."availability_slots"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "appointments_professional_id_fkey" FOREIGN KEY ("professional_id") REFERENCES "pulih_private"."professionals"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "appointments_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "pulih_private"."profiles"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "appointments_supersedes_id_fkey" FOREIGN KEY ("supersedes_id") REFERENCES "pulih_private"."appointments"("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

CREATE UNIQUE INDEX "appointments_active_slot_uidx"
  ON "pulih_private"."appointments"("slot_id")
  WHERE "status" IN ('REQUESTED', 'CONFIRMED');

CREATE INDEX "appointments_user_id_created_at_id_idx"
  ON "pulih_private"."appointments"("user_id", "created_at" DESC, "id" DESC);

CREATE INDEX "appointments_professional_id_created_at_id_idx"
  ON "pulih_private"."appointments"("professional_id", "created_at" DESC, "id" DESC);

CREATE TABLE "pulih_private"."conversations" (
  "id" UUID NOT NULL,
  "kind" "pulih_private"."ConversationKind" NOT NULL,
  "assignment_id" UUID,
  "appointment_id" UUID,
  "status" "pulih_private"."ConversationStatus" NOT NULL DEFAULT 'OPEN',
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "conversations_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "conversations_assignment_id_fkey" FOREIGN KEY ("assignment_id") REFERENCES "pulih_private"."job_assignments"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "conversations_appointment_id_fkey" FOREIGN KEY ("appointment_id") REFERENCES "pulih_private"."appointments"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "conversations_context_xor_check" CHECK (
    ("kind" = 'JOB' AND "assignment_id" IS NOT NULL AND "appointment_id" IS NULL)
    OR ("kind" = 'CONSULTATION' AND "appointment_id" IS NOT NULL AND "assignment_id" IS NULL)
  )
);

CREATE UNIQUE INDEX "conversations_assignment_id_uidx"
  ON "pulih_private"."conversations"("assignment_id")
  WHERE "assignment_id" IS NOT NULL;

CREATE UNIQUE INDEX "conversations_appointment_id_uidx"
  ON "pulih_private"."conversations"("appointment_id")
  WHERE "appointment_id" IS NOT NULL;

CREATE INDEX "conversations_kind_updated_at_id_idx"
  ON "pulih_private"."conversations"("kind", "updated_at" DESC, "id" DESC);

CREATE TABLE "pulih_private"."conversation_members" (
  "conversation_id" UUID NOT NULL,
  "user_id" UUID NOT NULL,
  "joined_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "revoked_at" TIMESTAMPTZ(3),
  "last_read_message_id" UUID,
  CONSTRAINT "conversation_members_pkey" PRIMARY KEY ("conversation_id", "user_id"),
  CONSTRAINT "conversation_members_conversation_id_fkey" FOREIGN KEY ("conversation_id") REFERENCES "pulih_private"."conversations"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "conversation_members_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "pulih_private"."profiles"("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

CREATE INDEX "conversation_members_user_id_joined_at_idx"
  ON "pulih_private"."conversation_members"("user_id", "joined_at" DESC);

CREATE TABLE "pulih_private"."messages" (
  "id" UUID NOT NULL,
  "conversation_id" UUID NOT NULL,
  "sender_id" UUID NOT NULL,
  "client_message_id" UUID NOT NULL,
  "body_ciphertext" TEXT NOT NULL,
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "removed_at" TIMESTAMPTZ(3),
  CONSTRAINT "messages_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "messages_conversation_id_sender_id_client_message_id_key" UNIQUE ("conversation_id", "sender_id", "client_message_id"),
  CONSTRAINT "messages_conversation_id_fkey" FOREIGN KEY ("conversation_id") REFERENCES "pulih_private"."conversations"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "messages_sender_id_fkey" FOREIGN KEY ("sender_id") REFERENCES "pulih_private"."profiles"("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

CREATE INDEX "messages_conversation_id_created_at_id_idx"
  ON "pulih_private"."messages"("conversation_id", "created_at" ASC, "id" ASC);

-- Seed 2 clearly labeled synthetic Sandbox professionals + future demo slots (TDD 4.7, D-024, D-038).
INSERT INTO "pulih_private"."professionals" (
  "id", "user_id", "display_name", "category", "specialties", "service_scope", "bio", "demo_only", "verification_status", "verified_at", "active"
)
VALUES
  (
    'f0600001-0000-4000-8000-000000000001',
    NULL,
    'Konselor Pemulihan Sintetis A (Mode Sandbox)',
    'COUNSELOR',
    '["Pemulihan kebiasaan digital", "Manajemen pemicu harian"]'::jsonb,
    'Simulasi sesi perkenalan 30 menit non-klinis khusus demo TECHCOMFEST 2027. Bukan layanan terapi medis atau diagnosis nyata.',
    'Profil contoh sintetis untuk menguji alur booking, jadwal ulang, dan pembatalan slot pada Mode Sandbox Pulih.',
    true,
    'VERIFIED',
    CURRENT_TIMESTAMP,
    true
  ),
  (
    'f0600001-0000-4000-8000-000000000002',
    NULL,
    'Perencana Keuangan Sintetis B (Mode Sandbox)',
    'FINANCIAL_ADVISOR',
    '["Penataan arus kas", "Prioritas pelunasan cicilan"]'::jsonb,
    'Simulasi sesi literasi keuangan 30 menit khusus demo TECHCOMFEST 2027. Tidak memberikan nasihat investasi atau pinjaman.',
    'Profil contoh sintetis untuk menguji alur booking koordinasi perencanaan keuangan pada Mode Sandbox Pulih.',
    true,
    'VERIFIED',
    CURRENT_TIMESTAMP,
    true
  )
ON CONFLICT ("id") DO NOTHING;

INSERT INTO "pulih_private"."availability_slots" (
  "id", "professional_id", "starts_at", "ends_at", "kind", "fee_idr", "status", "demo_only"
)
VALUES
  (
    'f0600002-0000-4000-8000-000000000001',
    'f0600001-0000-4000-8000-000000000001',
    date_trunc('hour', CURRENT_TIMESTAMP + INTERVAL '2 days') + INTERVAL '3 hours',
    date_trunc('hour', CURRENT_TIMESTAMP + INTERVAL '2 days') + INTERVAL '3 hours 30 minutes',
    'FREE_INTRO',
    0,
    'OPEN',
    true
  ),
  (
    'f0600002-0000-4000-8000-000000000002',
    'f0600001-0000-4000-8000-000000000001',
    date_trunc('hour', CURRENT_TIMESTAMP + INTERVAL '4 days') + INTERVAL '5 hours',
    date_trunc('hour', CURRENT_TIMESTAMP + INTERVAL '4 days') + INTERVAL '5 hours 30 minutes',
    'FREE_INTRO',
    0,
    'OPEN',
    true
  ),
  (
    'f0600002-0000-4000-8000-000000000003',
    'f0600001-0000-4000-8000-000000000002',
    date_trunc('hour', CURRENT_TIMESTAMP + INTERVAL '3 days') + INTERVAL '4 hours',
    date_trunc('hour', CURRENT_TIMESTAMP + INTERVAL '3 days') + INTERVAL '4 hours 30 minutes',
    'FREE_INTRO',
    0,
    'OPEN',
    true
  ),
  (
    'f0600002-0000-4000-8000-000000000004',
    'f0600001-0000-4000-8000-000000000002',
    date_trunc('hour', CURRENT_TIMESTAMP + INTERVAL '5 days') + INTERVAL '6 hours',
    date_trunc('hour', CURRENT_TIMESTAMP + INTERVAL '5 days') + INTERVAL '6 hours 30 minutes',
    'FREE_INTRO',
    0,
    'OPEN',
    true
  )
ON CONFLICT ("id") DO NOTHING;

REVOKE ALL ON
  "pulih_private"."professionals",
  "pulih_private"."availability_slots",
  "pulih_private"."appointments",
  "pulih_private"."conversations",
  "pulih_private"."conversation_members",
  "pulih_private"."messages"
  FROM PUBLIC, anon, authenticated;

GRANT SELECT, INSERT, UPDATE ON
  "pulih_private"."professionals",
  "pulih_private"."availability_slots",
  "pulih_private"."appointments",
  "pulih_private"."conversations",
  "pulih_private"."conversation_members",
  "pulih_private"."messages"
  TO pulih_runtime;

COMMIT;
