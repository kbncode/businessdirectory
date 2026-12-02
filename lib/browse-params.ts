// /browse URL format, shared by the server page, the "Load more" API and the
// client components. Pure functions, no database access.
//
// Current params:
//   q         keyword
//   city      comma-separated city names        ?city=Surat,Ahmedabad
//   category  comma-separated category slugs    ?category=financial-services,manufacturing
//   offer=1   only businesses with an active offer
//   photos=1  only businesses with a photo
//   sort      newest (default) | name | updated
//
// Older params still work (no UI for them any more, but old links and
// bookmarks keep filtering):
//   mainCategory=<id>, subCategory=<id> (repeatable), country=<id>,
//   state=<id>, area=<text>

export const SORT_OPTIONS = [
  { value: "newest", label: "Newest first" },
  { value: "name", label: "Name A–Z" },
  { value: "updated", label: "Recently updated" },
] as const;

export type BrowseSort = (typeof SORT_OPTIONS)[number]["value"];

export const DEFAULT_SORT: BrowseSort = "newest";

// Params the filter UI manages. "Clear all" removes these (plus legacy ones).
export const FILTER_PARAM_KEYS = ["q", "city", "category", "offer", "photos"] as const;
export const LEGACY_PARAM_KEYS = ["mainCategory", "subCategory", "country", "state", "area"] as const;

type ParamSource = URLSearchParams | Record<string, string | string[] | undefined>;

function getAll(source: ParamSource, key: string): string[] {
  if (source instanceof URLSearchParams) return source.getAll(key);
  const value = source[key];
  if (value === undefined) return [];
  return Array.isArray(value) ? value : [value];
}

function getOne(source: ParamSource, key: string): string {
  return (getAll(source, key)[0] ?? "").trim();
}

// "a,b" (and repeated params) → ["a", "b"], trimmed, de-duplicated
// case-insensitively, empty entries dropped.
export function splitList(values: string[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const raw of values.flatMap((v) => v.split(","))) {
    const item = raw.trim();
    if (!item || seen.has(item.toLowerCase())) continue;
    seen.add(item.toLowerCase());
    out.push(item);
  }
  return out;
}

export interface BrowseParams {
  q: string;
  cities: string[];
  categorySlugs: string[];
  offer: boolean;
  photos: boolean;
  sort: BrowseSort;
  // legacy
  mainCategoryIds: string[];
  subCategories: string[];
  country: string;
  state: string;
  area: string;
}

export function parseBrowseParams(source: ParamSource): BrowseParams {
  const sortRaw = getOne(source, "sort");
  const sort = (SORT_OPTIONS.some((o) => o.value === sortRaw) ? sortRaw : DEFAULT_SORT) as BrowseSort;
  return {
    q: getOne(source, "q"),
    cities: splitList(getAll(source, "city")),
    categorySlugs: splitList(getAll(source, "category")).map((s) => s.toLowerCase()),
    offer: getOne(source, "offer") === "1",
    photos: getOne(source, "photos") === "1",
    sort,
    mainCategoryIds: splitList(getAll(source, "mainCategory")),
    subCategories: splitList(getAll(source, "subCategory")),
    country: getOne(source, "country"),
    state: getOne(source, "state"),
    area: getOne(source, "area"),
  };
}

// URL-safe slug for a category name: "IT & Software Services" → "it-software-services".
export function categorySlug(name: string): string {
  return name
    .toLowerCase()
    .replace(/&/g, " ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

// URLSearchParams encodes "," as %2C; commas are valid in a query string,
// so keep lists readable: ?city=Surat,Ahmedabad.
export function readableQuery(params: URLSearchParams): string {
  return params.toString().replace(/%2C/gi, ",");
}

// Builds the canonical query string (stable param order, defaults omitted).
export function serializeBrowseParams(p: BrowseParams): string {
  const params = new URLSearchParams();
  if (p.q) params.set("q", p.q);
  if (p.cities.length) params.set("city", p.cities.join(","));
  if (p.categorySlugs.length) params.set("category", p.categorySlugs.join(","));
  if (p.offer) params.set("offer", "1");
  if (p.photos) params.set("photos", "1");
  if (p.sort !== DEFAULT_SORT) params.set("sort", p.sort);
  for (const id of p.mainCategoryIds) params.append("mainCategory", id);
  for (const id of p.subCategories) params.append("subCategory", id);
  if (p.country) params.set("country", p.country);
  if (p.state) params.set("state", p.state);
  if (p.area) params.set("area", p.area);
  return readableQuery(params);
}

export function browseHref(p: BrowseParams): string {
  const qs = serializeBrowseParams(p);
  return qs ? `/browse?${qs}` : "/browse";
}

// Same params with every filter cleared (keeps the sort order).
export function clearedBrowseParams(p: BrowseParams): BrowseParams {
  return {
    ...p,
    q: "",
    cities: [],
    categorySlugs: [],
    offer: false,
    photos: false,
    mainCategoryIds: [],
    subCategories: [],
    country: "",
    state: "",
    area: "",
  };
}

export function hasActiveFilters(p: BrowseParams): boolean {
  return Boolean(
    p.q ||
      p.cities.length ||
      p.categorySlugs.length ||
      p.offer ||
      p.photos ||
      p.mainCategoryIds.length ||
      p.subCategories.length ||
      p.country ||
      p.state ||
      p.area
  );
}

// ---------- Filter options (built on the server, used by client components) ----------

export interface BrowseCityOption {
  name: string;
  count: number;
}

export interface BrowseCategoryOption {
  id: string;
  slug: string;
  name: string;
  shortLabel: string;
  count: number;
  dotClass: string;
}

// Category ids selected by the URL: new slugs plus legacy ?mainCategory=<id>.
export function selectedCategoryIds(params: BrowseParams, categories: BrowseCategoryOption[]): string[] {
  const bySlug = new Map(categories.map((c) => [c.slug, c.id]));
  const ids = new Set<string>(params.mainCategoryIds);
  for (const slug of params.categorySlugs) {
    const id = bySlug.get(slug);
    if (id) ids.add(id);
  }
  return Array.from(ids);
}

// New params with exactly these categories selected, written as slugs.
// Legacy mainCategory/subCategory params are dropped (sub-categories belong
// to a category, so they no longer apply once the selection changes).
export function withCategories(params: BrowseParams, ids: string[], categories: BrowseCategoryOption[]): BrowseParams {
  const slugById = new Map(categories.map((c) => [c.id, c.slug]));
  return {
    ...params,
    categorySlugs: ids.map((id) => slugById.get(id)).filter((s): s is string => Boolean(s)),
    mainCategoryIds: [],
    subCategories: [],
  };
}
