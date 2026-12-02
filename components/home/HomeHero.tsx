import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Users } from "lucide-react";
import { REGISTER_HREF } from "@/lib/site-nav";
import { designFontVariables } from "@/lib/fonts";
import { COMMUNITY_MEMBERS } from "@/lib/home-config";

// How far the search panel (next section) is pulled up into the hero. The
// hero reserves this much extra bottom padding so the panel never covers
// the buttons. The search panel should use the same value as its negative
// top margin.
export const HERO_SEARCH_OVERLAP_PX = 64;

interface HomeHeroProps {
  // First active image from /admin/hero-images (HeroImage.imageUrl/altText),
  // or null when none is uploaded.
  image: { imageUrl: string; altText: string } | null;
}

// Home page hero (docs/home-v2.png). Server component, no client JS.
// The background photo is the page's LCP element, so it's loaded with
// priority and served through next/image (AVIF/WebP, sized to the screen).
export function HomeHero({ image }: HomeHeroProps) {
  return (
    <section
      data-ds
      aria-labelledby="home-hero-title"
      className={`${designFontVariables} relative isolate overflow-hidden bg-[#2B1D14] font-text`}
      style={{ paddingBottom: HERO_SEARCH_OVERLAP_PX }}
    >
      {image && (
        <Image
          src={image.imageUrl}
          alt={image.altText}
          fill
          priority
          sizes="100vw"
          quality={70}
          className="-z-20 object-cover"
        />
      )}

      {/* Readability overlay: dark on the left where the text sits, fading
          out to the right. On narrow screens the text spans the full width,
          so an extra even tint keeps the right-hand side readable too. */}
      <div
        aria-hidden="true"
        className="absolute inset-0 -z-10"
        style={{ background: "linear-gradient(90deg, rgba(20,12,6,0.80) 0%, rgba(20,12,6,0.05) 100%)" }}
      />
      <div aria-hidden="true" className="absolute inset-0 -z-10 bg-[rgba(20,12,6,0.45)] md:hidden" />

      <div className="mx-auto flex min-h-[480px] max-w-page flex-col justify-center px-4 py-16 md:min-h-[560px] md:py-20">
        <div className="max-w-2xl">
          <p className="inline-flex items-center gap-2 rounded-chip border border-white/20 bg-white/10 px-3 py-1 text-sm font-semibold text-white backdrop-blur-sm">
            <Users className="h-4 w-4 shrink-0 text-highlight" strokeWidth={2} aria-hidden="true" />
            {COMMUNITY_MEMBERS} members of the Gurjar Kshatriya Kadiya community
          </p>

          <h1
            id="home-hero-title"
            className="mt-6 font-heading text-4xl font-bold leading-[1.1] tracking-tight text-white sm:text-5xl lg:text-[56px]"
          >
            Stronger together, <span className="text-highlight">for a brighter tomorrow.</span>
          </h1>

          <p className="mt-4 text-base leading-relaxed text-white/90 sm:text-lg">
            Discover member businesses, connect, collaborate and grow.
          </p>

          <div className="mt-8 flex flex-wrap gap-3">
            <Link
              href={REGISTER_HREF}
              className="focus-ring inline-flex min-h-tap items-center justify-center gap-2 rounded-btn bg-primary px-6 py-3 text-sm font-semibold text-white transition-colors duration-base hover:bg-primary-hover sm:text-base"
            >
              Register your business
              <ArrowRight className="h-4 w-4 shrink-0" strokeWidth={2.5} aria-hidden="true" />
            </Link>
            <Link
              href="/browse"
              className="focus-ring inline-flex min-h-tap items-center justify-center rounded-btn border-2 border-white px-6 py-3 text-sm font-semibold text-white transition-colors duration-base hover:bg-white hover:text-fg sm:text-base"
            >
              Browse directory
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
