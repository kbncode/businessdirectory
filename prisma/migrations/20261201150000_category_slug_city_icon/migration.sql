-- Main categories: stored URL slug (used by /browse?category=…), plus seeded
-- defaults for the existing icon/colour columns. Cities: optional icon.
-- Icon values are keys of CATEGORY_ICONS, colours keys of CATEGORY_COLORS
-- (lib/category-style.tsx). Slugs equal the ones /browse already derived
-- from the names, so existing links keep working.

-- 1. Main category slug.
ALTER TABLE "business_main_categories" ADD COLUMN "slug" TEXT;

-- 2. Defaults: slug (same as before), icon and colour for every existing category.
UPDATE "business_main_categories" SET "slug" = 'agriculture-allied-industries', "icon" = 'sprout', "color" = 'lime' WHERE "id" = 'MC1';  -- Agriculture & Allied Industries
UPDATE "business_main_categories" SET "slug" = 'construction-real-estate', "icon" = 'building', "color" = 'amber' WHERE "id" = 'MC8';  -- Construction & Real Estate
UPDATE "business_main_categories" SET "slug" = 'education-training', "icon" = 'graduation-cap', "color" = 'sky' WHERE "id" = 'MC5';  -- Education & Training
UPDATE "business_main_categories" SET "slug" = 'energy-power', "icon" = 'zap', "color" = 'yellow' WHERE "id" = 'MC14';  -- Energy & Power
UPDATE "business_main_categories" SET "slug" = 'environmental-services', "icon" = 'globe', "color" = 'emerald' WHERE "id" = 'MC16';  -- Environmental Services
UPDATE "business_main_categories" SET "slug" = 'financial-services', "icon" = 'indian-rupee', "color" = 'orange' WHERE "id" = 'MC6';  -- Financial Services
UPDATE "business_main_categories" SET "slug" = 'government-public-services', "icon" = 'landmark', "color" = 'slate' WHERE "id" = 'MC19';  -- Government & Public Services
UPDATE "business_main_categories" SET "slug" = 'healthcare-medical-services', "icon" = 'heart-pulse', "color" = 'rose' WHERE "id" = 'MC4';  -- Healthcare & Medical Services
UPDATE "business_main_categories" SET "slug" = 'hospitality-tourism', "icon" = 'plane', "color" = 'pink' WHERE "id" = 'MC10';  -- Hospitality & Tourism
UPDATE "business_main_categories" SET "slug" = 'import-export', "icon" = 'package', "color" = 'teal' WHERE "id" = 'MC17';  -- Import & Export
UPDATE "business_main_categories" SET "slug" = 'information-technology-software-services', "icon" = 'monitor', "color" = 'indigo' WHERE "id" = 'MC3';  -- Information Technology & Software Services
UPDATE "business_main_categories" SET "slug" = 'manufacturing', "icon" = 'factory', "color" = 'stone' WHERE "id" = 'MC2';  -- Manufacturing
UPDATE "business_main_categories" SET "slug" = 'professional-services', "icon" = 'briefcase', "color" = 'purple' WHERE "id" = 'MC11';  -- Professional Services
UPDATE "business_main_categories" SET "slug" = 'retail-trade', "icon" = 'shopping-bag', "color" = 'orange' WHERE "id" = 'MC7';  -- Retail Trade
UPDATE "business_main_categories" SET "slug" = 'media-entertainment', "icon" = 'clapperboard', "color" = 'fuchsia' WHERE "id" = 'MC13';  -- Media & Entertainment
UPDATE "business_main_categories" SET "slug" = 'non-profit-social-services', "icon" = 'hand-heart', "color" = 'red' WHERE "id" = 'MC18';  -- Non-Profit & Social Services
UPDATE "business_main_categories" SET "slug" = 'personal-services', "icon" = 'scissors', "color" = 'violet' WHERE "id" = 'MC12';  -- Personal Services
UPDATE "business_main_categories" SET "slug" = 'sports-recreation', "icon" = 'trophy', "color" = 'lime' WHERE "id" = 'MC20';  -- Sports & Recreation
UPDATE "business_main_categories" SET "slug" = 'telecommunications', "icon" = 'radio', "color" = 'cyan' WHERE "id" = 'MC15';  -- Telecommunications
UPDATE "business_main_categories" SET "slug" = 'transportation-logistics', "icon" = 'truck', "color" = 'blue' WHERE "id" = 'MC9';  -- Transportation & Logistics

-- Any category not listed above (none today) gets its id as slug.
UPDATE "business_main_categories" SET "slug" = lower("id") WHERE "slug" IS NULL;
ALTER TABLE "business_main_categories" ALTER COLUMN "slug" SET NOT NULL;
CREATE UNIQUE INDEX "business_main_categories_slug_key" ON "business_main_categories"("slug");

-- 3. City icon (optional).
ALTER TABLE "cities" ADD COLUMN "icon" TEXT;
