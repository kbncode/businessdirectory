import Link from "next/link";
import { ChevronDown, MapPin, Search } from "lucide-react";
import { designFontVariables } from "@/lib/fonts";
import { HERO_SEARCH_OVERLAP_PX } from "@/components/home/HomeHero";
import type { PopularSearchChip } from "@/lib/queries/home-search";

interface HomeSearchPanelProps {
  cities: string[];
  popular: PopularSearchChip[];
}

// White search card that overlaps the bottom of the hero (docs/home-v2.png).
// A plain GET form to /browse (?q=…&city=…), so it works without JavaScript
// and needs no client component. An empty field just sends an empty param,
// which /browse ignores.
export function HomeSearchPanel({ cities, popular }: HomeSearchPanelProps) {
  return (
    <section data-ds aria-labelledby="home-search-title" className={`${designFontVariables} px-4 font-text text-fg`}>
      <div
        className="relative z-10 mx-auto max-w-[1040px] rounded-panel-sm border border-line bg-surface p-4 shadow-[0_12px_40px_-12px_rgba(28,25,23,0.18)] sm:p-6"
        style={{ marginTop: -HERO_SEARCH_OVERLAP_PX }}
      >
        <h2 id="home-search-title" className="font-heading text-lg font-semibold text-fg sm:text-xl">
          Discover businesses. Connect with the community.
        </h2>

        <form
          action="/browse"
          method="GET"
          role="search"
          className="mt-4 flex flex-col gap-3 md:flex-row md:items-stretch md:gap-2 md:rounded-btn md:border md:border-line md:bg-canvas md:p-2 md:focus-within:border-primary"
        >
          <div className="relative flex-1">
            <label htmlFor="home-search-q" className="sr-only">
              Search by business name, product or service
            </label>
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-muted"
              strokeWidth={2}
              aria-hidden="true"
            />
            <input
              id="home-search-q"
              name="q"
              type="search"
              placeholder="Search by business name, product or service"
              className="min-h-tap w-full rounded-btn border border-line bg-surface py-3 pl-10 pr-3 text-base text-fg placeholder:text-muted focus:border-primary focus:outline-none focus:ring-3 focus:ring-focus md:border-transparent md:bg-transparent"
            />
          </div>

          <div className="relative md:w-56 md:border-l md:border-line">
            <label htmlFor="home-search-city" className="sr-only">
              City
            </label>
            <MapPin
              className="pointer-events-none absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-muted"
              strokeWidth={2}
              aria-hidden="true"
            />
            <select
              id="home-search-city"
              name="city"
              defaultValue=""
              className="min-h-tap w-full cursor-pointer appearance-none rounded-btn border border-line bg-surface py-3 pl-10 pr-10 text-base text-fg focus:border-primary focus:outline-none focus:ring-3 focus:ring-focus md:border-transparent md:bg-transparent"
            >
              <option value="">All cities</option>
              {cities.map((city) => (
                <option key={city} value={city}>
                  {city}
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

        {popular.length > 0 && (
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <span className="text-sm font-semibold text-muted">Popular:</span>
            <ul className="contents">
              {popular.map((chip) => (
                <li key={chip.href}>
                  <Link
                    href={chip.href}
                    className="focus-ring inline-flex min-h-tap items-center rounded-chip border border-line bg-surface px-4 text-sm text-fg transition-colors duration-base hover:border-primary hover:bg-primary-soft hover:text-primary-hover"
                  >
                    {chip.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </section>
  );
}
