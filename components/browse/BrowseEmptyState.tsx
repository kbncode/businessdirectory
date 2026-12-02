"use client";

import { SearchX } from "lucide-react";
import { useBrowseState } from "@/components/browse/BrowseState";
import { clearedBrowseParams, hasActiveFilters } from "@/lib/browse-params";

// Shown when the current filters match nothing.
export function BrowseEmptyState() {
  const { params, update } = useBrowseState();

  return (
    <div className="rounded-card border border-line bg-surface px-6 py-12 text-center">
      <SearchX className="mx-auto h-10 w-10 text-muted" strokeWidth={1.75} aria-hidden="true" />
      <p className="mt-4 font-heading text-lg font-semibold text-fg">No businesses match these filters</p>
      <p className="mt-1 text-sm text-muted">Try removing a filter or searching for something else.</p>
      {hasActiveFilters(params) && (
        <button
          type="button"
          onClick={() => update(clearedBrowseParams)}
          className="focus-ring mt-6 inline-flex min-h-tap items-center justify-center rounded-btn bg-primary px-6 text-sm font-semibold text-white transition-colors duration-base hover:bg-primary-hover"
        >
          Clear all filters
        </button>
      )}
    </div>
  );
}
