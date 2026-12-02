import { unstable_cache } from "next/cache";
import { prisma } from "@/lib/prisma";
import { HOME_CACHE_TAGS } from "@/lib/home-cache";
import { getMainCategories } from "@/lib/queries/business";

// How many category cards the home page shows before the "All categories"
// card. 14 + 1 fills three rows of five on desktop, as in docs/home-v2.png.
export const HOME_CATEGORY_COUNT = 14;

// Approved listings per main category, cached for an hour.
export const getApprovedCountsByCategory = unstable_cache(
  async (): Promise<Record<string, number>> => {
    const groups = await prisma.business.groupBy({
      by: ["mainCategoryId"],
      where: { status: "APPROVED" },
      _count: { mainCategoryId: true },
    });
    return Object.fromEntries(groups.map((g) => [g.mainCategoryId, g._count.mainCategoryId]));
  },
  ["home-category-counts"],
  { tags: [HOME_CACHE_TAGS.listings], revalidate: 60 * 60 }
);

// The active categories with the most approved listings (ties broken by
// name), then shown in the admin's display order, then A–Z. Category rows
// come from the tag-cached getMainCategories, so an admin's icon, colour,
// slug, order or active change shows immediately.
export async function getHomeCategories(limit = HOME_CATEGORY_COUNT) {
  return (await getTopCategoriesByCount(limit)).sort(
    (a, b) => a.displayOrder - b.displayOrder || a.name.localeCompare(b.name)
  );
}

// The `limit` active categories with the most approved listings, most
// first (ties by name).
export async function getTopCategoriesByCount(limit: number) {
  const [categories, counts] = await Promise.all([getMainCategories(), getApprovedCountsByCategory()]);

  return categories
    .filter((c) => c.isActive)
    .sort((a, b) => (counts[b.id] ?? 0) - (counts[a.id] ?? 0) || a.name.localeCompare(b.name))
    .slice(0, limit);
}
