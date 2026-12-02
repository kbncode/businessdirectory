"use client";

import { useState } from "react";
import { Loader2 } from "lucide-react";
import { BusinessCard, type BusinessCardData } from "@/components/business/BusinessCard";
import { useBrowseState } from "@/components/browse/BrowseState";
import type { BrowseResultItem } from "@/lib/queries/browse";

function toCard(item: BrowseResultItem): BusinessCardData {
  return {
    slug: item.slug,
    name: item.businessName,
    location: [item.city, item.stateName ?? item.countryName].filter(Boolean).join(", "),
    category: { name: item.mainCategoryName, icon: item.mainCategoryIcon, color: item.mainCategoryColor },
    imageUrl: item.photoUrl,
    imageFit: item.imageFit,
    // /browse only ever lists APPROVED businesses.
    verified: true,
  };
}

interface BrowseResultsProps {
  initialItems: BrowseResultItem[];
  initialCursor: string | null;
  // Current filter + sort query string, reused for "Load more" requests.
  query: string;
  // Total matches for the current filters (for "Showing X of N").
  total: number;
}

// Results grid/list with "Load more". Re-mounted (via key) whenever the
// filters change, so it always starts from the server's first page.
export function BrowseResults({ initialItems, initialCursor, query, total }: BrowseResultsProps) {
  const { view, isPending } = useBrowseState();
  const [items, setItems] = useState(initialItems);
  const [cursor, setCursor] = useState(initialCursor);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);

  async function loadMore() {
    if (!cursor || loading) return;
    setLoading(true);
    setError(false);
    try {
      const params = new URLSearchParams(query);
      params.set("cursor", cursor);
      const res = await fetch(`/api/businesses/search?${params.toString()}`);
      if (!res.ok) throw new Error(String(res.status));
      const data: { items: BrowseResultItem[]; nextCursor: string | null } = await res.json();
      setItems((prev) => [...prev, ...data.items]);
      setCursor(data.nextCursor);
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div aria-busy={isPending} className={`transition-opacity duration-base ${isPending ? "opacity-60" : ""}`}>
      <ul
        className={
          view === "list"
            ? "flex flex-col gap-4"
            : "grid grid-cols-[repeat(auto-fill,minmax(230px,1fr))] gap-5"
        }
      >
        {items.map((item, index) => (
          <li key={item.id}>
            <BusinessCard business={toCard(item)} layout={view} priority={index === 0} />
          </li>
        ))}
      </ul>

      <div className="mt-8 flex flex-col items-center gap-3">
        <p className="text-sm text-muted" aria-live="polite">
          Showing {items.length.toLocaleString("en-IN")} of {total.toLocaleString("en-IN")} businesses
        </p>
        <div
          className="h-1 w-48 overflow-hidden rounded-chip bg-line"
          role="progressbar"
          aria-label="Businesses shown"
          aria-valuemin={0}
          aria-valuemax={total}
          aria-valuenow={items.length}
        >
          <div className="h-full rounded-chip bg-primary" style={{ width: `${total ? Math.min(100, (items.length / total) * 100) : 100}%` }} />
        </div>
      </div>

      {cursor && (
        <div className="mt-4 flex flex-col items-center gap-2">
          <button
            type="button"
            onClick={loadMore}
            disabled={loading}
            className="focus-ring inline-flex min-h-tap items-center justify-center gap-2 rounded-btn border border-fg bg-surface px-8 text-sm font-semibold text-fg transition-colors duration-base hover:bg-fg hover:text-white disabled:opacity-60"
          >
            {loading && <Loader2 className="h-4 w-4 animate-spin motion-reduce:animate-none" strokeWidth={2} aria-hidden="true" />}
            {loading ? "Loading…" : "Load more businesses"}
          </button>
          {error && (
            <p role="alert" className="text-sm text-[#9F1239]">
              Couldn&apos;t load more businesses. Please try again.
            </p>
          )}
        </div>
      )}
    </div>
  );
}
