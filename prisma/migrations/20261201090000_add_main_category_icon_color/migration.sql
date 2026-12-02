-- AlterTable: optional home page card icon/color for main categories.
-- Additive and nullable, so existing rows and older app versions keep working.
ALTER TABLE "business_main_categories" ADD COLUMN "icon" TEXT,
ADD COLUMN "color" TEXT;
