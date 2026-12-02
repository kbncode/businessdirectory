"use client";

import Link from "next/link";
import { sendTrackingBeacon } from "@/lib/beacon";
import { TrackPromotionImpression } from "@/components/promotions/TrackPromotionImpression";
import type { OfferHighlight } from "@/lib/offer-highlight";

export interface HomeOfferCardData {
  id: string;
  title: string;
  businessName: string;
  city: string;
  // Pre-formatted, e.g. "Ends Nov 30".
  endsLabel: string;
  highlight: OfferHighlight;
}

// Horizontal offer card (docs/home-v2.png): navy block with the big
// discount on the left, expiry chip / title / "business · city" on the
// right. The whole card links to the offer page. It keeps the existing
// impression and click tracking used by the old offer cards.
export function HomeOfferCard({ offer }: { offer: HomeOfferCardData }) {
  const { kicker, figure, caption } = offer.highlight;

  return (
    <Link
      href={`/offers/${offer.id}`}
      onClick={() => sendTrackingBeacon("/api/track/promotion-event", { promotionId: offer.id, eventType: "CLICK" })}
      className="focus-ring group flex h-full min-h-[120px] overflow-hidden rounded-card border border-line bg-surface transition duration-base hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-[0_12px_32px_-16px_rgba(28,25,23,0.3)] motion-reduce:hover:translate-y-0"
    >
      <TrackPromotionImpression promotionId={offer.id} />

      <div className="flex w-28 shrink-0 flex-col items-center justify-center bg-navy px-2 py-4 text-center text-white sm:w-32">
        {kicker && <span className="text-sm font-bold uppercase tracking-[0.08em] text-white/90">{kicker}</span>}
        <span className="font-heading text-3xl font-bold leading-none text-highlight sm:text-4xl">{figure}</span>
        {caption && <span className="mt-1 text-sm text-white/90">{caption}</span>}
      </div>

      <div className="flex min-w-0 flex-1 flex-col justify-center gap-2 p-4 sm:p-6">
        <span className="w-fit rounded-chip bg-primary-soft px-2 py-1 text-sm font-semibold text-primary-hover">
          {offer.endsLabel}
        </span>
        <h3 className="line-clamp-2 font-heading text-[17px] font-semibold leading-snug text-fg group-hover:text-primary-hover">
          {offer.title}
        </h3>
        <p className="truncate text-sm text-muted">
          {offer.businessName}
          {offer.city && <> · {offer.city}</>}
        </p>
      </div>
    </Link>
  );
}
