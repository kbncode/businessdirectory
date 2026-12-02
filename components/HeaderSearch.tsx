"use client";

import { useState } from "react";
import { usePathname } from "next/navigation";
import { Search, X } from "lucide-react";

// The hero search on "/" is the single primary search entry point — the
// header shows nothing there. Everywhere else (e.g. /browse) it collapses
// to an icon that expands into a small search field on click, instead of
// an always-visible input competing with the hero search. (Desktop only;
// on mobile the search field lives in the header's drop-down menu.)
export function HeaderSearch() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  if (pathname === "/") return null;

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Search businesses"
        className="focus-ring inline-flex h-11 w-11 items-center justify-center rounded-btn text-fg transition-colors duration-base hover:bg-primary-soft hover:text-primary"
      >
        <Search className="h-5 w-5" strokeWidth={2} aria-hidden="true" />
      </button>
    );
  }

  return (
    <form action="/browse" method="GET" role="search" className="flex items-center gap-1">
      <label htmlFor="header-search" className="sr-only">
        Search businesses
      </label>
      <input
        id="header-search"
        type="search"
        name="q"
        autoFocus
        placeholder="Search businesses"
        className="min-h-tap w-56 rounded-btn border border-line bg-canvas px-3 text-sm text-fg placeholder:text-muted focus:border-primary focus:outline-none"
      />
      <button
        type="button"
        onClick={() => setOpen(false)}
        aria-label="Close search"
        className="focus-ring inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-btn text-muted transition-colors duration-base hover:text-fg"
      >
        <X className="h-5 w-5" strokeWidth={2} aria-hidden="true" />
      </button>
    </form>
  );
}
