-- AlterTable
ALTER TABLE "events" ADD COLUMN     "is_demo" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "organizer" VARCHAR(120) NOT NULL DEFAULT 'StagePass Live';

-- CreateTable
CREATE TABLE "promotions" (
    "id" UUID NOT NULL,
    "code" VARCHAR(40) NOT NULL,
    "title" VARCHAR(120) NOT NULL,
    "description" TEXT NOT NULL DEFAULT '',
    "badge_text" VARCHAR(50) NOT NULL,
    "discount_label" VARCHAR(60) NOT NULL,
    "min_tickets" INTEGER NOT NULL DEFAULT 1,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "is_demo" BOOLEAN NOT NULL DEFAULT true,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "promotions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "newsletter_subscriptions" (
    "id" UUID NOT NULL,
    "email" VARCHAR(255) NOT NULL,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "newsletter_subscriptions_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "promotions_code_key" ON "promotions"("code");

-- CreateIndex
CREATE UNIQUE INDEX "newsletter_subscriptions_email_key" ON "newsletter_subscriptions"("email");

-- Keep trigram search indexes aligned with organizer & city search
CREATE INDEX IF NOT EXISTS "events_city_trgm_idx" ON "events" USING GIN ("city" gin_trgm_ops);
CREATE INDEX IF NOT EXISTS "events_organizer_trgm_idx" ON "events" USING GIN ("organizer" gin_trgm_ops);

-- Upsert 8 primary StagePass categories cleanly
INSERT INTO "categories" ("slug", "name", "is_active", "sort_order") VALUES
  ('concert', 'Music & Concerts', true, 1),
  ('sports', 'Sports', true, 2),
  ('theatre', 'Theatre', true, 3),
  ('comedy', 'Comedy', true, 4),
  ('conference', 'Conferences', true, 5),
  ('festivals', 'Festivals', true, 6),
  ('workshops', 'Workshops', true, 7),
  ('arts', 'Arts & Culture', true, 8)
ON CONFLICT ("slug") DO UPDATE SET
  "name" = EXCLUDED."name",
  "is_active" = EXCLUDED."is_active",
  "sort_order" = EXCLUDED."sort_order";

UPDATE "categories" SET "is_active" = false WHERE "slug" IN ('movies', 'others');
