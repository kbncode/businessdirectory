-- AlterTable: optional pinned home page position for a city (null = automatic).
ALTER TABLE "home_city_features" ADD COLUMN "displayOrder" INTEGER;
