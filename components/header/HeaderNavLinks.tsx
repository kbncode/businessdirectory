"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { isNavActive, type SiteNavLink } from "@/lib/site-nav";

// Desktop nav row (≥900px). Client-side only to mark the current page.
export function HeaderNavLinks({ links }: { links: SiteNavLink[] }) {
  const pathname = usePathname();

  return (
    <ul className="flex items-center gap-6">
      {links.map((link) => {
        const active = isNavActive(link.href, pathname);
        return (
          <li key={link.key}>
            <Link
              href={link.href}
              target={link.openInNewTab ? "_blank" : undefined}
              rel={link.openInNewTab ? "noopener noreferrer" : undefined}
              aria-current={active ? "page" : undefined}
              className={cn(
                "focus-ring relative inline-flex min-h-tap items-center rounded-btn text-[15px] font-semibold transition-colors duration-base",
                active ? "text-primary" : "text-fg hover:text-primary"
              )}
            >
              {link.label}
              {active && (
                <span aria-hidden="true" className="absolute inset-x-0 bottom-2 h-0.5 rounded-chip bg-primary" />
              )}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
