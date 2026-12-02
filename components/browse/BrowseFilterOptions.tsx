"use client";

import { useId, useState } from "react";
import { Minus, Plus } from "lucide-react";
import { useBrowseState } from "@/components/browse/BrowseState";
import {
  selectedCategoryIds,
  withCategories,
  type BrowseCategoryOption,
  type BrowseCityOption,
} from "@/lib/browse-params";

const TOP_CITIES = 6;
const TOP_CATEGORIES = 7;

export interface BrowseFilterOptionsProps {
  cities: BrowseCityOption[];
  categories: BrowseCategoryOption[];
}

function Checkbox({
  id,
  checked,
  onChange,
  children,
}: {
  id: string;
  checked: boolean;
  onChange: () => void;
  children: React.ReactNode;
}) {
  return (
    <label
      htmlFor={id}
      className="flex min-h-tap cursor-pointer items-center gap-3 rounded-btn px-2 text-sm text-fg transition-colors duration-fast hover:bg-primary-soft"
    >
      <input
        id={id}
        type="checkbox"
        checked={checked}
        onChange={onChange}
        className="focus-ring h-4 w-4 shrink-0 cursor-pointer rounded accent-primary"
      />
      <span className="flex min-w-0 items-center gap-2">{children}</span>
    </label>
  );
}

function ShowAllToggle({
  expanded,
  onToggle,
  controls,
  label,
}: {
  expanded: boolean;
  onToggle: () => void;
  controls: string;
  label: string;
}) {
  const Icon = expanded ? Minus : Plus;
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-expanded={expanded}
      aria-controls={controls}
      className="focus-ring mt-1 inline-flex min-h-tap items-center gap-1 rounded-btn px-2 text-sm font-semibold text-primary transition-colors duration-base hover:text-primary-hover"
    >
      <Icon className="h-4 w-4" strokeWidth={2.5} aria-hidden="true" />
      {expanded ? `Show fewer ${label}` : `Show all ${label}`}
    </button>
  );
}

const legendClass = "mb-2 px-2 text-sm font-bold uppercase tracking-[0.08em] text-muted";

// The filter lists (City, Category, More). Shared by the desktop sidebar
// and the mobile sheet; every change applies immediately.
export function BrowseFilterOptions({ cities, categories }: BrowseFilterOptionsProps) {
  const { params, update } = useBrowseState();
  const uid = useId();
  const [allCities, setAllCities] = useState(false);
  const [allCategories, setAllCategories] = useState(false);

  // ---- City ----
  const selectedCityKeys = new Set(params.cities.map((c) => c.toLowerCase()));
  const visibleCities = allCities
    ? cities
    : cities.filter((c, i) => i < TOP_CITIES || selectedCityKeys.has(c.name.toLowerCase()));

  function toggleCity(name: string) {
    update((p) => {
      const has = p.cities.some((c) => c.toLowerCase() === name.toLowerCase());
      return { ...p, cities: has ? p.cities.filter((c) => c.toLowerCase() !== name.toLowerCase()) : [...p.cities, name] };
    });
  }

  // ---- Category ----
  const selectedIds = new Set(selectedCategoryIds(params, categories));
  const visibleCategories = allCategories
    ? categories
    : categories.filter((c, i) => i < TOP_CATEGORIES || selectedIds.has(c.id));

  function toggleCategory(id: string) {
    update((p) => {
      const current = selectedCategoryIds(p, categories);
      const next = current.includes(id) ? current.filter((x) => x !== id) : [...current, id];
      return withCategories(p, next, categories);
    });
  }

  return (
    <div className="flex flex-col gap-6">
      {cities.length > 0 && (
        <fieldset>
          <legend className={legendClass}>City</legend>
          <div id={`${uid}-cities`} className="flex flex-col">
            {visibleCities.map((city) => (
              <Checkbox
                key={city.name}
                id={`${uid}-city-${city.name}`}
                checked={selectedCityKeys.has(city.name.toLowerCase())}
                onChange={() => toggleCity(city.name)}
              >
                {city.name}
              </Checkbox>
            ))}
          </div>
          {cities.length > TOP_CITIES && (
            <ShowAllToggle
              expanded={allCities}
              onToggle={() => setAllCities((v) => !v)}
              controls={`${uid}-cities`}
              label="cities"
            />
          )}
        </fieldset>
      )}

      <fieldset className="border-t border-line pt-6">
        <legend className={`${legendClass} float-left w-full`}>Category</legend>
        <div id={`${uid}-categories`} className="clear-both flex flex-col">
          {visibleCategories.map((category) => (
            <Checkbox
              key={category.id}
              id={`${uid}-cat-${category.id}`}
              checked={selectedIds.has(category.id)}
              onChange={() => toggleCategory(category.id)}
            >
              <span className={`h-2.5 w-2.5 shrink-0 rounded-chip ${category.dotClass}`} aria-hidden="true" />
              <span>{category.name}</span>
            </Checkbox>
          ))}
        </div>
        {categories.length > TOP_CATEGORIES && (
          <ShowAllToggle
            expanded={allCategories}
            onToggle={() => setAllCategories((v) => !v)}
            controls={`${uid}-categories`}
            label="categories"
          />
        )}
      </fieldset>

      <fieldset className="border-t border-line pt-6">
        <legend className={`${legendClass} float-left w-full`}>More</legend>
        <div className="clear-both flex flex-col">
          <Checkbox id={`${uid}-offer`} checked={params.offer} onChange={() => update((p) => ({ ...p, offer: !p.offer }))}>
            Has an active offer
          </Checkbox>
          <Checkbox
            id={`${uid}-photos`}
            checked={params.photos}
            onChange={() => update((p) => ({ ...p, photos: !p.photos }))}
          >
            Has photos
          </Checkbox>
        </div>
      </fieldset>
    </div>
  );
}
