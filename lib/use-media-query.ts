"use client";

import { useEffect, useState } from "react";

// true while the media query matches. Starts false (server render and first
// client render agree), then follows the real value.
export function useMediaQuery(query: string): boolean {
  const [matches, setMatches] = useState(false);
  useEffect(() => {
    const mql = window.matchMedia(query);
    const update = () => setMatches(mql.matches);
    update();
    mql.addEventListener("change", update);
    return () => mql.removeEventListener("change", update);
  }, [query]);
  return matches;
}

// Phones: the business form switches pickers to full-screen / bottom sheets.
export const PHONE_QUERY = "(max-width: 639px)";
