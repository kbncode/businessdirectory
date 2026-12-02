import type { Metadata } from "next";
import {
  readableQuery,
  selectedCategoryIds,
  type BrowseCategoryOption,
  type BrowseParams,
} from "@/lib/browse-params";

const SITE = "KBN";

function joinTwo(items: string[], word: string, plural: string): string {
  if (items.length === 1) return items[0];
  if (items.length === 2) return `${items[0]} ${word} ${items[1]}`;
  return `${items.length} ${plural}`;
}

// Canonical /browse URL for a filter combination: only category + city,
// sorted so the same selection always maps to one URL. Sort order,
// keyword, offer/photo toggles and legacy params all canonicalise to it.
export function canonicalBrowsePath(params: BrowseParams, categories: BrowseCategoryOption[]): string {
  const slugById = new Map(categories.map((c) => [c.id, c.slug]));
  const slugs = selectedCategoryIds(params, categories)
    .map((id) => slugById.get(id))
    .filter((s): s is string => Boolean(s))
    .sort();
  const cities = [...params.cities].sort((a, b) => a.localeCompare(b));
  const qs = new URLSearchParams();
  if (slugs.length) qs.set("category", slugs.join(","));
  if (cities.length) qs.set("city", cities.join(","));
  const s = readableQuery(qs);
  return s ? `/browse?${s}` : "/browse";
}

// Unique title + description per filter combination, e.g.
// "Financial Services in Surat | KBN". Keyword-search pages are noindex.
export function buildBrowseMetadata(
  params: BrowseParams,
  categories: BrowseCategoryOption[],
  total: number
): Metadata {
  const nameById = new Map(categories.map((c) => [c.id, c.name]));
  const categoryNames = selectedCategoryIds(params, categories)
    .map((id) => nameById.get(id))
    .filter((n): n is string => Boolean(n));
  const cat = categoryNames.length ? joinTwo(categoryNames, "&", "categories") : "";
  const city = params.cities.length ? joinTwo(params.cities, "and", "cities") : "";

  let heading: string;
  if (params.q) heading = `Search results for “${params.q}”`;
  else if (cat && city) heading = `${cat} in ${city}`;
  else if (cat) heading = `${cat} businesses`;
  else if (city) heading = `Businesses in ${city}`;
  else heading = "Browse businesses";

  const what = cat ? `${cat} businesses` : "businesses";
  const where = city ? ` in ${city}` : "";
  const extras = [params.offer && "with active offers", params.photos && "with photos"].filter(Boolean).join(" and ");
  const directory = "on the KBN Business Directory, the business network of the Gurjar Kshatriya Kadiya community.";
  const description = params.q
    ? `Businesses matching “${params.q}”${where} ${directory}`
    : total > 0
      ? `Find ${total.toLocaleString("en-IN")} verified ${what}${where}${extras ? ` ${extras}` : ""} ${directory}`
      : `Browse verified ${what}${where} ${directory}`;

  const appUrl = process.env.NEXT_PUBLIC_APP_URL;
  return {
    title: { absolute: `${heading} | ${SITE}` },
    description,
    ...(appUrl ? { metadataBase: new URL(appUrl) } : {}),
    alternates: { canonical: canonicalBrowsePath(params, categories) },
    // Keyword results are endless, thin variations: keep them out of the
    // index but let crawlers follow the business links.
    // Empty result pages are thin content too.
    robots: params.q || total === 0 ? { index: false, follow: true } : undefined,
  };
}
