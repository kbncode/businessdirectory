"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, Compass, List, CircleUser } from "lucide-react";
import { cn } from "@/lib/utils";

const TABS = [
  { href: "/", label: "Home", icon: Home, match: (path: string) => path === "/" },
  { href: "/browse", label: "Browse", icon: Compass, match: (path: string) => path.startsWith("/browse") },
  {
    href: "/my-listings",
    label: "My Listings",
    icon: List,
    match: (path: string) => path.startsWith("/my-listings"),
  },
  { href: "/profile", label: "Profile", icon: CircleUser, match: (path: string) => path.startsWith("/profile") },
];

// "My Listings" and "Profile" require a logged-in viewer, same as visiting
// those URLs directly — the middleware already redirects to /login with a
// callbackUrl back to the tapped tab (see middleware.ts), so this component
// stays a plain nav with no auth awareness of its own: every tab always
// looks equally tappable, and the gate happens server-side on navigation.
export function BottomNav() {
  const pathname = usePathname();

  return (
    <nav
      // Hidden while the business form is open: it has its own submit bar.
      className="fixed inset-x-0 bottom-0 z-40 border-t border-sand bg-paper pb-[env(safe-area-inset-bottom)] md:hidden [[data-business-form]_&]:hidden"
      aria-label="Primary"
    >
      {/* min-w-0 is load-bearing: flex items default to min-width:auto, which
          refuses to shrink below content width and was pushing this row wider
          than the viewport (forcing horizontal scroll on the whole page,
          since an overflowing fixed element still expands document scroll
          width). overflow-hidden is a hard backstop so nothing can ever
          escape the bar even if a label somehow doesn't fit. */}
      <div className="flex items-stretch overflow-hidden">
        {TABS.map((tab) => {
          const active = tab.match(pathname);
          return (
            <Link
              key={tab.href}
              href={tab.href}
              className={cn(
                "flex min-w-0 flex-1 flex-col items-center gap-0.5 py-2 text-sm font-medium leading-tight transition-colors",
                // #C2410C passes 4.5:1 on the bar; the old #F06826 was 3.0:1.
                active ? "text-[#C2410C]" : "text-stone"
              )}
            >
              <tab.icon className="h-5 w-5 shrink-0" strokeWidth={1.75} />
              <span className="w-full truncate text-center">{tab.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
