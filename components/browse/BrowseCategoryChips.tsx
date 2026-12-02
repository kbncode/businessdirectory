"use client";

import { useBrowseState } from "@/components/browse/BrowseState";
import {
  browseHref,
  selectedCategoryIds,
  withCategories,
  type BrowseCategoryOption,
} from "@/lib/browse-params";

// "All" + top categories under the search bar. A chip selects just that one
// category (the filter panel allows several). Real links, so they work
// without JavaScript; with it, they update in place via the shared state.
export function BrowseCategoryChips({
  chips,
  allCategories,
}: {
  chips: BrowseCategoryOption[];
  allCategories: BrowseCategoryOption[];
}) {
  const { params, update } = useBrowseState();
  const selected = selectedCategoryIds(params, allCategories);

  // Keep a single selected category visible even when it isn't a top chip.
  const shown = [...chips];
  if (selected.length === 1 && !shown.some((c) => c.id === selected[0])) {
    const extra = allCategories.find((c) => c.id === selected[0]);
    if (extra) shown.unshift(extra);
  }

  const items = [
    { key: "all", label: "All", title: "All categories", ids: [] as string[] },
    ...shown.map((c) => ({ key: c.id, label: c.shortLabel, title: c.name, ids: [c.id] })),
  ];

  return (
    <nav aria-label="Categories" className="-mx-4 mt-6 md:mx-0">
      {/* Scrolls sideways (no visible scrollbar). The small vertical padding
          keeps focus rings from being clipped by the scroll container. */}
      <ul className="no-scrollbar flex gap-2 overflow-x-auto px-4 py-1 md:px-1">
        {items.map((item) => {
          const active =
            item.ids.length === 0 ? selected.length === 0 : selected.length === 1 && selected[0] === item.ids[0];
          const next = withCategories(params, item.ids, allCategories);
          return (
            <li key={item.key} className="shrink-0">
              <a
                href={browseHref(next)}
                onClick={(e) => {
                  if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
                  e.preventDefault();
                  update((p) => withCategories(p, item.ids, allCategories));
                }}
                title={item.title !== item.label ? item.title : undefined}
                aria-current={active ? "true" : undefined}
                className={
                  active
                    ? "focus-ring inline-flex min-h-tap items-center whitespace-nowrap rounded-chip border border-[#1C1917] bg-[#1C1917] px-4 text-sm font-semibold text-white"
                    : "focus-ring inline-flex min-h-tap items-center whitespace-nowrap rounded-chip border border-line bg-surface px-4 text-sm text-fg transition-colors duration-base hover:border-primary hover:text-primary-hover"
                }
              >
                {item.label}
              </a>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
