"use client";

import { useCallback, useRef, useState } from "react";
import { ChevronDown, LayoutGrid, List, SlidersHorizontal, X } from "lucide-react";
import { useBrowseState, type BrowseView } from "@/components/browse/BrowseState";
import { BrowseFilterSheet } from "@/components/browse/BrowseFilterSheet";
import {
  SORT_OPTIONS,
  clearedBrowseParams,
  selectedCategoryIds,
  withCategories,
  type BrowseCategoryOption,
  type BrowseCityOption,
  type BrowseParams,
  type BrowseSort,
} from "@/lib/browse-params";

// Labels for legacy params that have no control any more (old links).
export interface LegacyFilterLabels {
  country?: string;
  state?: string;
  subCategories: Record<string, string>;
}

interface BrowseToolbarProps {
  total: number;
  cities: BrowseCityOption[];
  categories: BrowseCategoryOption[];
  legacyLabels: LegacyFilterLabels;
}

interface ActiveChip {
  key: string;
  label: string;
  remove: (p: BrowseParams) => BrowseParams;
}

function activeChips(params: BrowseParams, categories: BrowseCategoryOption[], legacy: LegacyFilterLabels): ActiveChip[] {
  const chips: ActiveChip[] = [];
  if (params.q) chips.push({ key: "q", label: `“${params.q}”`, remove: (p) => ({ ...p, q: "" }) });
  for (const city of params.cities) {
    chips.push({
      key: `city:${city}`,
      label: city,
      remove: (p) => ({ ...p, cities: p.cities.filter((c) => c.toLowerCase() !== city.toLowerCase()) }),
    });
  }
  for (const id of selectedCategoryIds(params, categories)) {
    const name = categories.find((c) => c.id === id)?.name ?? id;
    chips.push({
      key: `cat:${id}`,
      label: name,
      remove: (p) =>
        withCategories(
          p,
          selectedCategoryIds(p, categories).filter((x) => x !== id),
          categories
        ),
    });
  }
  for (const id of params.subCategories) {
    chips.push({
      key: `sub:${id}`,
      label: legacy.subCategories[id] ?? id,
      remove: (p) => ({ ...p, subCategories: p.subCategories.filter((x) => x !== id) }),
    });
  }
  if (params.offer) chips.push({ key: "offer", label: "Has an active offer", remove: (p) => ({ ...p, offer: false }) });
  if (params.photos) chips.push({ key: "photos", label: "Has photos", remove: (p) => ({ ...p, photos: false }) });
  if (params.area) chips.push({ key: "area", label: `Area: ${params.area}`, remove: (p) => ({ ...p, area: "" }) });
  if (params.state)
    chips.push({ key: "state", label: legacy.state ?? params.state, remove: (p) => ({ ...p, state: "" }) });
  if (params.country)
    chips.push({ key: "country", label: legacy.country ?? params.country, remove: (p) => ({ ...p, country: "" }) });
  return chips;
}

const VIEW_BUTTONS: { view: BrowseView; label: string; icon: typeof LayoutGrid }[] = [
  { view: "grid", label: "Grid view", icon: LayoutGrid },
  { view: "list", label: "List view", icon: List },
];

// Results toolbar (docs/browse-v2.png): live count, mobile Filters button,
// sort menu, grid/list toggle, and removable chips for active filters.
export function BrowseToolbar({ total, cities, categories, legacyLabels }: BrowseToolbarProps) {
  const { params, update, view, setView, isPending } = useBrowseState();
  const [sheetOpen, setSheetOpen] = useState(false);
  const filtersButton = useRef<HTMLButtonElement>(null);
  const closeSheet = useCallback(() => setSheetOpen(false), []);

  const chips = activeChips(params, categories, legacyLabels);
  const filterCount = chips.filter((c) => c.key !== "q").length;

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <p className="text-base text-fg" aria-live="polite" aria-busy={isPending}>
            <span className="font-heading text-lg font-bold">{total.toLocaleString("en-IN")}</span>{" "}
            {total === 1 ? "business" : "businesses"} found
          </p>
          <button
            ref={filtersButton}
            type="button"
            onClick={() => setSheetOpen(true)}
            aria-haspopup="dialog"
            className="focus-ring inline-flex min-h-tap items-center gap-2 rounded-btn border border-line bg-surface px-4 text-sm font-semibold text-fg transition-colors duration-base hover:border-primary hover:text-primary min-[900px]:hidden"
          >
            <SlidersHorizontal className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
            Filters
            {filterCount > 0 && (
              <span className="rounded-chip bg-primary px-2 text-sm font-semibold text-white">{filterCount}</span>
            )}
          </button>
        </div>

        <div className="flex items-center gap-2">
          <label htmlFor="browse-sort" className="text-sm text-muted">
            Sort by
          </label>
          <div className="relative">
            <select
              id="browse-sort"
              value={params.sort}
              onChange={(e) => update((p) => ({ ...p, sort: e.target.value as BrowseSort }))}
              className="focus-ring min-h-tap cursor-pointer appearance-none rounded-btn border border-line bg-surface py-2 pl-3 pr-9 text-sm text-fg focus:border-primary"
            >
              {SORT_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
            <ChevronDown
              className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
              strokeWidth={2}
              aria-hidden="true"
            />
          </div>

          <div className="flex overflow-hidden rounded-btn border border-line" role="group" aria-label="Results layout">
            {VIEW_BUTTONS.map(({ view: v, label, icon: Icon }) => (
              <button
                key={v}
                type="button"
                onClick={() => setView(v)}
                aria-label={label}
                aria-pressed={view === v}
                className={`focus-ring inline-flex h-11 w-11 items-center justify-center transition-colors duration-base ${
                  view === v ? "bg-[#1C1917] text-white" : "bg-surface text-fg hover:bg-primary-soft"
                }`}
              >
                <Icon className="h-5 w-5" strokeWidth={2} aria-hidden="true" />
              </button>
            ))}
          </div>
        </div>
      </div>

      {chips.length > 0 && (
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <span className="sr-only">Active filters:</span>
          {chips.map((chip) => (
            <button
              key={chip.key}
              type="button"
              onClick={() => update(chip.remove)}
              aria-label={`Remove filter: ${chip.label}`}
              className="focus-ring inline-flex min-h-tap items-center gap-2 rounded-chip border border-line bg-surface pl-4 pr-3 text-sm text-fg transition-colors duration-base hover:border-primary hover:text-primary-hover"
            >
              {chip.label}
              <X className="h-4 w-4 shrink-0" strokeWidth={2.5} aria-hidden="true" />
            </button>
          ))}
          <button
            type="button"
            onClick={() => update(clearedBrowseParams)}
            className="focus-ring inline-flex min-h-tap items-center rounded-btn px-2 text-sm font-semibold text-primary transition-colors duration-base hover:text-primary-hover"
          >
            Clear all
          </button>
        </div>
      )}

      <BrowseFilterSheet
        open={sheetOpen}
        onClose={closeSheet}
        total={total}
        returnFocusTo={filtersButton}
        cities={cities}
        categories={categories}
      />
    </div>
  );
}
