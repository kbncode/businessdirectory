import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { designFontVariables } from "@/lib/fonts";
import { BusinessCard, type BusinessCardData } from "@/components/business/BusinessCard";

// "Featured on KBN" (docs/home-v2.png): up to 8 cards in an auto-fill grid
// (min 270px per column, 20px gap). Grid rows stretch, and each card is
// h-full, so cards in a row are always the same height.
export function HomeFeaturedListings({ businesses }: { businesses: BusinessCardData[] }) {
  return (
    <section
      data-ds
      aria-labelledby="home-featured-title"
      className={`${designFontVariables} px-4 py-16 font-text text-fg md:py-20`}
    >
      <div className="mx-auto max-w-page">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-sm font-bold uppercase tracking-widest text-primary">Featured listings</p>
            <h2 id="home-featured-title" className="mt-2 font-heading text-2xl font-bold text-fg sm:text-3xl">
              Featured on KBN
            </h2>
          </div>
          <Link
            href="/browse"
            className="focus-ring inline-flex min-h-tap items-center gap-1 rounded-btn text-sm font-semibold text-primary transition-colors duration-base hover:text-primary-hover"
          >
            View all businesses
            <ArrowRight className="h-4 w-4" strokeWidth={2.5} aria-hidden="true" />
          </Link>
        </div>

        {businesses.length === 0 ? (
          <p className="mt-8 rounded-card border border-line bg-surface px-6 py-12 text-center text-sm text-muted">
            No featured businesses right now.
          </p>
        ) : (
          <ul className="mt-8 grid grid-cols-[repeat(auto-fill,minmax(270px,1fr))] gap-[20px]">
            {businesses.map((business) => (
              <li key={business.slug}>
                <BusinessCard business={business} />
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
