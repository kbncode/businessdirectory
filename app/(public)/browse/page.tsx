import type { Metadata } from "next";
import { getFilterMasterData } from "@/lib/queries/business";
import { getBrowsePageData } from "@/lib/queries/browse";
import { parseBrowseParams, serializeBrowseParams } from "@/lib/browse-params";
import { buildBrowseMetadata } from "@/lib/browse-seo";
import { designFontVariables } from "@/lib/fonts";
import { BrowseStateProvider } from "@/components/browse/BrowseState";
import { BrowseHero } from "@/components/browse/BrowseHero";
import { BrowseFilterSidebar } from "@/components/browse/BrowseFilterSidebar";
import { BrowseToolbar, type LegacyFilterLabels } from "@/components/browse/BrowseToolbar";
import { BrowseResults } from "@/components/browse/BrowseResults";
import { BrowseEmptyState } from "@/components/browse/BrowseEmptyState";

type SearchParams = Record<string, string | string[] | undefined>;

// Category chips under the search bar: "All" + this many top categories.
const CHIP_CATEGORY_COUNT = 8;

// Names for legacy params that only arrive via old links (no UI for them
// any more). Only loads the master data when one of them is present.
async function getLegacyLabels(params: ReturnType<typeof parseBrowseParams>): Promise<LegacyFilterLabels> {
  if (!params.country && !params.state && params.subCategories.length === 0) return { subCategories: {} };
  const master = await getFilterMasterData();
  return {
    country: master.countries.find((c) => c.id === params.country)?.name,
    state: master.states.find((s) => s.id === params.state)?.name,
    subCategories: Object.fromEntries(
      master.subCategories.filter((s) => params.subCategories.includes(s.id)).map((s) => [s.id, s.name])
    ),
  };
}

// Same canonical query string for metadata and page, so the per-request
// cache in getBrowsePageData serves both from one set of queries.
function browseQuery(searchParams: SearchParams) {
  return serializeBrowseParams(parseBrowseParams(searchParams));
}

// Unique title/description/canonical per filter combination; keyword
// searches are noindex (lib/browse-seo.ts).
export async function generateMetadata({ searchParams }: { searchParams: SearchParams }): Promise<Metadata> {
  const { params, options, total } = await getBrowsePageData(browseQuery(searchParams));
  return buildBrowseMetadata(params, options.categories, total);
}

export default async function BrowsePage({ searchParams }: { searchParams: SearchParams }) {
  const query = browseQuery(searchParams);
  const [{ options, total, items, nextCursor }, legacyLabels] = await Promise.all([
    getBrowsePageData(query),
    getLegacyLabels(parseBrowseParams(searchParams)),
  ]);
  const cityNamesAZ = options.cities.map((c) => c.name).sort((a, b) => a.localeCompare(b));

  return (
    <BrowseStateProvider>
      <BrowseHero
        cities={cityNamesAZ}
        chipCategories={options.categories.slice(0, CHIP_CATEGORY_COUNT)}
        allCategories={options.categories}
      />

      <div data-ds className={`${designFontVariables} bg-canvas px-4 py-8 font-text text-fg md:py-10`}>
        <div className="mx-auto grid max-w-page grid-cols-1 gap-8 min-[900px]:grid-cols-[272px_1fr]">
          <aside aria-label="Filters" className="hidden min-[900px]:block">
            <BrowseFilterSidebar cities={options.cities} categories={options.categories} />
          </aside>

          <section aria-labelledby="browse-results-title" className="min-w-0">
            <h2 id="browse-results-title" className="sr-only">
              Results
            </h2>
            <BrowseToolbar
              total={total}
              cities={options.cities}
              categories={options.categories}
              legacyLabels={legacyLabels}
            />

            <div className="mt-6">
              {items.length === 0 ? (
                <BrowseEmptyState />
              ) : (
                <BrowseResults key={query} initialItems={items} initialCursor={nextCursor} query={query} total={total} />
              )}
            </div>
          </section>
        </div>
      </div>
    </BrowseStateProvider>
  );
}
