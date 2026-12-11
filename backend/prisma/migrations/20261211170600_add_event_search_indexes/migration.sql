-- Enable pg_trgm extension for fast case-insensitive substring search (ILIKE)
CREATE EXTENSION IF NOT EXISTS pg_trgm;

-- GIN trigram indexes on name and venue for search queries
CREATE INDEX "events_name_trgm_idx" ON "events" USING GIN ("name" gin_trgm_ops);
CREATE INDEX "events_venue_trgm_idx" ON "events" USING GIN ("venue" gin_trgm_ops);

-- Partial index for active upcoming event listings
CREATE INDEX "events_active_date_idx" ON "events" ("event_date") WHERE "deleted_at" IS NULL;
