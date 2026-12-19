-- CreateTable
CREATE TABLE "listing_daily_stats" (
    "property_id" UUID NOT NULL,
    "day" DATE NOT NULL,
    "views" INTEGER NOT NULL DEFAULT 0,
    "wa_clicks" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "listing_daily_stats_pkey" PRIMARY KEY ("property_id","day")
);

-- CreateIndex
CREATE INDEX "listing_daily_stats_day_idx" ON "listing_daily_stats"("day");

-- AddForeignKey
ALTER TABLE "listing_daily_stats" ADD CONSTRAINT "listing_daily_stats_property_id_fkey" FOREIGN KEY ("property_id") REFERENCES "properties"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Deny-all RLS like every other table (PRD 9.2): only the server (table owner) reads it.
ALTER TABLE "listing_daily_stats" ENABLE ROW LEVEL SECURITY;
