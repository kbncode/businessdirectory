import { unstable_cache } from "next/cache";
import { prisma } from "@/lib/prisma";
import { getApprovedCityCounts, cityKey } from "@/lib/queries/city-counts";
import { getCityLookByKey } from "@/lib/business-form-options";

// Admin settings for home page cities (/admin/home-cities): icon, "featured"
// flag and optional pinned position. Tagged "home-cities" so every admin
// mutation in lib/queries/admin-home-cities.ts invalidates it.
export const getFeaturedHomeCities = unstable_cache(
  async () => {
    return prisma.homeCityFeature.findMany({
      orderBy: { sortOrder: "asc" },
      select: {
        iconUrl: true,
        isActive: true,
        sortOrder: true,
        displayOrder: true,
        city: { select: { id: true, name: true } },
      },
    });
  },
  ["home-cities-v2"],
  { tags: ["home-cities"] }
);

// How many city cards the home page shows.
export const HOME_CITY_LIMIT = 12;

export interface HomeCityCard {
  key: string;
  name: string;
  // Approved listings in this city (0 = "Coming soon").
  count: number;
  iconUrl: string | null;
  // Master Data icon key (CATEGORY_ICONS), used when there is no image.
  icon: string | null;
  // /browse reads ?city= and matches it case-insensitively.
  href: string;
}

export interface HomeCitiesData {
  cities: HomeCityCard[];
  // Size of the whole pool, so the page knows whether "View all cities" is needed.
  total: number;
}

// Cities for the home page "Browse by city" section.
//
// Pool: every city with at least one approved listing (from the shared
// grouped count, one query), plus admin-featured cities that have none yet
// (shown last as "Coming soon").
// Order: admin-pinned cities first (displayOrder 1, 2, …), then by number of
// approved listings (highest first), then name; "Coming soon" cities last in
// the admin's list order. Top HOME_CITY_LIMIT are shown. Cities that are
// inactive in Master Data are left out.
export async function getHomeCities(limit = HOME_CITY_LIMIT): Promise<HomeCitiesData> {
  const [counts, features, looks] = await Promise.all([getApprovedCityCounts(), getFeaturedHomeCities(), getCityLookByKey()]);

  const featureByKey = new Map(features.map((f) => [cityKey(f.city.name), f]));

  type Entry = HomeCityCard & { pin: number | null; adminOrder: number };
  const entries = new Map<string, Entry>();

  const add = (key: string, name: string, count: number) => {
    const look = looks.get(key);
    if (look && !look.isActive) return;
    const feature = featureByKey.get(key);
    entries.set(key, {
      key,
      name,
      count,
      iconUrl: feature?.iconUrl ?? null,
      icon: look?.icon ?? null,
      href: `/browse?city=${encodeURIComponent(name)}`,
      pin: feature?.isActive ? (feature.displayOrder ?? null) : null,
      adminOrder: feature?.sortOrder ?? Number.MAX_SAFE_INTEGER,
    });
  };

  for (const [key, c] of Object.entries(counts)) add(key, c.name, c.count);
  for (const f of features) {
    const key = cityKey(f.city.name);
    if (f.isActive && !entries.has(key)) add(key, f.city.name, 0);
  }

  const sorted = Array.from(entries.values()).sort((a, b) => {
    if (a.pin !== null || b.pin !== null) {
      if (a.pin === null) return 1;
      if (b.pin === null) return -1;
      if (a.pin !== b.pin) return a.pin - b.pin;
    }
    if ((a.count > 0) !== (b.count > 0)) return a.count > 0 ? -1 : 1;
    if (a.count === 0) return a.adminOrder - b.adminOrder || a.name.localeCompare(b.name);
    return b.count - a.count || a.name.localeCompare(b.name);
  });

  return {
    total: sorted.length,
    cities: sorted.slice(0, limit).map(({ key, name, count, iconUrl, icon, href }) => ({ key, name, count, iconUrl, icon, href })),
  };
}
