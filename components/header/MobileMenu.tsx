"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { LogIn, Menu, Search, UserPlus, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { isNavActive, type SiteNavLink } from "@/lib/site-nav";
import { ACCOUNT_LINKS, Avatar } from "@/components/header/AccountMenu";

interface MobileMenuProps {
  links: SiteNavLink[];
  user: { name: string; email?: string | null; imageUrl?: string | null } | null;
  logoutSlot: ReactNode;
}

const itemClasses =
  "focus-ring flex min-h-tap items-center gap-3 rounded-btn px-3 text-base font-semibold transition-colors duration-base";

// Hamburger + drop-down panel for screens below 900px. The panel sits
// under the header bar. It closes on navigation, Escape, or the close
// button, and returns focus to the hamburger.
export function MobileMenu({ links, user, logoutSlot }: MobileMenuProps) {
  const [open, setOpen] = useState(false);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const panelId = useId();
  const pathname = usePathname();

  useEffect(() => setOpen(false), [pathname]);

  useEffect(() => {
    if (!open) return;
    // First nav link, not the search box: focusing an input would pop up
    // the on-screen keyboard on phones.
    panelRef.current?.querySelector<HTMLElement>("nav a")?.focus();

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
        buttonRef.current?.focus();
      }
    }
    document.addEventListener("keydown", onKeyDown);
    // Stop the page behind from scrolling while the menu is open.
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [open]);

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-controls={panelId}
        aria-label={open ? "Close menu" : "Open menu"}
        className="focus-ring inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-btn border border-line bg-surface text-fg transition-colors duration-base hover:border-primary hover:text-primary"
      >
        {open ? (
          <X className="h-5 w-5" strokeWidth={2} aria-hidden="true" />
        ) : (
          <Menu className="h-5 w-5" strokeWidth={2} aria-hidden="true" />
        )}
      </button>

      {open && (
        <div className="fixed inset-x-0 bottom-0 top-[var(--header-h)] z-50 min-[900px]:hidden">
          <div className="absolute inset-0 bg-fg/40" onClick={() => setOpen(false)} aria-hidden="true" />
          <div
            id={panelId}
            ref={panelRef}
            className="relative max-h-full overflow-y-auto border-t border-line bg-surface px-4 pb-8 pt-4 shadow-lg"
          >
            <form action="/browse" method="GET" role="search" className="mb-4">
              <label htmlFor={`${panelId}-search`} className="sr-only">
                Search businesses
              </label>
              <div className="flex min-h-tap items-center gap-2 rounded-btn border border-line bg-canvas px-3 focus-within:border-primary">
                <Search className="h-4 w-4 shrink-0 text-muted" strokeWidth={2} aria-hidden="true" />
                <input
                  id={`${panelId}-search`}
                  type="search"
                  name="q"
                  placeholder="Search businesses, products, services"
                  className="min-h-tap w-full bg-transparent text-base text-fg placeholder:text-muted focus:outline-none"
                />
              </div>
            </form>

            <nav aria-label="Main">
              <ul className="flex flex-col gap-1">
                {links.map((link) => {
                  const active = isNavActive(link.href, pathname);
                  return (
                    <li key={link.key}>
                      <Link
                        href={link.href}
                        target={link.openInNewTab ? "_blank" : undefined}
                        rel={link.openInNewTab ? "noopener noreferrer" : undefined}
                        aria-current={active ? "page" : undefined}
                        onClick={() => setOpen(false)}
                        className={cn(
                          itemClasses,
                          active ? "bg-primary-soft text-primary-hover" : "text-fg hover:bg-primary-soft hover:text-primary-hover"
                        )}
                      >
                        {link.label}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </nav>

            <div className="mt-4 border-t border-line pt-4">
              {user ? (
                <>
                  <div className="mb-2 flex items-center gap-3 px-3">
                    <Avatar name={user.name} imageUrl={user.imageUrl} size={40} />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-fg">{user.name}</p>
                      {user.email && user.email !== user.name && (
                        <p className="truncate text-sm text-muted">{user.email}</p>
                      )}
                    </div>
                  </div>
                  <ul className="flex flex-col gap-1">
                    {ACCOUNT_LINKS.map((item) => (
                      <li key={item.href}>
                        <Link
                          href={item.href}
                          onClick={() => setOpen(false)}
                          className={cn(itemClasses, "text-fg hover:bg-primary-soft hover:text-primary-hover")}
                        >
                          <item.icon className="h-5 w-5 shrink-0" strokeWidth={2} aria-hidden="true" />
                          {item.label}
                        </Link>
                      </li>
                    ))}
                    <li>{logoutSlot}</li>
                  </ul>
                </>
              ) : (
                <ul className="flex flex-col gap-1">
                  <li>
                    <Link
                      href="/login"
                      onClick={() => setOpen(false)}
                      className={cn(itemClasses, "text-fg hover:bg-primary-soft hover:text-primary-hover")}
                    >
                      <LogIn className="h-5 w-5 shrink-0" strokeWidth={2} aria-hidden="true" />
                      Log in
                    </Link>
                  </li>
                  <li>
                    <Link
                      href="/signup"
                      onClick={() => setOpen(false)}
                      className={cn(itemClasses, "text-fg hover:bg-primary-soft hover:text-primary-hover")}
                    >
                      <UserPlus className="h-5 w-5 shrink-0" strokeWidth={2} aria-hidden="true" />
                      Create an account
                    </Link>
                  </li>
                </ul>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
