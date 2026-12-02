import { unstable_cache } from "next/cache";
import { prisma } from "@/lib/prisma";
import { HOME_CACHE_TAGS } from "@/lib/home-cache";
import { getSearchCities } from "@/lib/queries/home-search";

export interface HomeStats {
  approvedBusinesses: number;
  citiesCovered: number;
}

// Live counts for the home page stats strip, cached for an hour.
// - approvedBusinesses: listings with status APPROVED.
// - citiesCovered: distinct cities (case-insensitive) that have at least
//   one approved listing, the same list as the search panel's city dropdown.
export const getHomeStats = unstable_cache(
  async (): Promise<HomeStats> => {
    const [approvedBusinesses, cities] = await Promise.all([
      prisma.business.count({ where: { status: "APPROVED" } }),
      getSearchCities(),
    ]);
    return { approvedBusinesses, citiesCovered: cities.length };
  },
  ["home-stats"],
  { tags: [HOME_CACHE_TAGS.listings], revalidate: 60 * 60 }
);
