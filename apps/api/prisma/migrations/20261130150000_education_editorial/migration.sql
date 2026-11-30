BEGIN;

CREATE TYPE "pulih_private"."ArticleKind" AS ENUM ('INTERNAL', 'EXTERNAL');
CREATE TYPE "pulih_private"."ArticleStatus" AS ENUM (
  'DRAFT', 'PENDING_REVIEW', 'REVISION_REQUIRED', 'REJECTED', 'PUBLISHED', 'ARCHIVED'
);

CREATE TABLE "pulih_private"."article_categories" (
  "id" UUID NOT NULL,
  "slug" VARCHAR(64) NOT NULL,
  "name" VARCHAR(100) NOT NULL,
  CONSTRAINT "article_categories_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "pulih_private"."articles" (
  "id" UUID NOT NULL,
  "category_id" UUID NOT NULL,
  "kind" "pulih_private"."ArticleKind" NOT NULL,
  "slug" VARCHAR(120) NOT NULL,
  "title" VARCHAR(160) NOT NULL,
  "summary" VARCHAR(400) NOT NULL,
  "body" TEXT NOT NULL,
  "sources" JSONB NOT NULL,
  "author_id" UUID NOT NULL,
  "editorial_reviewer_id" UUID,
  "requires_clinical_review" BOOLEAN NOT NULL,
  "review_reason" VARCHAR(300),
  "status" "pulih_private"."ArticleStatus" NOT NULL DEFAULT 'DRAFT',
  "revision" INTEGER NOT NULL DEFAULT 1,
  "reviewed_at" TIMESTAMPTZ(3),
  "published_at" TIMESTAMPTZ(3),
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(3) NOT NULL,
  CONSTRAINT "articles_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "articles_category_id_fkey" FOREIGN KEY ("category_id") REFERENCES "pulih_private"."article_categories"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "articles_author_id_fkey" FOREIGN KEY ("author_id") REFERENCES "pulih_private"."profiles"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "articles_editorial_reviewer_id_fkey" FOREIGN KEY ("editorial_reviewer_id") REFERENCES "pulih_private"."profiles"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "articles_revision_positive" CHECK ("revision" > 0),
  CONSTRAINT "articles_sources_array" CHECK (jsonb_typeof("sources") = 'array'),
  CONSTRAINT "articles_independent_reviewer" CHECK ("author_id" <> "editorial_reviewer_id"),
  CONSTRAINT "articles_published_review" CHECK ("status" <> 'PUBLISHED' OR (
    "editorial_reviewer_id" IS NOT NULL AND "reviewed_at" IS NOT NULL AND "published_at" IS NOT NULL
    AND NOT "requires_clinical_review" AND jsonb_array_length("sources") > 0
  ))
);

CREATE TABLE "pulih_private"."article_editors" (
  "article_id" UUID NOT NULL,
  "editor_id" UUID NOT NULL,
  CONSTRAINT "article_editors_pkey" PRIMARY KEY ("article_id", "editor_id"),
  CONSTRAINT "article_editors_article_id_fkey" FOREIGN KEY ("article_id") REFERENCES "pulih_private"."articles"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "article_editors_editor_id_fkey" FOREIGN KEY ("editor_id") REFERENCES "pulih_private"."profiles"("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

CREATE TABLE "pulih_private"."article_decision_reasons" (
  "article_id" UUID NOT NULL,
  "revision" INTEGER NOT NULL CHECK ("revision" > 0),
  "reason" VARCHAR(300) NOT NULL,
  CONSTRAINT "article_decision_reasons_pkey" PRIMARY KEY ("article_id", "revision"),
  CONSTRAINT "article_decision_reasons_article_id_fkey" FOREIGN KEY ("article_id") REFERENCES "pulih_private"."articles"("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

CREATE UNIQUE INDEX "article_categories_slug_key" ON "pulih_private"."article_categories"("slug");
CREATE UNIQUE INDEX "articles_slug_key" ON "pulih_private"."articles"("slug");
CREATE INDEX "articles_status_published_at_id_idx" ON "pulih_private"."articles"("status", "published_at", "id");
CREATE INDEX "articles_status_created_at_id_idx" ON "pulih_private"."articles"("status", "created_at", "id");
CREATE INDEX "articles_category_id_status_published_at_id_idx" ON "pulih_private"."articles"("category_id", "status", "published_at", "id");

INSERT INTO "pulih_private"."article_categories" ("id", "slug", "name") VALUES
  ('a940e274-ad6b-418d-9d86-8f5186379e4d', 'kenali-judol', 'Kenali Judol'),
  ('d901a0dd-62c2-43fe-af9b-14b9cdb258b8', 'pemulihan', 'Pemulihan'),
  ('4292d3aa-179b-423c-9d29-25062aab614f', 'dukungan', 'Dukungan');

REVOKE ALL ON "pulih_private"."article_categories", "pulih_private"."articles", "pulih_private"."article_editors", "pulih_private"."article_decision_reasons"
  FROM PUBLIC, anon, authenticated;
GRANT SELECT ON "pulih_private"."article_categories" TO pulih_runtime;
GRANT SELECT, INSERT, UPDATE ON "pulih_private"."articles" TO pulih_runtime;
GRANT SELECT, INSERT ON "pulih_private"."article_editors", "pulih_private"."article_decision_reasons" TO pulih_runtime;

COMMIT;
