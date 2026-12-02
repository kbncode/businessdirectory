-- Home page: approved-listing counts grouped by city and by main category.
CREATE INDEX "businesses_status_city_idx" ON "businesses"("status", "city");

CREATE INDEX "businesses_status_mainCategoryId_idx" ON "businesses"("status", "mainCategoryId");
