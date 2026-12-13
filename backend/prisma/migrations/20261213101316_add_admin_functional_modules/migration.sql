-- AlterTable
ALTER TABLE "bookings" ADD COLUMN     "discount_cents" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "promo_code" VARCHAR(40),
ADD COLUMN     "promotion_id" UUID,
ADD COLUMN     "subtotal_cents" INTEGER,
ADD COLUMN     "ticket_tier_id" UUID,
ADD COLUMN     "ticket_tier_name" VARCHAR(80);

-- AlterTable
ALTER TABLE "promotions" ADD COLUMN     "applicable_categories" TEXT[] DEFAULT ARRAY[]::TEXT[],
ADD COLUMN     "applicable_cities" TEXT[] DEFAULT ARRAY[]::TEXT[],
ADD COLUMN     "applicable_event_ids" TEXT[] DEFAULT ARRAY[]::TEXT[],
ADD COLUMN     "max_discount_cents" INTEGER,
ADD COLUMN     "min_booking_amount_cents" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "per_user_usage_limit" INTEGER,
ADD COLUMN     "total_usage_limit" INTEGER;

-- CreateTable
CREATE TABLE "ticket_tiers" (
    "id" UUID NOT NULL,
    "event_id" UUID NOT NULL,
    "name" VARCHAR(80) NOT NULL,
    "description" VARCHAR(300) NOT NULL DEFAULT '',
    "price_cents" INTEGER NOT NULL,
    "total_quantity" INTEGER NOT NULL,
    "available_qty" INTEGER NOT NULL,
    "sold_quantity" INTEGER NOT NULL DEFAULT 0,
    "reserved_qty" INTEGER NOT NULL DEFAULT 0,
    "sale_starts_at" TIMESTAMPTZ(6),
    "sale_ends_at" TIMESTAMPTZ(6),
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "ticket_tiers_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "inventory_adjustments" (
    "id" UUID NOT NULL,
    "event_id" UUID NOT NULL,
    "ticket_tier_id" UUID,
    "adjusted_by" UUID NOT NULL,
    "action" VARCHAR(40) NOT NULL,
    "delta_qty" INTEGER NOT NULL DEFAULT 0,
    "previous_qty" INTEGER NOT NULL DEFAULT 0,
    "new_qty" INTEGER NOT NULL DEFAULT 0,
    "reason" VARCHAR(255) NOT NULL DEFAULT '',
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "inventory_adjustments_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "promotion_redemptions" (
    "id" UUID NOT NULL,
    "promotion_id" UUID NOT NULL,
    "booking_id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "event_id" UUID NOT NULL,
    "promo_code" VARCHAR(40) NOT NULL,
    "discount_amount_cents" INTEGER NOT NULL,
    "status" VARCHAR(20) NOT NULL DEFAULT 'APPLIED',
    "redeemed_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "reversed_at" TIMESTAMPTZ(6),

    CONSTRAINT "promotion_redemptions_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "ticket_tiers_event_id_idx" ON "ticket_tiers"("event_id");

-- CreateIndex
CREATE UNIQUE INDEX "ticket_tiers_event_id_name_key" ON "ticket_tiers"("event_id", "name");

-- CreateIndex
CREATE INDEX "inventory_adjustments_event_id_created_at_idx" ON "inventory_adjustments"("event_id", "created_at");

-- CreateIndex
CREATE UNIQUE INDEX "promotion_redemptions_booking_id_key" ON "promotion_redemptions"("booking_id");

-- CreateIndex
CREATE INDEX "promotion_redemptions_promotion_id_user_id_idx" ON "promotion_redemptions"("promotion_id", "user_id");

-- AddForeignKey
ALTER TABLE "ticket_tiers" ADD CONSTRAINT "ticket_tiers_event_id_fkey" FOREIGN KEY ("event_id") REFERENCES "events"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "inventory_adjustments" ADD CONSTRAINT "inventory_adjustments_event_id_fkey" FOREIGN KEY ("event_id") REFERENCES "events"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "inventory_adjustments" ADD CONSTRAINT "inventory_adjustments_ticket_tier_id_fkey" FOREIGN KEY ("ticket_tier_id") REFERENCES "ticket_tiers"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "inventory_adjustments" ADD CONSTRAINT "inventory_adjustments_adjusted_by_fkey" FOREIGN KEY ("adjusted_by") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "promotion_redemptions" ADD CONSTRAINT "promotion_redemptions_promotion_id_fkey" FOREIGN KEY ("promotion_id") REFERENCES "promotions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "promotion_redemptions" ADD CONSTRAINT "promotion_redemptions_booking_id_fkey" FOREIGN KEY ("booking_id") REFERENCES "bookings"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "promotion_redemptions" ADD CONSTRAINT "promotion_redemptions_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "promotion_redemptions" ADD CONSTRAINT "promotion_redemptions_event_id_fkey" FOREIGN KEY ("event_id") REFERENCES "events"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "bookings" ADD CONSTRAINT "bookings_ticket_tier_id_fkey" FOREIGN KEY ("ticket_tier_id") REFERENCES "ticket_tiers"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "bookings" ADD CONSTRAINT "bookings_promotion_id_fkey" FOREIGN KEY ("promotion_id") REFERENCES "promotions"("id") ON DELETE SET NULL ON UPDATE CASCADE;


-- PostgreSQL CHECK constraints for inventory, promotion limits, and booking discount integrity
ALTER TABLE "ticket_tiers"
  ADD CONSTRAINT "ticket_tiers_price_non_neg" CHECK ("price_cents" >= 0),
  ADD CONSTRAINT "ticket_tiers_total_non_neg" CHECK ("total_quantity" >= 0),
  ADD CONSTRAINT "ticket_tiers_avail_non_neg" CHECK ("available_qty" >= 0),
  ADD CONSTRAINT "ticket_tiers_sold_non_neg" CHECK ("sold_quantity" >= 0),
  ADD CONSTRAINT "ticket_tiers_reserved_non_neg" CHECK ("reserved_qty" >= 0),
  ADD CONSTRAINT "ticket_tiers_capacity_bounds" CHECK ("sold_quantity" + "reserved_qty" <= "total_quantity" AND "available_qty" <= "total_quantity");

ALTER TABLE "promotions"
  ADD CONSTRAINT "promotions_discount_value_non_neg" CHECK ("discount_value" >= 0),
  ADD CONSTRAINT "promotions_min_booking_non_neg" CHECK ("min_booking_amount_cents" >= 0),
  ADD CONSTRAINT "promotions_max_discount_valid" CHECK ("max_discount_cents" IS NULL OR "max_discount_cents" >= 0),
  ADD CONSTRAINT "promotions_total_limit_valid" CHECK ("total_usage_limit" IS NULL OR "total_usage_limit" >= 1),
  ADD CONSTRAINT "promotions_user_limit_valid" CHECK ("per_user_usage_limit" IS NULL OR "per_user_usage_limit" >= 1);

ALTER TABLE "bookings"
  ADD CONSTRAINT "bookings_discount_non_neg" CHECK ("discount_cents" >= 0);

ALTER TABLE "promotion_redemptions"
  ADD CONSTRAINT "promotion_redemptions_discount_non_neg" CHECK ("discount_amount_cents" >= 0);
