import Link from "next/link";
import { ArrowRight, CircleCheck, TrendingUp } from "lucide-react";
import { designFontVariables } from "@/lib/fonts";
import { COMMUNITY_MEMBERS } from "@/lib/home-config";
import { REGISTER_HREF } from "@/lib/site-nav";

// /register already handles signed-out visitors: it asks them to log in or
// sign up with ?callbackUrl=/register, which brings them straight back.

const BENEFITS = [
  "Your own profile page with photos & services",
  "Post offers and deals to the community",
  "See profile views in your dashboard",
];

const STEPS = [
  { title: "Create your account", text: "Sign up with your name and email in under a minute." },
  { title: "Add business details", text: "Category, city, services, photos and how customers can reach you." },
  {
    title: "Get verified",
    text: "The KBN team reviews your listing. You get an email as soon as it's approved and live.",
  },
];

// "For business owners" bento (docs/home-v2.png).
// lg: 4 columns; the orange panel spans 2 columns × 2 rows, the four small
// cards fill the 2×2 on the right. md: panel full width, cards 2×2.
// Mobile: one column.
export function HomeRegisterBento() {
  return (
    <section
      data-ds
      aria-labelledby="home-register-title"
      className={`${designFontVariables} px-4 py-16 font-text text-fg md:py-20`}
    >
      <div className="mx-auto grid max-w-page grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4 lg:grid-rows-2 lg:gap-6">
        {/* ---------- Orange panel ---------- */}
        <div className="relative isolate overflow-hidden rounded-panel bg-[#C2410C] p-8 text-white md:col-span-2 lg:row-span-2 lg:p-12">
          {/* Decorative ring, as in the design. */}
          <span
            aria-hidden="true"
            className="absolute -bottom-24 -right-24 -z-10 h-72 w-72 rounded-chip border-[40px] border-white/10"
          />

          <p className="text-sm font-bold uppercase tracking-[0.08em] text-white">For business owners</p>
          <h2 id="home-register-title" className="mt-4 font-heading text-3xl font-bold leading-tight sm:text-4xl">
            Register your business on KBN — it&apos;s free
          </h2>
          <p className="mt-4 max-w-md text-base leading-relaxed text-white">
            Get your own business page and be found by {COMMUNITY_MEMBERS} community members looking for products and
            services like yours.
          </p>

          <ul className="mt-6 flex flex-col gap-3">
            {BENEFITS.map((benefit) => (
              <li key={benefit} className="flex items-start gap-3 text-sm font-semibold sm:text-base">
                <CircleCheck className="mt-0.5 h-5 w-5 shrink-0" strokeWidth={2} aria-hidden="true" />
                {benefit}
              </li>
            ))}
          </ul>

          <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3">
            <Link
              href={REGISTER_HREF}
              className="focus-ring inline-flex min-h-tap items-center justify-center gap-2 rounded-btn bg-white px-6 text-sm font-semibold text-primary-hover transition-colors duration-base hover:bg-primary-soft sm:text-base"
            >
              Register your business
              <ArrowRight className="h-4 w-4" strokeWidth={2.5} aria-hidden="true" />
            </Link>
            <a
              href="#how-approval-works"
              className="focus-ring inline-flex min-h-tap items-center rounded-btn text-sm font-semibold text-white underline underline-offset-4 transition-opacity duration-base hover:opacity-90"
            >
              How approval works
            </a>
          </div>
        </div>

        {/* ---------- Steps ---------- */}
        <ol aria-label="How registration works" className="contents">
          {STEPS.map((step, index) => (
            <li
              key={step.title}
              // "How approval works" jumps to the "Get verified" step; the
              // scroll margin keeps it clear of the sticky header.
              id={index === 2 ? "how-approval-works" : undefined}
              className="flex scroll-mt-24 flex-col rounded-card border border-line bg-surface p-6"
            >
              <span
                className="flex h-9 w-9 items-center justify-center rounded-chip bg-navy font-heading text-sm font-bold text-white"
                aria-hidden="true"
              >
                {index + 1}
              </span>
              <h3 className="mt-4 font-heading text-lg font-semibold text-fg">
                <span className="sr-only">Step {index + 1}: </span>
                {step.title}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-muted">{step.text}</p>
            </li>
          ))}

          <li className="flex flex-col rounded-card bg-navy p-6 text-white">
            <TrendingUp className="h-7 w-7 text-highlight" strokeWidth={2} aria-hidden="true" />
            <h3 className="mt-4 font-heading text-lg font-semibold">Get discovered</h3>
            <p className="mt-2 text-sm leading-relaxed text-white/90">
              Appear in search, categories and city pages across the network.
            </p>
          </li>
        </ol>
      </div>
    </section>
  );
}
