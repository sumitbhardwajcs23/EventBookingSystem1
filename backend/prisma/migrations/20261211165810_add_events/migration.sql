-- CreateEnum
CREATE TYPE "Category" AS ENUM ('concert', 'conference', 'sports', 'theatre');

-- CreateTable
CREATE TABLE "events" (
    "id" UUID NOT NULL,
    "event_code" VARCHAR(30) NOT NULL,
    "name" VARCHAR(150) NOT NULL,
    "venue" VARCHAR(150) NOT NULL,
    "category" "Category" NOT NULL,
    "event_date" TIMESTAMPTZ NOT NULL,
    "price_cents" INTEGER NOT NULL,
    "total_seats" INTEGER NOT NULL,
    "seats_available" INTEGER NOT NULL,
    "deleted_at" TIMESTAMPTZ,
    "created_by" UUID NOT NULL,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "events_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "events_event_code_key" ON "events"("event_code");

-- CreateIndex
CREATE INDEX "events_event_date_idx" ON "events"("event_date");

-- CreateIndex
CREATE INDEX "events_category_idx" ON "events"("category");

-- CreateIndex
CREATE INDEX "events_price_cents_idx" ON "events"("price_cents");

-- AddForeignKey
ALTER TABLE "events" ADD CONSTRAINT "events_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;


-- AddCheckConstraints
ALTER TABLE "events" ADD CONSTRAINT "events_price_cents_check" CHECK ("price_cents" >= 0);
ALTER TABLE "events" ADD CONSTRAINT "events_total_seats_check" CHECK ("total_seats" >= 0);
ALTER TABLE "events" ADD CONSTRAINT "events_seats_available_check" CHECK ("seats_available" >= 0 AND "seats_available" <= "total_seats");
