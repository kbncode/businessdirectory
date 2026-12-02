import { unstable_cache } from "next/cache";
import { prisma } from "@/lib/prisma";
import { HOME_CACHE_TAGS } from "@/lib/home-cache";
import { POPULAR_SEARCHES } from "@/lib/home-config";
import { getApprovedCityCounts } from "@/lib/queries/city-counts";

// Data for the home page search panel. Both reads are cached for an hour:
// they change only when listings are approved, and a slightly stale city
// list or chip order is harmless.
const ONE_HOUR = 60 * 60;

// Cities that have at least one approved listing, A–Z. Built from the shared
// grouped city count (case variants merged, most common spelling kept).
// /browse matches city case-insensitively, so any spelling finds them all.
export async function getSearchCities(): Promise<string[]> {
  const counts = await getApprovedCityCounts();
  return Object.values(counts)
    .map((c) => c.name)
    .sort((a, b) => a.localeCompare(b));
}

export interface PopularSearchChip {
  label: string;
  href: string;
}

const getTopCategoryChips = unstable_cache(
  async (limit: number): Promise<PopularSearchChip[]> => {
    const groups = await prisma.business.groupBy({
      by: ["mainCategoryId"],
      where: { status: "APPROVED" },
      _count: { mainCategoryId: true },
      orderBy: { _count: { mainCategoryId: "desc" } },
      take: limit,
    });
    if (groups.length === 0) return [];

    const categories = await prisma.businessMainCategory.findMany({
      where: { id: { in: groups.map((g) => g.mainCategoryId) } },
      select: { id: true, name: true },
    });
    const nameById = new Map(categories.map((c) => [c.id, c.name]));

    return groups
      .filter((g) => nameById.has(g.mainCategoryId))
      .map((g) => ({
        label: nameById.get(g.mainCategoryId) as string,
        href: `/browse?mainCategory=${encodeURIComponent(g.mainCategoryId)}`,
      }));
  },
  ["home-search-top-categories"],
  { tags: [HOME_CACHE_TAGS.listings], revalidate: ONE_HOUR }
);

export async function getPopularSearchChips(): Promise<PopularSearchChip[]> {
  if (POPULAR_SEARCHES.mode === "categories") {
    return getTopCategoryChips(POPULAR_SEARCHES.limit);
  }
  return POPULAR_SEARCHES.items
    .filter((item) => item.href || item.query)
    .map((item) => ({
      label: item.label,
      href: item.href ?? `/browse?q=${encodeURIComponent(item.query as string)}`,
    }));
}
