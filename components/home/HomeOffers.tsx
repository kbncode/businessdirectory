import Link from "next/link";
import { Tag } from "lucide-react";
import { designFontVariables } from "@/lib/fonts";
import { REGISTER_HREF } from "@/lib/site-nav";
import { HomeOfferCard, type HomeOfferCardData } from "@/components/home/HomeOfferCard";

// "Deals from the KBN network" (docs/home-v2.png). Live offers only
// (getFeaturedOffers already filters out expired ones), plus a dashed
// "Have an offer?" card that is always shown, so the section never
// disappears. id="offers" is the target of the header's "Offers" link.
export function HomeOffers({ offers }: { offers: HomeOfferCardData[] }) {
  return (
    <section
      id="offers"
      data-ds
      aria-labelledby="home-offers-title"
      className={`${designFontVariables} scroll-mt-20 px-4 py-16 font-text text-fg md:py-20`}
    >
      <div className="mx-auto max-w-page">
        <p className="text-sm font-bold uppercase tracking-[0.08em] text-primary">Featured offers</p>
        <h2 id="home-offers-title" className="mt-2 font-heading text-[28px] font-bold leading-tight text-fg sm:text-[34px]">
          Deals from the KBN network
        </h2>

        <ul className="mt-8 grid grid-cols-1 gap-5 md:grid-cols-2">
          {offers.map((offer) => (
            <li key={offer.id}>
              <HomeOfferCard offer={offer} />
            </li>
          ))}

          <li>
            <Link
              href={REGISTER_HREF}
              className="focus-ring group flex h-full min-h-[120px] items-center gap-4 rounded-card border-2 border-dashed border-[#E2C7AE] bg-surface/60 p-6 transition-colors duration-base hover:border-primary hover:bg-primary-soft"
            >
              <span
                className="flex h-12 w-12 shrink-0 items-center justify-center rounded-chip bg-primary-soft text-primary group-hover:bg-surface"
                aria-hidden="true"
              >
                <Tag className="h-6 w-6" strokeWidth={2} />
              </span>
              <span className="min-w-0">
                <span className="block font-heading text-[17px] font-semibold text-fg">
                  Have an offer for the community?
                </span>
                <span className="mt-1 block text-sm text-muted">Register your business to post deals here.</span>
              </span>
            </Link>
          </li>
        </ul>
      </div>
    </section>
  );
}
