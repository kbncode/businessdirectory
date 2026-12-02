import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { designFontVariables } from "@/lib/fonts";
import { BrowseSearchBar } from "@/components/browse/BrowseSearchBar";
import { BrowseCategoryChips } from "@/components/browse/BrowseCategoryChips";
import type { BrowseCategoryOption } from "@/lib/browse-params";

interface BrowseHeroProps {
  // City names for the search bar's menu (A–Z).
  cities: string[];
  // Top categories for the chip row, and the full list (for labels/slugs).
  chipCategories: BrowseCategoryOption[];
  allCategories: BrowseCategoryOption[];
}

// Top of /browse (docs/browse-v2.png): breadcrumb, title, search bar and the
// category chip row. Must be rendered inside <BrowseStateProvider>.
export function BrowseHero({ cities, chipCategories, allCategories }: BrowseHeroProps) {
  return (
    <section
      data-ds
      aria-labelledby="browse-title"
      className={`${designFontVariables} border-b border-line bg-surface px-4 pb-6 pt-8 font-text text-fg md:pt-10`}
    >
      <div className="mx-auto max-w-page">
        <nav aria-label="Breadcrumb">
          <ol className="flex flex-wrap items-center gap-1 text-sm text-muted">
            <li className="flex items-center gap-1">
              <Link
                href="/"
                className="focus-ring inline-flex min-h-tap items-center rounded-btn transition-colors duration-base hover:text-primary"
              >
                Home
              </Link>
              <ChevronRight className="h-4 w-4 shrink-0" strokeWidth={2} aria-hidden="true" />
            </li>
            <li aria-current="page" className="font-semibold text-fg">
              Browse businesses
            </li>
          </ol>
        </nav>

        <h1 id="browse-title" className="mt-2 font-heading text-[30px] font-bold leading-tight text-fg sm:text-[36px]">
          Browse businesses
        </h1>
        <p className="mt-2 max-w-xl text-base text-muted">
          Find products, services and professionals from the KBN community.
        </p>

        <BrowseSearchBar cities={cities} />
        <BrowseCategoryChips chips={chipCategories} allCategories={allCategories} />
      </div>
    </section>
  );
}
