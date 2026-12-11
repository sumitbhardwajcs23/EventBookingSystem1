-- AlterTable: add rich event fields and safely cast category enum to VARCHAR(50)
ALTER TABLE "events"
ADD COLUMN "address" VARCHAR(255) NOT NULL DEFAULT '',
ADD COLUMN "city" VARCHAR(100) NOT NULL DEFAULT '',
ADD COLUMN "description" TEXT NOT NULL DEFAULT '',
ADD COLUMN "image_url" VARCHAR(500),
ADD COLUMN "is_featured" BOOLEAN NOT NULL DEFAULT false,
ALTER COLUMN "category" TYPE VARCHAR(50) USING "category"::text;

-- DropEnum
DROP TYPE "Category";

-- CreateTable
CREATE TABLE "categories" (
    "slug" VARCHAR(50) NOT NULL,
    "name" VARCHAR(80) NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "categories_pkey" PRIMARY KEY ("slug")
);

-- Seed default categories
INSERT INTO "categories" ("slug", "name", "is_active", "sort_order") VALUES
  ('concert', 'Concerts', true, 1),
  ('sports', 'Sports', true, 2),
  ('theatre', 'Theatre', true, 3),
  ('conference', 'Conferences', true, 4),
  ('movies', 'Movies & Shows', true, 5),
  ('arts', 'Arts & Culture', true, 6),
  ('others', 'Others', true, 7)
ON CONFLICT ("slug") DO NOTHING;

-- CreateIndex
CREATE INDEX "events_city_idx" ON "events"("city");
CREATE INDEX "events_city_trgm_idx" ON "events" USING GIN ("city" gin_trgm_ops);
