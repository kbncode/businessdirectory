import { Prisma } from "@prisma/client";
import { unstable_cache } from "next/cache";
import { prisma } from "@/lib/prisma";
import { encodeSortCursor, decodeSortCursor } from "@/lib/cursor";
import { DEFAULT_SORT, type BrowseSort } from "@/lib/browse-params";
import { HOME_CACHE_TAGS } from "@/lib/home-cache";

export interface BusinessFilters {
  country?: string;
  state?: string;
  // Legacy single city (?city=X). New code passes `cities`.
  city?: string;
  // Any of these cities (case-insensitive, whole name).
  cities?: string[];
  area?: string;
  // Legacy single category id. New code passes `mainCategories`.
  mainCategory?: string;
  // Any of these main category ids.
  mainCategories?: string[];
  subCategories?: string[];
  q?: string;
  // Only businesses with an approved, not-yet-ended promotion.
  hasOffer?: boolean;
  // Only businesses with a photo/logo uploaded.
  hasPhotos?: boolean;
}

// /browse page size (first server-rendered page and each "Load more").
// Also a hard cap: a caller (or a crafted request to the
// /api/businesses/search route) can ask for fewer, never more.
export const BROWSE_PAGE_SIZE = 12;
const MAX_PAGE_SIZE = BROWSE_PAGE_SIZE;

export interface BrowseListItem {
  id: string;
  slug: string;
  businessName: string;
  about: string | null;
  productsServices: string | null;
  city: string;
  area: string | null;
  photoUrl: string | null;
  imageType: string | null;
  mainCategoryName: string;
  mainCategoryIcon: string | null;
  mainCategoryColor: string | null;
  countryName: string;
  stateName: string | null;
}

export interface CursorPage<T> {
  items: T[];
  nextCursor: string | null;
}

// ORDER BY + keyset comparison per sort. Fixed SQL fragments chosen from
// this whitelist only, never built from user input.
const SORT_SQL: Record<BrowseSort, { orderBy: string; keyExpr: string; op: "<" | ">"; cast: string }> = {
  newest: { orderBy: `b."createdAt" DESC, b.id DESC`, keyExpr: `b."createdAt"`, op: "<", cast: "::timestamp" },
  updated: { orderBy: `b."updatedAt" DESC, b.id DESC`, keyExpr: `b."updatedAt"`, op: "<", cast: "::timestamp" },
  name: { orderBy: `lower(b."businessName") ASC, b.id ASC`, keyExpr: `lower(b."businessName")`, op: ">", cast: "" },
};

// Builds the WHERE clause shared by the count query and the keyset page
// query below. Every value is bound as a query parameter via Prisma.sql
// tagged-template interpolation — never string-concatenated — so this stays
// immune to SQL injection despite being raw SQL.
function buildSearchWhere(
  filters: BusinessFilters,
  cursor?: { sort: BrowseSort; value: string; id: string }
) {
  const conditions: Prisma.Sql[] = [Prisma.sql`b.status = 'APPROVED'::"BusinessStatus"`];

  if (filters.country) conditions.push(Prisma.sql`b."countryId" = ${filters.country}`);
  if (filters.state) conditions.push(Prisma.sql`b."stateId" = ${filters.state}`);

  const cities = [...(filters.cities ?? []), ...(filters.city ? [filters.city] : [])]
    .map((c) => c.trim().toLowerCase())
    .filter(Boolean);
  if (cities.length > 0) conditions.push(Prisma.sql`lower(trim(b.city)) IN (${Prisma.join(cities)})`);

  if (filters.area) conditions.push(Prisma.sql`b.area ILIKE ${filters.area}`);

  const categories = [...(filters.mainCategories ?? []), ...(filters.mainCategory ? [filters.mainCategory] : [])];
  if (categories.length > 0) conditions.push(Prisma.sql`b."mainCategoryId" IN (${Prisma.join(categories)})`);

  if (filters.subCategories && filters.subCategories.length > 0) {
    conditions.push(
      Prisma.sql`EXISTS (
        SELECT 1 FROM "business_sub_category_map" map
        WHERE map."businessId" = b.id AND map."subCategoryId" IN (${Prisma.join(filters.subCategories)})
      )`
    );
  }

  // Same rule as the public offer pages (getPublishedPromotionWhere):
  // approved and not past its end date.
  if (filters.hasOffer) {
    conditions.push(
      Prisma.sql`EXISTS (
        SELECT 1 FROM "promotions" p
        WHERE p."businessId" = b.id AND p.status = 'APPROVED'::"PromotionStatus" AND p."endDate" >= now()
      )`
    );
  }

  if (filters.hasPhotos) conditions.push(Prisma.sql`coalesce(b."photoUrl", '') <> ''`);

  // Full-text search against the generated tsvector column instead of an
  // unindexed `contains` scan — see the add_search_and_indexes migration
  // for the column/GIN index definition. websearch_to_tsquery tolerates
  // free-typed user input (quotes, "-word" exclusions) without erroring.
  if (filters.q) {
    conditions.push(Prisma.sql`b."searchVector" @@ websearch_to_tsquery('english', ${filters.q})`);
  }

  if (cursor) {
    // Timestamps are `timestamp without time zone`: the ISO string is cast
    // in SQL rather than binding a JS Date, which node-postgres would shift
    // by the server's local timezone offset.
    const s = SORT_SQL[cursor.sort];
    conditions.push(
      Prisma.sql`(${Prisma.raw(s.keyExpr)}, b.id) ${Prisma.raw(s.op)} (${cursor.value}${Prisma.raw(s.cast)}, ${cursor.id})`
    );
  }

  return Prisma.join(conditions, " AND ");
}

interface RawBrowseRow {
  id: string;
  slug: string;
  businessName: string;
  about: string | null;
  productsServices: string | null;
  city: string;
  area: string | null;
  photoUrl: string | null;
  imageType: string | null;
  createdAt: Date;
  updatedAt: Date;
  mainCategoryName: string;
  mainCategoryIcon: string | null;
  mainCategoryColor: string | null;
  countryName: string;
  stateName: string | null;
}

function cursorValue(row: RawBrowseRow, sort: BrowseSort): string {
  if (sort === "name") return row.businessName.toLowerCase();
  // toISOString() without the trailing "Z", so the ::timestamp cast reads
  // the stored wall-clock value back unchanged.
  const date = sort === "updated" ? row.updatedAt : row.createdAt;
  return date.toISOString().replace("Z", "");
}

export async function searchApprovedBusinessesCursor(
  filters: BusinessFilters,
  cursorToken?: string,
  sort: BrowseSort = DEFAULT_SORT,
  limit = MAX_PAGE_SIZE
): Promise<CursorPage<BrowseListItem>> {
  const take = Math.min(Math.max(1, limit), MAX_PAGE_SIZE);
  const decoded = cursorToken ? decodeSortCursor(cursorToken, sort) : null;
  const where = buildSearchWhere(filters, decoded ? { sort, value: decoded.value, id: decoded.id } : undefined);

  // Only the fields the card grid actually renders — no brochureUrl or
  // contact fields. The full record is reserved for the detail page.
  const rows = await prisma.$queryRaw<RawBrowseRow[]>`
    SELECT b.id, b.slug, b."businessName", b.about, b."productsServices", b.city, b.area, b."photoUrl", b."imageType",
           b."createdAt", b."updatedAt",
           mc.name AS "mainCategoryName", mc.icon AS "mainCategoryIcon", mc.color AS "mainCategoryColor",
           c.name AS "countryName", s.name AS "stateName"
    FROM "businesses" b
    JOIN "business_main_categories" mc ON mc.id = b."mainCategoryId"
    JOIN "countries" c ON c.id = b."countryId"
    LEFT JOIN "states" s ON s.id = b."stateId"
    WHERE ${where}
    ORDER BY ${Prisma.raw(SORT_SQL[sort].orderBy)}
    LIMIT ${take + 1}
  `;

  const hasMore = rows.length > take;
  const page = hasMore ? rows.slice(0, take) : rows;
  const last = page[page.length - 1];

  return {
    items: page.map((row) => ({
      id: row.id,
      slug: row.slug,
      businessName: row.businessName,
      about: row.about,
      productsServices: row.productsServices,
      city: row.city,
      area: row.area,
      photoUrl: row.photoUrl,
      imageType: row.imageType,
      mainCategoryName: row.mainCategoryName,
      mainCategoryIcon: row.mainCategoryIcon,
      mainCategoryColor: row.mainCategoryColor,
      countryName: row.countryName,
      stateName: row.stateName,
    })),
    nextCursor: hasMore && last ? encodeSortCursor({ sort, value: cursorValue(last, sort), id: last.id }) : null,
  };
}

export async function countApprovedBusinesses(filters: BusinessFilters): Promise<number> {
  const where = buildSearchWhere(filters);
  const rows = await prisma.$queryRaw<{ count: bigint }[]>`
    SELECT COUNT(*)::bigint AS count FROM "businesses" b WHERE ${where}
  `;
  return Number(rows[0]?.count ?? 0);
}

const BUSINESS_CARD_SELECT = {
  id: true,
  slug: true,
  businessName: true,
  about: true,
  productsServices: true,
  city: true,
  area: true,
  photoUrl: true,
  imageType: true,
  status: true,
  mainCategory: { select: { name: true, icon: true, color: true } },
  country: { select: { name: true } },
  state: { select: { name: true } },
} satisfies Prisma.BusinessSelect;

// Home page "Featured listings" cap — 8 slots (2 rows of 4 on desktop).
export const MAX_FEATURED_LISTINGS = 8;

// A featured row only counts once it's actually APPROVED, isFeatured, and
// the current time falls inside [featuredStartDate, featuredEndDate]
// (either bound may be open-ended). Reused by both the public query below
// and the admin feature-toggle route's slot-limit check, so an expired
// listing frees up its slot automatically without any cron job.
export function activeFeaturedWhere(now: Date, excludeId?: string): Prisma.BusinessWhereInput {
  return {
    status: "APPROVED",
    isFeatured: true,
    id: excludeId ? { not: excludeId } : undefined,
    AND: [
      { OR: [{ featuredStartDate: null }, { featuredStartDate: { lte: now } }] },
      { OR: [{ featuredEndDate: null }, { featuredEndDate: { gte: now } }] },
    ],
  };
}

// Cached for the home page: cleared on any listing change (revalidateHome
// "listings"), and refreshed every 15 minutes so feature start/end dates
// take effect without an admin action.
export const getFeaturedBusinesses = unstable_cache(
  async (limit: number = MAX_FEATURED_LISTINGS) =>
    prisma.business.findMany({
      where: activeFeaturedWhere(new Date()),
      orderBy: [{ featuredStartDate: "desc" }, { createdAt: "desc" }],
      take: Math.min(limit, MAX_FEATURED_LISTINGS),
      select: BUSINESS_CARD_SELECT,
    }),
  ["home-featured-businesses"],
  { tags: [HOME_CACHE_TAGS.listings], revalidate: 15 * 60 }
);

export async function countActiveFeaturedBusinesses(excludeId?: string) {
  return prisma.business.count({ where: activeFeaturedWhere(new Date(), excludeId) });
}

// Full record — only ever used on the single business detail page. Keyed by
// slug since that's what the public URL uses; the slug is stable once
// generated at creation, so this never needs to handle a "moved" listing.
export async function getApprovedBusinessBySlug(slug: string) {
  return prisma.business.findFirst({
    where: { slug, status: "APPROVED" },
    include: {
      mainCategory: true,
      entity: true,
      type: true,
      country: true,
      state: true,
      subCategories: { include: { subCategory: true } },
    },
  });
}

const MASTER_DATA_CACHE_TAGS = [
  "master-data-countries",
  "master-data-states",
  "master-data-cities",
  "master-data-business-main-categories",
  "master-data-business-sub-categories",
];

// Master data (countries/states/cities/categories) barely ever changes —
// cached across requests and revalidated by tag from the admin master-data
// mutation routes instead of re-querying on every registration/browse hit.
// All main categories (active and inactive; callers decide), in admin
// display order, then name. Rows carry slug/icon/color/isActive.
export const getMainCategories = unstable_cache(
  async () => prisma.businessMainCategory.findMany({ orderBy: [{ displayOrder: "asc" }, { name: "asc" }] }),
  ["master-data-main-categories-v2"],
  { tags: ["master-data-business-main-categories"] }
);

export const getFilterMasterData = unstable_cache(
  async () => {
    const [countries, states, cities, mainCategories, subCategories] = await Promise.all([
      prisma.country.findMany({ orderBy: { name: "asc" } }),
      prisma.state.findMany({ orderBy: { name: "asc" } }),
      prisma.city.findMany({ orderBy: { name: "asc" } }),
      prisma.businessMainCategory.findMany({ orderBy: { name: "asc" } }),
      prisma.businessSubCategory.findMany({ orderBy: { name: "asc" } }),
    ]);
    return { countries, states, cities, mainCategories, subCategories };
  },
  ["master-data-filter-set"],
  { tags: MASTER_DATA_CACHE_TAGS }
);

export const getBusinessEntities = unstable_cache(
  async () => prisma.businessEntity.findMany({ orderBy: { name: "asc" } }),
  ["master-data-business-entities"],
  { tags: ["master-data-business-entities"] }
);

export const getBusinessTypes = unstable_cache(
  async () => prisma.businessType.findMany({ orderBy: { name: "asc" } }),
  // "-v2": type names were corrected directly in the database (typo fix,
  // 2026-12-01); a new key makes deployments fetch the corrected names.
  ["master-data-business-types-v2"],
  { tags: ["master-data-business-types"] }
);

export async function getApprovedBusinessesForSitemap() {
  return prisma.business.findMany({
    where: { status: "APPROVED" },
    select: { slug: true, updatedAt: true },
    orderBy: { updatedAt: "desc" },
  });
}

export async function getAreaSuggestions(city?: string) {
  if (!city) return [];

  const rows = await prisma.business.findMany({
    where: { status: "APPROVED", city: { equals: city, mode: "insensitive" }, area: { not: null } },
    select: { area: true },
    distinct: ["area"],
    take: 25,
  });

  return rows.map((row) => row.area).filter((area): area is string => Boolean(area));
}
