"use client";

import { useEffect, useId, useRef, type ReactNode, type RefObject } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";
import { designFontVariables } from "@/lib/fonts";

// Modal sheet for phones: "full" covers the screen (pickers with a search
// box), "bottom" slides up from the bottom edge. A real dialog: focus moves
// into it, Tab stays inside, Escape or the close button closes it, and focus
// returns to the element that opened it. The page behind doesn't scroll.
export function Sheet({
  id,
  open,
  onClose,
  title,
  variant = "full",
  initialFocusRef,
  children,
  footer,
}: {
  // id of the dialog element (for aria-controls on the opener).
  id?: string;
  open: boolean;
  onClose: () => void;
  title: string;
  // "center": a centred dialog on any screen size (e.g. the image cropper).
  variant?: "full" | "bottom" | "center";
  initialFocusRef?: RefObject<HTMLElement>;
  children: ReactNode;
  footer?: ReactNode;
}) {
  const titleId = useId();
  const panelRef = useRef<HTMLDivElement>(null);
  const returnTo = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!open) return;
    returnTo.current = document.activeElement as HTMLElement | null;
    const html = document.documentElement;
    const previousOverflow = html.style.overflow;
    html.style.overflow = "hidden";
    // Focus after paint so the on-screen keyboard opens for a search box.
    const t = window.setTimeout(() => (initialFocusRef?.current ?? panelRef.current)?.focus(), 30);

    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
        return;
      }
      if (e.key !== "Tab" || !panelRef.current) return;
      const focusables = panelRef.current.querySelectorAll<HTMLElement>(
        'button:not([disabled]), input:not([disabled]), [href], [tabindex]:not([tabindex="-1"])'
      );
      if (focusables.length === 0) return;
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }
    document.addEventListener("keydown", onKeyDown);
    return () => {
      window.clearTimeout(t);
      document.removeEventListener("keydown", onKeyDown);
      html.style.overflow = previousOverflow;
      returnTo.current?.focus({ preventScroll: true });
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  if (!open || typeof document === "undefined") return null;

  return createPortal(
    <div data-ds className={`${designFontVariables} fixed inset-0 z-[60] font-text text-fg`}>
      {variant !== "full" && <div className="absolute inset-0 bg-fg/50" onClick={onClose} aria-hidden="true" />}
      <div
        ref={panelRef}
        id={id}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className={cn(
          "absolute flex flex-col bg-surface focus:outline-none",
          variant === "full"
            ? "inset-0 h-[100dvh]"
            : variant === "center"
              ? "left-1/2 top-1/2 max-h-[92dvh] w-[calc(100%-32px)] max-w-[600px] -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-[18px] shadow-[0_16px_48px_rgba(28,25,23,0.3)]"
              : "inset-x-0 bottom-0 max-h-[85dvh] rounded-t-[18px] shadow-[0_-8px_32px_rgba(28,25,23,0.25)]"
        )}
      >
        <div className="flex shrink-0 items-center justify-between gap-3 border-b border-line px-4 py-2">
          <h2 id={titleId} className="font-heading text-lg font-semibold text-fg">
            {title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="focus-ring inline-flex h-11 w-11 items-center justify-center rounded-btn text-muted transition-colors duration-fast hover:text-fg"
          >
            <X className="h-5 w-5" strokeWidth={2} aria-hidden="true" />
          </button>
        </div>
        <div className="flex min-h-0 flex-1 flex-col">{children}</div>
        {footer && (
          <div className="shrink-0 border-t border-line px-4 pt-3 pb-[max(12px,env(safe-area-inset-bottom))]">{footer}</div>
        )}
        {!footer && <div className="shrink-0 pb-[env(safe-area-inset-bottom)]" />}
      </div>
    </div>,
    document.body
  );
}
