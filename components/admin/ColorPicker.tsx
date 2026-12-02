"use client";

import { cn } from "@/lib/utils";
import { CATEGORY_COLORS, CATEGORY_DOTS, type CategoryColorKey } from "@/lib/category-style";

const COLOR_KEYS = Object.keys(CATEGORY_COLORS) as CategoryColorKey[];

interface ColorPickerProps {
  value: string | null;
  onChange: (value: string | null) => void;
  // What an empty value means, e.g. "Automatic (orange)".
  emptyLabel: string;
}

// Colour picker limited to the category palette (CATEGORY_COLORS in
// lib/category-style.tsx): every swatch is a tint/icon pair that passes the
// contrast rules on the home page cards and /browse.
export function ColorPicker({ value, onChange, emptyLabel }: ColorPickerProps) {
  return (
    <div role="radiogroup" aria-label="Colour" className="flex flex-wrap gap-1.5">
      <button
        type="button"
        role="radio"
        aria-checked={value === null}
        onClick={() => onChange(null)}
        className={cn(
          "inline-flex h-11 items-center rounded-sm border px-3 text-xs text-ink transition-colors",
          value === null ? "border-ink ring-2 ring-signalOrange" : "border-sand hover:border-ink"
        )}
      >
        {emptyLabel}
      </button>
      {COLOR_KEYS.map((key) => {
        const selected = value === key;
        return (
          <button
            key={key}
            type="button"
            role="radio"
            aria-checked={selected}
            title={key}
            onClick={() => onChange(key)}
            className={cn(
              "inline-flex h-11 items-center gap-1.5 rounded-sm border px-2 text-xs capitalize transition-colors",
              CATEGORY_COLORS[key],
              selected ? "border-ink ring-2 ring-signalOrange" : "border-transparent hover:border-ink"
            )}
          >
            <span className={cn("h-3 w-3 rounded-full", CATEGORY_DOTS[key])} aria-hidden="true" />
            {key}
          </button>
        );
      })}
    </div>
  );
}
