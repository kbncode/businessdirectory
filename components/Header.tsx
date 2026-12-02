import type { CSSProperties } from "react";
import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { HeaderSearch } from "@/components/HeaderSearch";
import { HeaderNavLinks } from "@/components/header/HeaderNavLinks";
import { AccountMenu } from "@/components/header/AccountMenu";
import { MobileMenu } from "@/components/header/MobileMenu";
import { HeaderLogoutButton } from "@/components/header/HeaderLogoutButton";
import { HeaderGuestActions, DefaultGuestActions } from "@/components/header/HeaderGuestActions";
import { HeaderDashboardLink, MemberRegisterButton } from "@/components/header/MemberHeaderLinks";
import { getViewerSession } from "@/lib/auth";
import { getActiveHeaderMenuItems } from "@/lib/queries/header-menu";
import { mergeHeaderNav } from "@/lib/site-nav";
import { designFontVariables } from "@/lib/fonts";

// Site header (design system, see CLAUDE.md and docs/home-v2.png).
// ≥900px: logo, nav, search, Log in / account menu, Register button.
// <900px: logo, Register button, hamburger (nav, search and account live in
// the drop-down panel).
export async function Header() {
  const [session, adminMenuItems] = await Promise.all([getViewerSession(), getActiveHeaderMenuItems()]);
  const links = mergeHeaderNav(adminMenuItems);

  const user = session?.user
    ? {
        name: session.user.name?.trim() || session.user.email || "My account",
        email: session.user.email ?? null,
        imageUrl: session.user.image ?? null,
      }
    : null;

  return (
    <header
      data-ds
      className={`${designFontVariables} sticky top-0 z-50 border-b border-line bg-surface font-text text-fg`}
      // Read by the mobile menu panel to sit directly under the bar.
      style={{ "--header-h": "64px" } as CSSProperties}
    >
      <div className="mx-auto flex h-16 max-w-page items-center gap-3 px-4 min-[900px]:h-[72px] min-[900px]:gap-8">
        <Link href="/" className="focus-ring flex min-h-tap min-w-0 shrink items-center rounded-btn">
          <Image
            src="/kbn-logo.png"
            alt="KBN - Kadiya Business Networking, home"
            width={98}
            height={40}
            priority
            className="h-8 w-auto max-w-full min-[900px]:h-10"
          />
        </Link>

        <nav aria-label="Main" className="hidden min-[900px]:block">
          <HeaderNavLinks links={links} />
        </nav>

        <div className="ml-auto flex shrink-0 items-center gap-2 min-[900px]:gap-4">
          <div className="hidden min-[900px]:block">
            <HeaderSearch />
          </div>

          {user ? (
            <>
              <div className="hidden items-center gap-4 min-[900px]:flex">
                <HeaderDashboardLink />
                <AccountMenu
                  name={user.name}
                  email={user.email}
                  imageUrl={user.imageUrl}
                  logoutSlot={<HeaderLogoutButton />}
                />
              </div>
              <MemberRegisterButton />
            </>
          ) : (
            // Per-page actions (Sign up / Log in swap); reads the URL, so it
            // sits in Suspense with the default actions as the fallback.
            <Suspense fallback={<DefaultGuestActions />}>
              <HeaderGuestActions />
            </Suspense>
          )}

          <div className="min-[900px]:hidden">
            <MobileMenu links={links} user={user} logoutSlot={<HeaderLogoutButton />} />
          </div>
        </div>
      </div>
    </header>
  );
}
