"use client";

import { useBrowseState } from "@/components/browse/BrowseState";
import { BrowseFilterOptions, type BrowseFilterOptionsProps } from "@/components/browse/BrowseFilterOptions";
import { clearedBrowseParams, hasActiveFilters } from "@/lib/browse-params";

export const FILTERS_NOTE = "Results update as you choose — no need to apply.";

// Desktop filter card (≥900px): white, 16px radius, 272px wide.
export function BrowseFilterSidebar(props: BrowseFilterOptionsProps) {
  const { params, update } = useBrowseState();

  return (
    <div className="w-[272px] rounded-card border border-line bg-surface p-4">
      <div className="mb-4 flex items-center justify-between gap-2 px-2">
        <h2 className="font-heading text-lg font-semibold text-fg">Filters</h2>
        {hasActiveFilters(params) && (
          <button
            type="button"
            onClick={() => update(clearedBrowseParams)}
            className="focus-ring inline-flex min-h-tap items-center rounded-btn px-1 text-sm font-semibold text-primary transition-colors duration-base hover:text-primary-hover"
          >
            Clear all
          </button>
        )}
      </div>

      <BrowseFilterOptions {...props} />

      <p className="mt-6 border-t border-line px-2 pt-4 text-sm text-muted">{FILTERS_NOTE}</p>
    </div>
  );
}
