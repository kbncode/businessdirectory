-- Master Data: active flag + display order on every table the business form
-- reads; cities can belong directly to a country (no states); listings
-- reference their city by id. Additive, and backfills existing rows.

-- 1. isActive + displayOrder (existing rows: active, order 0 = sort by name).
ALTER TABLE "countries"                ADD COLUMN "isActive" BOOLEAN NOT NULL DEFAULT true, ADD COLUMN "displayOrder" INTEGER NOT NULL DEFAULT 0;
ALTER TABLE "states"                   ADD COLUMN "isActive" BOOLEAN NOT NULL DEFAULT true, ADD COLUMN "displayOrder" INTEGER NOT NULL DEFAULT 0;
ALTER TABLE "cities"                   ADD COLUMN "isActive" BOOLEAN NOT NULL DEFAULT true, ADD COLUMN "displayOrder" INTEGER NOT NULL DEFAULT 0;
ALTER TABLE "business_entities"        ADD COLUMN "isActive" BOOLEAN NOT NULL DEFAULT true, ADD COLUMN "displayOrder" INTEGER NOT NULL DEFAULT 0;
ALTER TABLE "business_types"           ADD COLUMN "isActive" BOOLEAN NOT NULL DEFAULT true, ADD COLUMN "displayOrder" INTEGER NOT NULL DEFAULT 0;
ALTER TABLE "business_main_categories" ADD COLUMN "isActive" BOOLEAN NOT NULL DEFAULT true, ADD COLUMN "displayOrder" INTEGER NOT NULL DEFAULT 0;
ALTER TABLE "business_sub_categories"  ADD COLUMN "isActive" BOOLEAN NOT NULL DEFAULT true, ADD COLUMN "displayOrder" INTEGER NOT NULL DEFAULT 0;

-- 2. cities.countryId, copied from each city's state; stateId becomes optional.
ALTER TABLE "cities" ADD COLUMN "countryId" TEXT;
UPDATE "cities" c SET "countryId" = s."countryId" FROM "states" s WHERE s."id" = c."stateId";
ALTER TABLE "cities" ALTER COLUMN "countryId" SET NOT NULL;
ALTER TABLE "cities" ALTER COLUMN "stateId" DROP NOT NULL;
CREATE INDEX "cities_countryId_idx" ON "cities"("countryId");
ALTER TABLE "cities" ADD CONSTRAINT "cities_countryId_fkey"
  FOREIGN KEY ("countryId") REFERENCES "countries"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- 3. businesses.cityId, matched from the free-text city within the listing's
-- state (case- and space-insensitive). Checked before running: all 46
-- listings match exactly one city; anything unmatched would stay NULL.
ALTER TABLE "businesses" ADD COLUMN "cityId" TEXT;
UPDATE "businesses" b
SET "cityId" = c."id"
FROM "cities" c
WHERE c."stateId" = b."stateId"
  AND lower(regexp_replace(trim(c."name"), '\s+', ' ', 'g')) = lower(regexp_replace(trim(b."city"), '\s+', ' ', 'g'));
CREATE INDEX "businesses_cityId_idx" ON "businesses"("cityId");
ALTER TABLE "businesses" ADD CONSTRAINT "businesses_cityId_fkey"
  FOREIGN KEY ("cityId") REFERENCES "cities"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
