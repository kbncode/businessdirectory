"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronDown, LayoutDashboard, List } from "lucide-react";
import { cn } from "@/lib/utils";

export const ACCOUNT_LINKS = [
  { label: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
  { label: "My listings", href: "/my-listings", icon: List },
] as const;

export function initialsFor(name: string): string {
  const parts = name.trim().split(/[\s@._-]+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 1).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
}

export function Avatar({ name, imageUrl, size = 36 }: { name: string; imageUrl?: string | null; size?: number }) {
  return (
    <span
      className="inline-flex shrink-0 items-center justify-center overflow-hidden rounded-chip bg-primary-soft font-heading text-sm font-semibold text-primary-hover ring-1 ring-line"
      style={{ width: size, height: size }}
      aria-hidden="true"
    >
      {imageUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={imageUrl} alt="" className="h-full w-full object-cover" />
      ) : (
        initialsFor(name)
      )}
    </span>
  );
}

// Desktop account dropdown (≥900px). A disclosure (button + list of links),
// not an ARIA menu: Tab moves through the items, Escape or a click outside
// closes it and focus returns to the trigger.
export function AccountMenu({
  name,
  email,
  imageUrl,
  logoutSlot,
}: {
  name: string;
  email?: string | null;
  imageUrl?: string | null;
  logoutSlot: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const panelId = useId();
  const pathname = usePathname();

  // Close after navigating.
  useEffect(() => setOpen(false), [pathname]);

  useEffect(() => {
    if (!open) return;
    function onPointerDown(event: PointerEvent) {
      if (!containerRef.current?.contains(event.target as Node)) setOpen(false);
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
        buttonRef.current?.focus();
      }
    }
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  return (
    <div ref={containerRef} className="relative">
      <button
        ref={buttonRef}
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-controls={panelId}
        className="focus-ring inline-flex min-h-tap items-center gap-2 rounded-chip py-1 pl-1 pr-2 text-fg transition-colors duration-base hover:bg-primary-soft"
      >
        <Avatar name={name} imageUrl={imageUrl} />
        {/* First name only, so long names don't push the nav; the full name
            is in the panel. The accessible name keeps the full name. */}
        <span className="hidden max-w-[120px] truncate text-sm font-semibold min-[1100px]:block" aria-hidden="true">
          {name.split(/[\s@]/)[0]}
        </span>
        <span className="sr-only">Account menu for {name}</span>
        <ChevronDown
          className={cn("h-4 w-4 text-muted transition-transform duration-base", open && "rotate-180")}
          strokeWidth={2}
          aria-hidden="true"
        />
      </button>

      <div
        id={panelId}
        hidden={!open}
        className="absolute right-0 top-full z-50 mt-2 w-64 rounded-card border border-line bg-surface p-2 shadow-lg"
      >
        <div className="border-b border-line px-3 pb-3 pt-2">
          <p className="truncate text-sm font-semibold text-fg">{name}</p>
          {email && email !== name && <p className="truncate text-sm text-muted">{email}</p>}
        </div>
        <ul className="py-1">
          {ACCOUNT_LINKS.map((item) => (
            <li key={item.href}>
              <Link
                href={item.href}
                className="focus-ring flex min-h-tap items-center gap-3 rounded-btn px-3 text-sm font-semibold text-fg transition-colors duration-base hover:bg-primary-soft hover:text-primary-hover"
              >
                <item.icon className="h-4 w-4 shrink-0" strokeWidth={2} aria-hidden="true" />
                {item.label}
              </Link>
            </li>
          ))}
        </ul>
        <div className="border-t border-line pt-1">{logoutSlot}</div>
      </div>
    </div>
  );
}
