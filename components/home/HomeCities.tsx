import Link from "next/link";
import { ArrowRight, MapPin } from "lucide-react";
import { designFontVariables } from "@/lib/fonts";
import { iconForKey } from "@/lib/category-style";
import type { HomeCityCard } from "@/lib/queries/home-cities";

function countLabel(count: number) {
  if (count === 0) return "Coming soon";
  return `${count.toLocaleString("en-IN")} ${count === 1 ? "business" : "businesses"}`;
}

// City landmark icon. Order: the uploaded landmark image (admin Browse by
// City), then the Master Data icon (City.icon, a CATEGORY_ICONS key), then
// a map pin. The uploaded icons are black line drawings on a transparent
// background, so they're used as a CSS mask over a #9A3412 fill: the
// strokes take the brand colour without editing the files.
function CityIcon({ iconUrl, icon }: { iconUrl: string | null; icon: string | null }) {
  const Icon = iconForKey(icon) ?? MapPin;
  return (
    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-btn bg-[#FFF6EE]" aria-hidden="true">
      {iconUrl ? (
        <span
          className="block h-7 w-7 bg-[#9A3412]"
          style={{
            WebkitMaskImage: `url("${iconUrl}")`,
            maskImage: `url("${iconUrl}")`,
            WebkitMaskSize: "contain",
            maskSize: "contain",
            WebkitMaskRepeat: "no-repeat",
            maskRepeat: "no-repeat",
            WebkitMaskPosition: "center",
            maskPosition: "center",
          }}
        />
      ) : (
        <Icon className="h-6 w-6 text-[#9A3412]" strokeWidth={2} />
      )}
    </span>
  );
}

// "Browse by city" (docs/home-v2.png). Data: lib/queries/home-cities.ts.
export function HomeCities({ cities, total }: { cities: HomeCityCard[]; total: number }) {
  if (cities.length === 0) return null;
  const showViewAll = total > cities.length;

  return (
    <section
      data-ds
      aria-labelledby="home-cities-title"
      className={`${designFontVariables} px-4 py-16 font-text text-fg md:py-20`}
    >
      <div className="mx-auto max-w-page">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-sm font-bold uppercase tracking-[0.08em] text-primary">Browse by city</p>
            <h2 id="home-cities-title" className="mt-2 font-heading text-[28px] font-bold leading-tight text-fg sm:text-[34px]">
              Find businesses near you
            </h2>
          </div>
          {showViewAll && (
            <Link
              href="/browse"
              className="focus-ring inline-flex min-h-tap items-center gap-1 rounded-btn text-sm font-semibold text-primary transition-colors duration-base hover:text-primary-hover"
            >
              View all cities
              <ArrowRight className="h-4 w-4" strokeWidth={2.5} aria-hidden="true" />
            </Link>
          )}
        </div>

        {/* Columns: minmax(200px) auto-fill in general; 6 fixed from 1280px
            (the 1208px content width only fits 5 at 200px); 2 below 480px,
            where each card stacks its icon above the text so names fit. */}
        <ul className="mt-8 grid grid-cols-2 gap-[14px] min-[480px]:grid-cols-[repeat(auto-fill,minmax(200px,1fr))] xl:grid-cols-6">
          {cities.map((city) => {
            const label = countLabel(city.count);
            return (
              <li key={city.key}>
                <Link
                  href={city.href}
                  className="focus-ring flex h-full min-h-[68px] flex-col items-start gap-3 rounded-card-sm border border-[#EFE7DC] bg-surface px-4 py-3 transition duration-base hover:-translate-y-0.5 hover:border-[#E2C7AE] motion-reduce:transition-none motion-reduce:hover:translate-y-0 min-[480px]:flex-row min-[480px]:items-center"
                >
                  <CityIcon iconUrl={city.iconUrl} icon={city.icon} />
                  <span className="min-w-0 [overflow-wrap:anywhere]">
                    <span className="block font-heading text-[15px] font-semibold leading-snug text-fg">{city.name}</span>
                    {/* Accessible name reads "Ahmedabad – 19 businesses" and still
                        contains the visible text (WCAG 2.5.3 label in name). */}
                    <span className="sr-only"> – </span>
                    <span className={`block text-sm text-muted ${city.count === 0 ? "italic" : ""}`}>{label}</span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
