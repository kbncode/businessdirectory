import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { HomeFeaturedListings } from "@/components/home/HomeFeaturedListings";
import { HomeActivities } from "@/components/home/HomeActivities";
import { HomeRegisterBento } from "@/components/home/HomeRegisterBento";
import { getActiveActivities } from "@/lib/queries/activities";
import type { BusinessCardData } from "@/components/business/BusinessCard";
import { imageFitFor } from "@/lib/image-fit";
import { HomeCities } from "@/components/home/HomeCities";
import { HomeHero } from "@/components/home/HomeHero";
import { HomeSearchPanel } from "@/components/home/HomeSearchPanel";
import { HomeStats } from "@/components/home/HomeStats";
import { getSearchCities, getPopularSearchChips } from "@/lib/queries/home-search";
import { getHomeStats } from "@/lib/queries/home-stats";
import { EventCard } from "@/components/events/EventCard";
import { HomeOffers } from "@/components/home/HomeOffers";
import type { HomeOfferCardData } from "@/components/home/HomeOfferCard";
import { HomeClosingBanner } from "@/components/home/HomeClosingBanner";
import { getOfferHighlight } from "@/lib/offer-highlight";
import { getFeaturedBusinesses } from "@/lib/queries/business";
import { getHomeCategories } from "@/lib/queries/home-categories";
import { HomeCategoryGrid } from "@/components/home/HomeCategoryGrid";
import { getActiveHeroImages } from "@/lib/queries/hero-images";
import { getFeaturedUpcomingEvents } from "@/lib/queries/events";
import { getFeaturedOffers } from "@/lib/queries/promotions";
import { getHomeCities } from "@/lib/queries/home-cities";
import { formatBusinessLocation, formatMonthDay } from "@/lib/format";


export default async function HomePage() {
  const [
    homeCategories,
    featuredBusinesses,
    heroImages,
    featuredEvents,
    featuredOffers,
    homeCities,
    searchCities,
    popularSearches,
    homeStats,
    activities,
  ] = await Promise.all([
    getHomeCategories(),
    getFeaturedBusinesses(),
    getActiveHeroImages(),
    getFeaturedUpcomingEvents(3),
    getFeaturedOffers(8),
    getHomeCities(),
    getSearchCities(),
    getPopularSearchChips(),
    getHomeStats(),
    getActiveActivities(),
  ]);


  // Photo or logo is detected per image (cached forever per URL).
  const featuredCards: BusinessCardData[] = await Promise.all(
    featuredBusinesses.map(async (business) => ({
      slug: business.slug,
      name: business.businessName,
      location: formatBusinessLocation(business),
      category: business.mainCategory,
      imageUrl: business.photoUrl,
      imageFit: business.photoUrl ? await imageFitFor(business.photoUrl, business.imageType) : undefined,
      verified: business.status === "APPROVED",
    }))
  );

  const offerCards: HomeOfferCardData[] = featuredOffers.map((promotion) => ({
    id: promotion.id,
    title: promotion.title,
    businessName: promotion.business.businessName,
    city: promotion.business.city,
    endsLabel: `Ends ${formatMonthDay(promotion.endDate)}`,
    highlight: getOfferHighlight(promotion.type, promotion.details),
  }));

  return (
    <div>
      {/* ---------- Hero ---------- */}
      {/* Uses the first active image from /admin/hero-images (lowest
          sortOrder). With none uploaded it falls back to a solid colour. */}
      <HomeHero image={heroImages[0] ? { imageUrl: heroImages[0].imageUrl, altText: heroImages[0].altText } : null} />

      {/* ---------- Search panel (overlaps the hero bottom) ---------- */}
      <HomeSearchPanel cities={searchCities} popular={popularSearches} />

      {/* ---------- Stats strip ---------- */}
      <HomeStats stats={homeStats} />

      {/* ---------- Categories ---------- */}
      <HomeCategoryGrid categories={homeCategories} />

      {/* ---------- Featured listings ---------- */}
      <HomeFeaturedListings businesses={featuredCards} />

      {/* ---------- Our Activities ---------- */}
      <HomeActivities business={activities.business} social={activities.social} />

      {/* ---------- Register your business (bento) ---------- */}
      <HomeRegisterBento />

      {/* ---------- Featured offers ---------- */}
      <HomeOffers offers={offerCards} />

      {/* ---------- Browse by city (after Offers, as in docs/home-v2.png) ---------- */}
      <HomeCities cities={homeCities.cities} total={homeCities.total} />

      {/* ---------- Upcoming events ---------- */}
      {featuredEvents.length > 0 && (
        <section className="bg-sand/30 py-16 md:py-20">
          <div className="mx-auto max-w-6xl px-4">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="font-body text-xs font-semibold uppercase tracking-widest text-stone">
                  Upcoming events
                </p>
                <h2 className="mt-1 font-display text-2xl font-bold text-ink">What&apos;s happening at KBN</h2>
              </div>
              <Link
                href="/events"
                className="inline-flex items-center gap-1.5 text-sm font-medium text-signalOrange hover:underline"
              >
                View all events
                <ArrowRight className="h-4 w-4" strokeWidth={1.75} />
              </Link>
            </div>

            <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {featuredEvents.map((event) => (
                <EventCard key={event.id} event={event} />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* ---------- Closing banner (last, above the unchanged footer) ---------- */}
      <HomeClosingBanner />
    </div>
  );
}
