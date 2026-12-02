import { cache } from "react";
import {
  getMainCategories,
  searchApprovedBusinessesCursor,
  countApprovedBusinesses,
  type BusinessFilters,
  type BrowseListItem,
} from "@/lib/queries/business";
import { imageFitFor, type ImageFit } from "@/lib/image-fit";
import { getApprovedCityCounts } from "@/lib/queries/city-counts";
import { getApprovedCountsByCategory } from "@/lib/queries/home-categories";
import { getCityLookByKey } from "@/lib/business-form-options";
import {
  parseBrowseParams,
  selectedCategoryIds,
  type BrowseParams,
  type BrowseCategoryOption,
  type BrowseCityOption,
} from "@/lib/browse-params";
import { resolveCategoryStyle, CATEGORY_DOTS } from "@/lib/category-style";

// Filter panel options from the shared, cached approved-listing counts.
// Categories: admin display order, then most listings, then name. Cities:
// most listings first. Inactive Master Data records are left out, except a
// category that still has approved listings (so they stay findable and
// existing ?category= links keep working).
export async function getBrowseFilterOptions(): Promise<{
  cities: BrowseCityOption[];
  categories: BrowseCategoryOption[];
}> {
  const [cityCounts, categories, categoryCounts, cityLook] = await Promise.all([
    getApprovedCityCounts(),
    getMainCategories(),
    getApprovedCountsByCategory(),
    getCityLookByKey(),
  ]);

  const cities = Object.entries(cityCounts)
    .filter(([key]) => cityLook.get(key)?.isActive !== false)
    .map(([, c]) => c)
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));

  const categoryOptions = categories
    .filter((c) => c.isActive || (categoryCounts[c.id] ?? 0) > 0)
    .map((c) => {
      const style = resolveCategoryStyle(c);
      return {
        id: c.id,
        slug: c.slug,
        name: c.name,
        shortLabel: style.shortLabel,
        count: categoryCounts[c.id] ?? 0,
        dotClass: CATEGORY_DOTS[style.colorKey],
      };
    });
  // Display order comes from the category rows (already sorted that way).
  const orderById = new Map(categories.map((c) => [c.id, c.displayOrder]));
  categoryOptions.sort(
    (a, b) => (orderById.get(a.id) ?? 0) - (orderById.get(b.id) ?? 0) || b.count - a.count || a.name.localeCompare(b.name)
  );

  return { cities, categories: categoryOptions };
}

// URL params → query filters. An unknown category slug matches nothing
// (rather than silently showing every business).
export function toBusinessFilters(params: BrowseParams, categories: BrowseCategoryOption[]): BusinessFilters {
  const ids = selectedCategoryIds(params, categories);
  const hasUnknownSlug = params.categorySlugs.length > 0 && ids.length === 0 && params.mainCategoryIds.length === 0;
  return {
    q: params.q || undefined,
    cities: params.cities,
    mainCategories: hasUnknownSlug ? ["__no_match__"] : ids,
    subCategories: params.subCategories,
    country: params.country || undefined,
    state: params.state || undefined,
    area: params.area || undefined,
    hasOffer: params.offer,
    hasPhotos: params.photos,
  };
}

export type BrowseResultItem = BrowseListItem & { imageFit?: ImageFit };

// Adds the photo-vs-logo decision (lib/image-fit.ts, cached per image URL)
// so cards can show logos whole on white. Server-only.
export async function withImageFit(items: BrowseListItem[]): Promise<BrowseResultItem[]> {
  return Promise.all(
    items.map(async (item) => ({ ...item, imageFit: item.photoUrl ? await imageFitFor(item.photoUrl, item.imageType) : undefined }))
  );
}

// Everything the /browse page needs for one URL: filter options, the first
// page of results (one query) and the total (one count query). Wrapped in
// React cache() so generateMetadata and the page share a single set of
// queries per request. Keyed by the canonical query string.
export const getBrowsePageData = cache(async (query: string) => {
  const params = parseBrowseParams(new URLSearchParams(query));
  const options = await getBrowseFilterOptions();
  const filters = toBusinessFilters(params, options.categories);
  const [firstPage, total] = await Promise.all([
    searchApprovedBusinessesCursor(filters, undefined, params.sort),
    countApprovedBusinesses(filters),
  ]);
  return {
    params,
    options,
    total,
    items: await withImageFit(firstPage.items),
    nextCursor: firstPage.nextCursor,
  };
});
