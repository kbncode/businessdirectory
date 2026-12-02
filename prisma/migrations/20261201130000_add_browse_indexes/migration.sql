-- /browse: "Recently updated" sort.
CREATE INDEX "businesses_status_updatedAt_idx" ON "businesses"("status", "updatedAt");

-- /browse city filter matches case-insensitively on lower(trim(city)),
-- which a plain (status, city) index can't serve. Expression index, so it
-- lives in raw SQL only (Prisma's schema can't express it).
CREATE INDEX "businesses_status_lower_city_idx" ON "businesses"("status", lower(trim("city")));

-- /browse "Name A–Z" sort orders by lower(businessName).
CREATE INDEX "businesses_status_lower_name_idx" ON "businesses"("status", lower("businessName"));
