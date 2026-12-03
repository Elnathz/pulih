BEGIN;

CREATE TYPE "pulih_private"."PostCategory" AS ENUM ('JOURNEY', 'SUPPORT', 'MILESTONE', 'PRODUCTIVITY');
CREATE TYPE "pulih_private"."ContentStatus" AS ENUM ('PENDING', 'APPROVED', 'REJECTED', 'REMOVED');
CREATE TYPE "pulih_private"."ReactionKind" AS ENUM ('SUPPORT');
CREATE TYPE "pulih_private"."ReportReasonCode" AS ENUM (
  'PROMO_GAMBLING',
  'EXTERNAL_LINK_OR_CONTACT',
  'HARASSMENT',
  'SELF_HARM_CONCERN',
  'SPAM',
  'OTHER'
);
CREATE TYPE "pulih_private"."ReportStatus" AS ENUM ('OPEN', 'RESOLVED', 'DISMISSED');
CREATE TYPE "pulih_private"."SanctionAction" AS ENUM ('WARN', 'SUSPEND');

CREATE TABLE "pulih_private"."feature_flags" (
  "id" UUID NOT NULL,
  "key" VARCHAR(64) NOT NULL,
  "environment" VARCHAR(32) NOT NULL DEFAULT 'default',
  "enabled" BOOLEAN NOT NULL DEFAULT false,
  "config" JSONB NOT NULL DEFAULT '{}'::jsonb,
  "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "feature_flags_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "feature_flags_key_environment_key" UNIQUE ("key", "environment")
);

CREATE TABLE "pulih_private"."posts" (
  "id" UUID NOT NULL,
  "author_id" UUID NOT NULL,
  "category" "pulih_private"."PostCategory" NOT NULL,
  "body" TEXT NOT NULL,
  "status" "pulih_private"."ContentStatus" NOT NULL DEFAULT 'PENDING',
  "revision" INTEGER NOT NULL DEFAULT 1,
  "edited_at" TIMESTAMPTZ(3),
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "posts_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "posts_author_id_fkey" FOREIGN KEY ("author_id") REFERENCES "pulih_private"."profiles"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "posts_body_length_check" CHECK (char_length("body") BETWEEN 1 AND 1000),
  CONSTRAINT "posts_revision_positive_check" CHECK ("revision" > 0)
);

CREATE INDEX "posts_status_created_at_id_idx"
  ON "pulih_private"."posts"("status", "created_at" DESC, "id" DESC);
CREATE INDEX "posts_author_id_created_at_id_idx"
  ON "pulih_private"."posts"("author_id", "created_at" DESC, "id" DESC);

CREATE TABLE "pulih_private"."comments" (
  "id" UUID NOT NULL,
  "post_id" UUID NOT NULL,
  "author_id" UUID NOT NULL,
  "parent_id" UUID,
  "body" TEXT NOT NULL,
  "status" "pulih_private"."ContentStatus" NOT NULL DEFAULT 'PENDING',
  "edited_at" TIMESTAMPTZ(3),
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "comments_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "comments_post_id_fkey" FOREIGN KEY ("post_id") REFERENCES "pulih_private"."posts"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "comments_author_id_fkey" FOREIGN KEY ("author_id") REFERENCES "pulih_private"."profiles"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "comments_parent_id_fkey" FOREIGN KEY ("parent_id") REFERENCES "pulih_private"."comments"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "comments_body_length_check" CHECK (char_length("body") BETWEEN 1 AND 500)
);

CREATE INDEX "comments_post_id_status_created_at_id_idx"
  ON "pulih_private"."comments"("post_id", "status", "created_at" ASC, "id" ASC);
CREATE INDEX "comments_author_id_created_at_idx"
  ON "pulih_private"."comments"("author_id", "created_at" DESC);

CREATE TABLE "pulih_private"."reactions" (
  "user_id" UUID NOT NULL,
  "post_id" UUID NOT NULL,
  "kind" "pulih_private"."ReactionKind" NOT NULL DEFAULT 'SUPPORT',
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "reactions_pkey" PRIMARY KEY ("user_id", "post_id"),
  CONSTRAINT "reactions_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "pulih_private"."profiles"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "reactions_post_id_fkey" FOREIGN KEY ("post_id") REFERENCES "pulih_private"."posts"("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

CREATE INDEX "reactions_post_id_idx" ON "pulih_private"."reactions"("post_id");

CREATE TABLE "pulih_private"."bookmarks" (
  "user_id" UUID NOT NULL,
  "post_id" UUID NOT NULL,
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "bookmarks_pkey" PRIMARY KEY ("user_id", "post_id"),
  CONSTRAINT "bookmarks_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "pulih_private"."profiles"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "bookmarks_post_id_fkey" FOREIGN KEY ("post_id") REFERENCES "pulih_private"."posts"("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

CREATE INDEX "bookmarks_user_id_created_at_idx"
  ON "pulih_private"."bookmarks"("user_id", "created_at" DESC);

CREATE TABLE "pulih_private"."user_blocks" (
  "blocker_id" UUID NOT NULL,
  "blocked_id" UUID NOT NULL,
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "user_blocks_pkey" PRIMARY KEY ("blocker_id", "blocked_id"),
  CONSTRAINT "user_blocks_blocker_id_fkey" FOREIGN KEY ("blocker_id") REFERENCES "pulih_private"."profiles"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "user_blocks_blocked_id_fkey" FOREIGN KEY ("blocked_id") REFERENCES "pulih_private"."profiles"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "user_blocks_distinct_users_check" CHECK ("blocker_id" <> "blocked_id")
);

CREATE INDEX "user_blocks_blocked_id_idx" ON "pulih_private"."user_blocks"("blocked_id");

CREATE TABLE "pulih_private"."content_reports" (
  "id" UUID NOT NULL,
  "reporter_id" UUID NOT NULL,
  "post_id" UUID,
  "comment_id" UUID,
  "reason_code" "pulih_private"."ReportReasonCode" NOT NULL,
  "note_ciphertext" TEXT,
  "status" "pulih_private"."ReportStatus" NOT NULL DEFAULT 'OPEN',
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "content_reports_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "content_reports_reporter_id_fkey" FOREIGN KEY ("reporter_id") REFERENCES "pulih_private"."profiles"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "content_reports_post_id_fkey" FOREIGN KEY ("post_id") REFERENCES "pulih_private"."posts"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "content_reports_comment_id_fkey" FOREIGN KEY ("comment_id") REFERENCES "pulih_private"."comments"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "content_reports_single_target_check" CHECK (
    (("post_id" IS NOT NULL)::int + ("comment_id" IS NOT NULL)::int) = 1
  )
);

CREATE INDEX "content_reports_status_created_at_id_idx"
  ON "pulih_private"."content_reports"("status", "created_at" ASC, "id" ASC);
CREATE UNIQUE INDEX "content_reports_open_post_uidx"
  ON "pulih_private"."content_reports"("reporter_id", "post_id")
  WHERE "post_id" IS NOT NULL AND "status" = 'OPEN';
CREATE UNIQUE INDEX "content_reports_open_comment_uidx"
  ON "pulih_private"."content_reports"("reporter_id", "comment_id")
  WHERE "comment_id" IS NOT NULL AND "status" = 'OPEN';

CREATE TABLE "pulih_private"."sanctions" (
  "id" UUID NOT NULL,
  "user_id" UUID NOT NULL,
  "action" "pulih_private"."SanctionAction" NOT NULL,
  "reason_code" VARCHAR(64) NOT NULL,
  "starts_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "ends_at" TIMESTAMPTZ(3),
  "revoked_at" TIMESTAMPTZ(3),
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "sanctions_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "sanctions_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "pulih_private"."profiles"("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

CREATE INDEX "sanctions_user_id_action_ends_at_idx"
  ON "pulih_private"."sanctions"("user_id", "action", "ends_at");

INSERT INTO "pulih_private"."feature_flags" ("id", "key", "environment", "enabled", "config")
VALUES (
  '7b801f20-41aa-4d62-9b10-000000000001',
  'community_write_enabled',
  'default',
  false,
  '{"description":"Kill switch fitur tulis Ruang Cerita saat moderator belum siap (AGENTS 9, TDD 5.4)"}'::jsonb
) ON CONFLICT ("key", "environment") DO NOTHING;

REVOKE ALL ON
  "pulih_private"."feature_flags",
  "pulih_private"."posts",
  "pulih_private"."comments",
  "pulih_private"."reactions",
  "pulih_private"."bookmarks",
  "pulih_private"."user_blocks",
  "pulih_private"."content_reports",
  "pulih_private"."sanctions"
  FROM PUBLIC, anon, authenticated;

GRANT SELECT, UPDATE ON "pulih_private"."feature_flags" TO pulih_runtime;
GRANT SELECT, INSERT, UPDATE ON
  "pulih_private"."posts",
  "pulih_private"."comments",
  "pulih_private"."content_reports",
  "pulih_private"."sanctions"
  TO pulih_runtime;
GRANT SELECT, INSERT, DELETE ON
  "pulih_private"."reactions",
  "pulih_private"."bookmarks",
  "pulih_private"."user_blocks"
  TO pulih_runtime;

COMMIT;
