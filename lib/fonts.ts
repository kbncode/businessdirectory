import { Poppins, Open_Sans } from "next/font/google";

// Design-system fonts (see CLAUDE.md → "Design system").
//
// next/font downloads these at build time and serves them from
// /_next/static/media, so they're self-hosted: the browser never calls
// Google. Only the weights below are shipped.
//
// They are NOT applied site-wide yet. A page opts in by adding
// `${headingFont.variable} ${bodyFont.variable}` to its root element, which
// defines the CSS variables that `font-heading` / `font-text` read. next/font
// only preloads these files on routes that import this module, so pages
// that haven't moved to the new design don't pay for them.

export const headingFont = Poppins({
  subsets: ["latin"],
  weight: ["600", "700"],
  display: "swap",
  variable: "--font-heading",
  // Main heading font: preloaded (<link rel="preload">) on pages that use it.
  preload: true,
});

export const bodyFont = Open_Sans({
  subsets: ["latin"],
  weight: ["400", "600", "700"],
  display: "swap",
  variable: "--font-text",
});

// Convenience: both variables, for a page root's className.
export const designFontVariables = `${headingFont.variable} ${bodyFont.variable}`;
