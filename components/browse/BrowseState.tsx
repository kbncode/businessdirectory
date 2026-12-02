"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, useTransition } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { browseHref, parseBrowseParams, serializeBrowseParams, type BrowseParams } from "@/lib/browse-params";

export type BrowseView = "grid" | "list";

interface BrowseStateValue {
  // Current filters: the URL, or the newer value just chosen while the
  // server is still rendering it (so checkboxes respond instantly).
  params: BrowseParams;
  update: (change: (current: BrowseParams) => BrowseParams) => void;
  // True while new results are being fetched.
  isPending: boolean;
  view: BrowseView;
  setView: (view: BrowseView) => void;
}

const BrowseStateContext = createContext<BrowseStateValue | null>(null);

const VIEW_KEY = "kbn-browse-view";

// The URL is the single source of truth for /browse filters. Every change
// goes through update(): it rewrites the query string with router.replace
// (no new history entry per click, so Back isn't flooded), and the server
// page re-renders the results and count for the new URL.
export function BrowseStateProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const urlKey = searchParams.toString();
  const urlParams = useMemo(() => parseBrowseParams(new URLSearchParams(urlKey)), [urlKey]);

  const [optimistic, setOptimistic] = useState<BrowseParams | null>(null);
  const [isPending, startTransition] = useTransition();

  // Drop the optimistic value once the URL has caught up with it.
  useEffect(() => {
    setOptimistic((current) =>
      current && serializeBrowseParams(current) === serializeBrowseParams(urlParams) ? null : current
    );
  }, [urlParams]);

  const params = optimistic ?? urlParams;

  // Latest intended value, so two quick changes build on each other
  // instead of the second one overwriting the first.
  const latest = useRef(params);
  latest.current = params;

  const update = useCallback(
    (change: (current: BrowseParams) => BrowseParams) => {
      const next = change(latest.current);
      if (serializeBrowseParams(next) === serializeBrowseParams(latest.current)) return;
      latest.current = next;
      setOptimistic(next);
      startTransition(() => {
        router.replace(browseHref(next), { scroll: false });
      });
    },
    [router]
  );

  // Grid/list choice, remembered per browser. Storage can throw (private
  // mode, blocked storage), so every access is guarded.
  const [view, setViewState] = useState<BrowseView>("grid");
  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(VIEW_KEY);
      if (saved === "list" || saved === "grid") setViewState(saved);
    } catch {
      // ignore: falls back to grid
    }
  }, []);
  const setView = useCallback((next: BrowseView) => {
    setViewState(next);
    try {
      window.localStorage.setItem(VIEW_KEY, next);
    } catch {
      // ignore: the choice just isn't remembered
    }
  }, []);

  const value = useMemo(() => ({ params, update, isPending, view, setView }), [params, update, isPending, view, setView]);

  return <BrowseStateContext.Provider value={value}>{children}</BrowseStateContext.Provider>;
}

export function useBrowseState(): BrowseStateValue {
  const value = useContext(BrowseStateContext);
  if (!value) throw new Error("useBrowseState must be used inside <BrowseStateProvider>");
  return value;
}
