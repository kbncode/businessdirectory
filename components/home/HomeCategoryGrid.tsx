import Link from "next/link";
import { ArrowRight, LayoutGrid } from "lucide-react";
import { designFontVariables } from "@/lib/fonts";
import { resolveCategoryStyle } from "@/lib/category-style";

interface HomeCategoryGridProps {
  categories: { id: string; name: string; slug: string; icon: string | null; color: string | null }[];
}

const cardClass =
  "focus-ring group flex min-h-[68px] items-center gap-3 rounded-card-sm border px-4 py-3 transition duration-base hover:-translate-y-0.5 hover:shadow-[0_8px_24px_-12px_rgba(28,25,23,0.25)] motion-reduce:hover:translate-y-0";

// "Browse by category" grid (docs/home-v2.png): horizontal cards, auto-fill
// columns at least 220px wide, 14px gap. Names wrap to two lines at most
// (long names use the shorter label from lib/category-style.tsx); they are
// never cut off with an ellipsis.
export function HomeCategoryGrid({ categories }: HomeCategoryGridProps) {
  return (
    <section
      data-ds
      aria-labelledby="home-categories-title"
      className={`${designFontVariables} px-4 py-16 font-text text-fg md:py-20`}
    >
      <div className="mx-auto max-w-page">
        <p className="text-sm font-bold uppercase tracking-widest text-primary">Browse by category</p>
        <h2 id="home-categories-title" className="mt-2 font-heading text-2xl font-bold text-fg sm:text-3xl">
          Explore the KBN network
        </h2>

        <ul className="mt-8 grid grid-cols-[repeat(auto-fill,minmax(220px,1fr))] gap-[14px]">
          {categories.map((category) => {
            const style = resolveCategoryStyle(category);
            return (
              <li key={category.id}>
                <Link
                  href={`/browse?category=${encodeURIComponent(category.slug)}`}
                  title={style.label !== category.name ? category.name : undefined}
                  className={`${cardClass} h-full border-[#EFE7DC] bg-surface hover:border-primary/40`}
                >
                  <span
                    className={`flex h-[42px] w-[42px] shrink-0 items-center justify-center rounded-btn ${style.tileClass}`}
                    aria-hidden="true"
                  >
                    <style.Icon className="h-5 w-5" strokeWidth={2} />
                  </span>
                  <span className="font-heading text-[15px] font-semibold leading-snug text-fg">{style.label}</span>
                </Link>
              </li>
            );
          })}

          <li>
            <Link
              href="/browse"
              className={`${cardClass} h-full border-primary/25 bg-primary-soft hover:border-primary`}
            >
              <span
                className="flex h-[42px] w-[42px] shrink-0 items-center justify-center rounded-btn bg-surface text-primary"
                aria-hidden="true"
              >
                <LayoutGrid className="h-5 w-5" strokeWidth={2} />
              </span>
              <span className="inline-flex items-center gap-1 font-heading text-[15px] font-semibold leading-snug text-primary-hover">
                All categories
                <ArrowRight
                  className="h-4 w-4 shrink-0 transition-transform duration-base group-hover:translate-x-0.5 motion-reduce:group-hover:translate-x-0"
                  strokeWidth={2.5}
                  aria-hidden="true"
                />
              </span>
            </Link>
          </li>
        </ul>
      </div>
    </section>
  );
}
