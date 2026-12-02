import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { designFontVariables } from "@/lib/fonts";
import { REGISTER_HREF } from "@/lib/site-nav";

// Closing call-to-action band at the bottom of the home page, just above
// the (unchanged) site footer. docs/home-v2.png.
export function HomeClosingBanner() {
  return (
    <section
      data-ds
      aria-labelledby="home-closing-title"
      className={`${designFontVariables} px-4 pb-16 pt-8 font-text md:pb-20`}
    >
      <div className="relative isolate mx-auto flex max-w-page flex-col gap-8 overflow-hidden rounded-panel bg-navy px-6 py-12 text-white sm:px-12 md:py-16 lg:flex-row lg:items-center lg:justify-between">
        <span
          aria-hidden="true"
          className="absolute -left-20 -top-20 -z-10 h-64 w-64 rounded-chip border-[36px] border-white/5"
        />
        <div className="max-w-xl">
          <h2 id="home-closing-title" className="font-heading text-[28px] font-bold leading-tight sm:text-[34px]">
            Stronger together, for a brighter tomorrow.
          </h2>
          <p className="mt-3 text-base text-white/90">Join the KBN Business Directory and grow with the community.</p>
        </div>

        <div className="flex shrink-0 flex-wrap gap-3">
          <Link
            href={REGISTER_HREF}
            className="focus-ring inline-flex min-h-tap items-center justify-center gap-2 rounded-btn bg-primary px-6 text-sm font-semibold text-white transition-colors duration-base hover:bg-primary-hover sm:text-base"
          >
            Register your business
            <ArrowRight className="h-4 w-4" strokeWidth={2.5} aria-hidden="true" />
          </Link>
          <Link
            href="/browse"
            className="focus-ring inline-flex min-h-tap items-center justify-center rounded-btn bg-white px-6 text-sm font-semibold text-fg transition-colors duration-base hover:bg-primary-soft hover:text-primary-hover sm:text-base"
          >
            Browse directory
          </Link>
        </div>
      </div>
    </section>
  );
}
