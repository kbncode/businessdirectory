"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { ChevronDown, MapPin, Search } from "lucide-react";
import { useBrowseState } from "@/components/browse/BrowseState";

const KEYWORD_DEBOUNCE_MS = 300;
const MULTIPLE = "__multiple__";

// Keyword + city search at the top of /browse. Typing updates the results
// 300 ms after the last keystroke; the city menu and the Search button
// apply immediately. Without JavaScript it still works as a plain GET form.
export function BrowseSearchBar({ cities }: { cities: string[] }) {
  const { params, update } = useBrowseState();

  const [text, setText] = useState(params.q);
  const lastSent = useRef(params.q);

  // Keep the box in sync when the keyword changes elsewhere (chip removed,
  // "Clear all"), without fighting the user while they type.
  useEffect(() => {
    if (params.q !== lastSent.current) {
      lastSent.current = params.q;
      setText(params.q);
    }
  }, [params.q]);

  useEffect(() => {
    if (text.trim() === lastSent.current) return;
    const timer = setTimeout(() => {
      lastSent.current = text.trim();
      update((p) => ({ ...p, q: text.trim() }));
    }, KEYWORD_DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [text, update]);

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    lastSent.current = text.trim();
    update((p) => ({ ...p, q: text.trim() }));
  }

  // The city menu holds one city; several cities picked in the filter
  // panel show as "N cities" until a single one is chosen here.
  const selected = params.cities;
  const cityValue =
    selected.length === 0
      ? ""
      : selected.length === 1
        ? (cities.find((c) => c.toLowerCase() === selected[0].toLowerCase()) ?? selected[0])
        : MULTIPLE;
  const cityOptions = selected.length === 1 && !cities.includes(cityValue) ? [cityValue, ...cities] : cities;

  return (
    <form
      action="/browse"
      method="GET"
      role="search"
      aria-label="Search businesses"
      onSubmit={handleSubmit}
      className="mt-6 flex max-w-3xl flex-col gap-3 md:flex-row md:items-stretch md:gap-2 md:rounded-btn md:border md:border-line md:bg-canvas md:p-2 md:focus-within:border-primary"
    >
      <div className="relative flex-1">
        <label htmlFor="browse-q" className="sr-only">
          Business name, product or service
        </label>
        <Search
          className="pointer-events-none absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-muted"
          strokeWidth={2}
          aria-hidden="true"
        />
        <input
          id="browse-q"
          name="q"
          type="search"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Business name, product or service"
          className="min-h-tap w-full rounded-btn border border-line bg-surface py-3 pl-10 pr-3 text-base text-fg placeholder:text-muted focus:border-primary focus:outline-none focus:ring-3 focus:ring-focus md:border-transparent md:bg-transparent"
        />
      </div>

      <div className="relative md:w-56 md:border-l md:border-line">
        <label htmlFor="browse-city" className="sr-only">
          City
        </label>
        <MapPin
          className="pointer-events-none absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-muted"
          strokeWidth={2}
          aria-hidden="true"
        />
        <select
          id="browse-city"
          name="city"
          value={cityValue}
          onChange={(e) => {
            const v = e.target.value;
            if (v === MULTIPLE) return;
            update((p) => ({ ...p, cities: v ? [v] : [] }));
          }}
          className="min-h-tap w-full cursor-pointer appearance-none rounded-btn border border-line bg-surface py-3 pl-10 pr-10 text-base text-fg focus:border-primary focus:outline-none focus:ring-3 focus:ring-focus md:border-transparent md:bg-transparent"
        >
          <option value="">All cities</option>
          {selected.length > 1 && (
            <option value={MULTIPLE} disabled>
              {selected.length} cities
            </option>
          )}
          {cityOptions.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
        <ChevronDown
          className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
          strokeWidth={2}
          aria-hidden="true"
        />
      </div>

      <button
        type="submit"
        className="focus-ring inline-flex min-h-tap items-center justify-center gap-2 rounded-btn bg-primary px-8 py-3 text-base font-semibold text-white transition-colors duration-base hover:bg-primary-hover"
      >
        <Search className="h-4 w-4 shrink-0 md:hidden" strokeWidth={2.5} aria-hidden="true" />
        Search
      </button>
    </form>
  );
}
