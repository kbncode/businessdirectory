"use client";

import { useMemo, useState } from "react";
import { Ban } from "lucide-react";
import { cn } from "@/lib/utils";
import { CATEGORY_ICONS, type CategoryIconKey } from "@/lib/category-style";

const ICON_KEYS = (Object.keys(CATEGORY_ICONS) as CategoryIconKey[]).sort();

function labelFor(key: string) {
  return key.replace(/-/g, " ");
}

interface IconPickerProps {
  id: string;
  value: string | null;
  onChange: (value: string | null) => void;
  // What an empty value means, e.g. "Automatic (sprout)" or "None (map pin)".
  emptyLabel: string;
  // Colour classes for the preview tiles (a category's colour), optional.
  tileClass?: string;
}

// Icon picker for Master Data: a searchable grid of the Lucide icons in
// CATEGORY_ICONS (lib/category-style.tsx). Limited to that set so stored
// values always render and public pages only bundle these icons; add an
// icon there to offer it here.
export function IconPicker({ id, value, onChange, emptyLabel, tileClass = "bg-sand/60 text-ink" }: IconPickerProps) {
  const [query, setQuery] = useState("");
  const keys = useMemo(() => {
    const q = query.trim().toLowerCase();
    return q ? ICON_KEYS.filter((k) => labelFor(k).includes(q)) : ICON_KEYS;
  }, [query]);

  return (
    <div>
      <input
        id={id}
        type="search"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder={`Search ${ICON_KEYS.length} icons`}
        className="w-full rounded-sm border border-ink bg-paper px-3 py-2 text-sm text-ink placeholder:text-stone focus:outline-none focus:ring-1 focus:ring-signalOrange"
      />
      <div
        role="radiogroup"
        aria-label="Icon"
        className="mt-2 grid max-h-52 grid-cols-6 gap-1.5 overflow-y-auto rounded-sm border border-sand p-2 sm:grid-cols-8"
      >
        <button
          type="button"
          role="radio"
          aria-checked={value === null}
          title={emptyLabel}
          aria-label={emptyLabel}
          onClick={() => onChange(null)}
          className={cn(
            "flex h-11 items-center justify-center rounded-sm border text-stone transition-colors",
            value === null ? "border-ink ring-2 ring-signalOrange" : "border-sand hover:border-ink"
          )}
        >
          <Ban className="h-5 w-5" strokeWidth={1.75} />
        </button>
        {keys.map((key) => {
          const Icon = CATEGORY_ICONS[key];
          const selected = value === key;
          return (
            <button
              key={key}
              type="button"
              role="radio"
              aria-checked={selected}
              title={labelFor(key)}
              aria-label={labelFor(key)}
              onClick={() => onChange(key)}
              className={cn(
                "flex h-11 items-center justify-center rounded-sm border transition-colors",
                tileClass,
                selected ? "border-ink ring-2 ring-signalOrange" : "border-transparent hover:border-ink"
              )}
            >
              <Icon className="h-5 w-5" strokeWidth={1.75} />
            </button>
          );
        })}
        {keys.length === 0 && <p className="col-span-full py-2 text-sm text-stone">No icon matches “{query}”.</p>}
      </div>
      <p className="mt-1 text-xs text-stone">
        Selected: {value ? labelFor(value) : emptyLabel}
      </p>
    </div>
  );
}
