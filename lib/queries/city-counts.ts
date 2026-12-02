import { unstable_cache } from "next/cache";
import { prisma } from "@/lib/prisma";
import { HOME_CACHE_TAGS } from "@/lib/home-cache";

export interface CityCount {
  // Most common spelling among the listings ("Ahmedabad", not "ahmedabad").
  name: string;
  count: number;
}

// Approved listings per city, in ONE grouped query, cached for an hour
// together with the other home page counts. Business.city is free text, so
// spellings that differ only in case/spaces are merged. Keyed by the
// lower-cased name, which is also how /browse matches ?city= (ILIKE).
// Used by the home search dropdown, the stats strip and "Browse by city".
export const getApprovedCityCounts = unstable_cache(
  async (): Promise<Record<string, CityCount>> => {
    const rows = await prisma.business.groupBy({
      by: ["city"],
      where: { status: "APPROVED" },
      _count: { city: true },
    });

    const merged: Record<string, { name: string; count: number; best: number }> = {};
    for (const row of rows) {
      const name = row.city.trim();
      if (!name) continue;
      const key = name.toLowerCase();
      const n = row._count.city;
      const current = merged[key];
      if (!current) merged[key] = { name, count: n, best: n };
      else {
        current.count += n;
        if (n > current.best) {
          current.name = name;
          current.best = n;
        }
      }
    }

    return Object.fromEntries(Object.entries(merged).map(([k, v]) => [k, { name: v.name, count: v.count }]));
  },
  ["home-approved-city-counts"],
  { tags: [HOME_CACHE_TAGS.listings], revalidate: 60 * 60 }
);

export function cityKey(name: string): string {
  return name.trim().toLowerCase();
}
