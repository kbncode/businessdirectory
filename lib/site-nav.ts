// Primary site navigation for the public header (see docs/home-v2.png).
//
// The five core links are fixed in code so the header always matches the
// design. Anything else an admin adds in /admin/header-menu is appended
// after them (see mergeHeaderNav), so the menu manager keeps working for
// extra pages. Admin items pointing at one of these routes, and CTA items,
// are skipped: the header has its own fixed "Register your business" button.

export interface SiteNavLink {
  key: string;
  label: string;
  href: string;
  external?: boolean;
  openInNewTab?: boolean;
}

export const PRIMARY_NAV: SiteNavLink[] = [
  { key: "browse", label: "Browse", href: "/browse" },
  // No standalone offers page yet. Points at the home page's offers section.
  { key: "offers", label: "Offers", href: "/#offers" },
  { key: "gallery", label: "Gallery", href: "/gallery" },
  // /about is a "Coming soon" stub; the real CMS page lives at /about-us.
  { key: "about", label: "About", href: "/about-us" },
  { key: "contact", label: "Contact", href: "/contact" },
];

export const REGISTER_HREF = "/register";

interface AdminMenuItem {
  id: string;
  label: string;
  href: string;
  linkType: string;
  openInNewTab: boolean;
  isCta: boolean;
}

// Routes already covered by PRIMARY_NAV (including the /about stub) or by
// the Register button, so admin duplicates of them aren't shown twice.
const COVERED_HREFS = new Set(["/browse", "/gallery", "/about", "/about-us", "/contact", REGISTER_HREF]);

export function mergeHeaderNav(adminItems: AdminMenuItem[]): SiteNavLink[] {
  const extras = adminItems
    .filter((item) => !item.isCta && !COVERED_HREFS.has(item.href))
    .map((item) => {
      const external = item.linkType === "EXTERNAL";
      return {
        key: item.id,
        label: item.label,
        href: item.href,
        external,
        openInNewTab: external && item.openInNewTab,
      };
    });
  return [...PRIMARY_NAV, ...extras];
}

// "/#offers" is active only on the home page with that hash, which the
// server can't see, so in-page anchors never show as the current page.
export function isNavActive(href: string, pathname: string): boolean {
  if (href.includes("#")) return false;
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}
