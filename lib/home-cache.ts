import { revalidateTag } from "next/cache";

// Cache tags for the home page's data. Each cached home query is tagged, and
// every admin/owner mutation that changes that data calls revalidateHome()
// so the home page updates straight away instead of waiting for the
// time-based fallback.
export const HOME_CACHE_TAGS = {
  hero: "home-hero",
  // Featured listings + every approved-listing count (stats, categories, cities).
  listings: "home-listings",
  offers: "home-offers",
  events: "home-events",
} as const;

export type HomeCachePart = keyof typeof HOME_CACHE_TAGS;

export function revalidateHome(...parts: HomeCachePart[]) {
  for (const part of parts) revalidateTag(HOME_CACHE_TAGS[part]);
}
