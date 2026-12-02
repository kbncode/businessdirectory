import Image from "next/image";
import { Check, Users } from "lucide-react";
import { designFontVariables } from "@/lib/fonts";
import { COMMUNITY_MEMBERS } from "@/lib/home-config";
import { getActiveHeroImages } from "@/lib/queries/hero-images";

interface AuthLayoutProps {
  title: string;
  subtitle: string;
  benefits: string[];
  children: React.ReactNode;
}

// Two-column shell for Sign up / Log in (docs/signup-v2.png, docs/login-v2.png).
// Left: the home page hero image (admin upload, solid #2B1D14 fallback)
// with a bottom-to-top dark gradient and page-specific text. Right: the
// form card. Below 900px only the form card shows, full width.
export async function AuthLayout({ title, subtitle, benefits, children }: AuthLayoutProps) {
  const [hero] = await getActiveHeroImages();

  return (
    <div data-ds className={`${designFontVariables} bg-canvas font-text text-fg`}>
      <div className="mx-auto grid max-w-[1160px] grid-cols-1 items-center gap-12 px-6 pb-[72px] pt-12 min-[900px]:grid-cols-2">
        <section
          aria-label="About the KBN community"
          className="relative isolate hidden min-h-[560px] overflow-hidden rounded-panel bg-[#2B1D14] min-[900px]:flex min-[900px]:flex-col min-[900px]:justify-end"
        >
          {hero && (
            <Image
              src={hero.imageUrl}
              alt=""
              fill
              // Hidden below 900px: the tiny size keeps phones from fetching
              // a large image they never show.
              sizes="(min-width: 900px) 560px, 16px"
              className="-z-20 object-cover"
            />
          )}
          <div
            aria-hidden="true"
            className="absolute inset-0 -z-10"
            style={{
              background:
                "linear-gradient(to top, rgba(20,12,6,0.92) 0%, rgba(20,12,6,0.70) 45%, rgba(20,12,6,0.20) 100%)",
            }}
          />

          <div className="p-10 text-white">
            <p className="inline-flex items-center gap-2 rounded-chip border border-white/25 bg-white/10 px-3 py-1 text-sm font-semibold backdrop-blur-sm">
              <Users className="h-4 w-4 shrink-0 text-highlight" strokeWidth={2} aria-hidden="true" />
              {COMMUNITY_MEMBERS} community members
            </p>
            <h2 className="mt-4 font-heading text-[30px] font-bold leading-tight">{title}</h2>
            <p className="mt-3 text-base leading-relaxed text-white/90">{subtitle}</p>
            <ul className="mt-6 flex flex-col gap-3">
              {benefits.map((benefit) => (
                <li key={benefit} className="flex items-start gap-3 text-base font-semibold">
                  <Check className="mt-0.5 h-5 w-5 shrink-0 text-highlight" strokeWidth={2.5} aria-hidden="true" />
                  {benefit}
                </li>
              ))}
            </ul>
          </div>
        </section>

        <div className="w-full min-[900px]:flex min-[900px]:justify-center">
          <div className="w-full rounded-panel-sm border border-line bg-surface p-6 shadow-[0_16px_48px_-24px_rgba(28,25,23,0.25)] sm:p-9 min-[900px]:max-w-[440px]">
            {children}
          </div>
        </div>
      </div>
    </div>
  );
}
