"use client";

import { useEffect, useRef } from "react";
import { X } from "lucide-react";
import { useBrowseState } from "@/components/browse/BrowseState";
import { BrowseFilterOptions, type BrowseFilterOptionsProps } from "@/components/browse/BrowseFilterOptions";
import { FILTERS_NOTE } from "@/components/browse/BrowseFilterSidebar";
import { clearedBrowseParams, hasActiveFilters } from "@/lib/browse-params";

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';

interface BrowseFilterSheetProps extends BrowseFilterOptionsProps {
  open: boolean;
  onClose: () => void;
  total: number;
  // Element to return focus to when the sheet closes (the Filters button).
  returnFocusTo: React.RefObject<HTMLElement>;
}

// Mobile filters (<900px): a bottom sheet with the same filter lists.
// Changes apply immediately (results update behind it); "Show N results"
// just closes it. Modal: focus is trapped inside, Esc closes, and focus
// returns to the Filters button.
export function BrowseFilterSheet({ open, onClose, total, returnFocusTo, ...options }: BrowseFilterSheetProps) {
  const { params, update, isPending } = useBrowseState();
  const panelRef = useRef<HTMLDivElement>(null);
  const titleId = "browse-filter-sheet-title";

  useEffect(() => {
    if (!open) return;
    const panel = panelRef.current;
    const returnTarget = returnFocusTo.current;
    panel?.querySelector<HTMLElement>(FOCUSABLE)?.focus();

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
        return;
      }
      if (event.key !== "Tab" || !panel) return;
      const items = Array.from(panel.querySelectorAll<HTMLElement>(FOCUSABLE)).filter((el) => el.offsetParent !== null);
      if (items.length === 0) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }

    document.addEventListener("keydown", onKeyDown);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = previousOverflow;
      returnTarget?.focus();
    };
  }, [open, onClose, returnFocusTo]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[60] min-[900px]:hidden">
      <div className="absolute inset-0 bg-fg/50" onClick={onClose} aria-hidden="true" />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="absolute inset-x-0 bottom-0 flex max-h-[85vh] flex-col rounded-t-panel bg-surface shadow-2xl"
      >
        <div className="flex items-center justify-between gap-2 border-b border-line px-4 py-2">
          <h2 id={titleId} className="font-heading text-lg font-semibold text-fg">
            Filters
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close filters"
            className="focus-ring inline-flex h-11 w-11 items-center justify-center rounded-btn text-fg transition-colors duration-base hover:bg-primary-soft"
          >
            <X className="h-5 w-5" strokeWidth={2} aria-hidden="true" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-2 py-4">
          <BrowseFilterOptions {...options} />
          <p className="mt-6 px-2 text-sm text-muted">{FILTERS_NOTE}</p>
        </div>

        <div className="flex gap-3 border-t border-line p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
          <button
            type="button"
            onClick={() => update(clearedBrowseParams)}
            disabled={!hasActiveFilters(params)}
            className="focus-ring inline-flex min-h-tap flex-1 items-center justify-center rounded-btn border border-line bg-surface px-4 text-sm font-semibold text-fg transition-colors duration-base hover:border-primary hover:text-primary disabled:cursor-not-allowed disabled:opacity-50"
          >
            Clear all
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-live="polite"
            className="focus-ring inline-flex min-h-tap flex-[2] items-center justify-center rounded-btn bg-primary px-4 text-sm font-semibold text-white transition-colors duration-base hover:bg-primary-hover"
          >
            {isPending ? "Updating…" : `Show ${total} ${total === 1 ? "result" : "results"}`}
          </button>
        </div>
      </div>
    </div>
  );
}
