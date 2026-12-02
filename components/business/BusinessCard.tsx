import Image from "next/image";
import Link from "next/link";
import { ArrowRight, BadgeCheck, MapPin } from "lucide-react";
import { resolveCategoryStyle } from "@/lib/category-style";
import type { ImageFit } from "@/lib/image-fit";

export interface BusinessCardData {
  slug: string;
  name: string;
  // "City, State" (or "City, Country").
  location: string;
  category: { name: string; icon?: string | null; color?: string | null };
  imageUrl?: string | null;
  // "cover" for photos, "contain" for logos (see lib/image-fit.ts).
  imageFit?: ImageFit;
  // Only APPROVED listings get the badge.
  verified: boolean;
}

// Letters for the no-image tile: first letter of the first two words,
// skipping "&" and other symbols. "Vaghela & Company" → "VC".
export function businessInitials(name: string): string {
  const words = name
    .split(/\s+/)
    // Letters and digits in any script (tsconfig targets ES5, so no /u flag).
    .map((w) => w.replace(new RegExp("[^\\p{L}\\p{N}]", "gu"), ""))
    .filter(Boolean);
  if (words.length === 0) return "?";
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return (words[0][0] + words[1][0]).toUpperCase();
}

// Card size hint for next/image: one column on phones, ~2 on tablets,
// up to 4 (≈300px) on desktop.
const IMAGE_SIZES = "(min-width: 1240px) 300px, (min-width: 640px) 50vw, 100vw";

const LIST_IMAGE_SIZES = "160px";

interface BusinessCardProps {
  business: BusinessCardData;
  // "grid": image on top (default). "list": 160px image on the left.
  layout?: "grid" | "list";
  // Load the image eagerly with high priority (first visible card only).
  priority?: boolean;
  // Live preview in the business form: not a link (the listing has no page
  // yet), and a local blob: image is shown as is.
  preview?: boolean;
}

function CardImage({
  business,
  sizes,
  priority,
  initialsClass,
}: {
  business: BusinessCardData;
  sizes: string;
  priority: boolean;
  initialsClass: string;
}) {
  const style = resolveCategoryStyle(business.category);
  const fit = business.imageFit ?? "cover";
  const loading = priority ? undefined : ("lazy" as const);

  if (!business.imageUrl) {
    return (
      <div className={`absolute inset-0 flex items-center justify-center ${style.tileClass}`} aria-hidden="true">
        <span className={`font-heading font-bold tracking-wide ${initialsClass}`}>{businessInitials(business.name)}</span>
      </div>
    );
  }
  if (fit === "contain") {
    return (
      <div className="absolute inset-0 bg-white p-4">
        <div className="relative h-full w-full">
          <Image
            src={business.imageUrl}
            alt={`${business.name} logo`}
            fill
            sizes={sizes}
            priority={priority}
            loading={loading}
            unoptimized={business.imageUrl.startsWith("blob:")}
            className="object-contain"
          />
        </div>
      </div>
    );
  }
  return (
    <Image
      src={business.imageUrl}
      alt={business.name}
      fill
      sizes={sizes}
      priority={priority}
      loading={loading}
      unoptimized={business.imageUrl.startsWith("blob:")}
      className="object-cover transition-transform duration-slow group-hover:scale-[1.03] motion-reduce:group-hover:scale-100"
    />
  );
}

function VerifiedBadge({ compact }: { compact?: boolean }) {
  return (
    <span
      className={`absolute inline-flex items-center gap-1 rounded-chip bg-verified-soft px-2 py-1 text-sm font-semibold text-verified shadow-sm ${
        compact ? "left-2 top-2" : "right-3 top-3"
      }`}
    >
      <BadgeCheck className="h-3.5 w-3.5 shrink-0" strokeWidth={2.5} aria-hidden="true" />
      Verified
    </span>
  );
}

function CardDetails({ business }: { business: BusinessCardData }) {
  const style = resolveCategoryStyle(business.category);
  return (
    <>
      <span className={`w-fit rounded-chip px-2 py-1 text-sm font-semibold ${style.tileClass}`}>{style.label}</span>

      <h3 className="mt-3 line-clamp-2 font-heading text-[17px] font-semibold leading-snug text-fg group-hover:text-primary-hover">
        {business.name}
      </h3>

      <p className="mt-2 flex items-start gap-1 text-sm text-muted">
        <MapPin className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={2} aria-hidden="true" />
        <span>{business.location}</span>
      </p>

      <span className="mt-auto inline-flex items-center gap-1 pt-4 text-sm font-semibold text-primary">
        View profile
        <ArrowRight
          className="h-4 w-4 transition-transform duration-base group-hover:translate-x-0.5 motion-reduce:group-hover:translate-x-0"
          strokeWidth={2.5}
          aria-hidden="true"
        />
      </span>
    </>
  );
}

const cardShell =
  "focus-ring group flex h-full overflow-hidden rounded-card border border-line bg-surface transition duration-base hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-[0_12px_32px_-16px_rgba(28,25,23,0.3)] motion-reduce:hover:translate-y-0";

// Reusable listing card (home page featured grid, /browse grid and list).
// The whole card is a single link to the business profile. There are no
// nested buttons or links (no call/WhatsApp), so "View profile" is just text.
export function BusinessCard({ business, layout = "grid", priority = false, preview = false }: BusinessCardProps) {
  if (preview) {
    return (
      <div className="flex flex-col overflow-hidden rounded-card border border-line bg-surface">
        <div className="relative aspect-[16/10] w-full shrink-0 overflow-hidden border-b border-line">
          <CardImage business={business} sizes="340px" priority={false} initialsClass="text-4xl" />
        </div>
        <div className="flex flex-1 flex-col p-4">
          <CardDetails business={business} />
        </div>
      </div>
    );
  }

  if (layout === "list") {
    return (
      <Link href={`/business/${business.slug}`} className={`${cardShell} flex-row`}>
        {/* Fixed 160px column; the card's height comes from the details. */}
        <div className="relative w-40 shrink-0 self-stretch overflow-hidden border-r border-line">
          <CardImage business={business} sizes={LIST_IMAGE_SIZES} priority={priority} initialsClass="text-3xl" />
          {business.verified && <VerifiedBadge compact />}
        </div>
        <div className="flex min-h-[148px] min-w-0 flex-1 flex-col p-4">
          <CardDetails business={business} />
        </div>
      </Link>
    );
  }

  return (
    <Link href={`/business/${business.slug}`} className={`${cardShell} flex-col`}>
      {/* 16:10 image area. Fixed aspect ratio = no layout shift. */}
      <div className="relative aspect-[16/10] w-full shrink-0 overflow-hidden border-b border-line">
        <CardImage business={business} sizes={IMAGE_SIZES} priority={priority} initialsClass="text-4xl" />
        {business.verified && <VerifiedBadge />}
      </div>
      <div className="flex flex-1 flex-col p-4">
        <CardDetails business={business} />
      </div>
    </Link>
  );
}
