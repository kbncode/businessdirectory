import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    // Class maps that live outside components (e.g. lib/category-style.tsx).
    "./lib/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        ink: "#000000",
        signalOrange: "#F06826",
        paper: "#FDFBF8",
        stone: "#6B6560",
        sand: "#EFE7DC",
        approvedGreen: "#3F7D58",
        rejectedRed: "#A6402E",

        // ---------- Design system tokens (see CLAUDE.md → "Design system") ----------
        // Values live as CSS variables in app/globals.css so opacity
        // modifiers (e.g. bg-primary/10) keep working.
        canvas: "rgb(var(--ds-canvas) / <alpha-value>)",
        surface: "rgb(var(--ds-surface) / <alpha-value>)",
        fg: "rgb(var(--ds-fg) / <alpha-value>)",
        muted: "rgb(var(--ds-muted) / <alpha-value>)",
        line: "rgb(var(--ds-line) / <alpha-value>)",
        primary: {
          DEFAULT: "rgb(var(--ds-primary) / <alpha-value>)",
          hover: "rgb(var(--ds-primary-hover) / <alpha-value>)",
          soft: "rgb(var(--ds-primary-soft) / <alpha-value>)",
        },
        highlight: "rgb(var(--ds-highlight) / <alpha-value>)",
        navy: "rgb(var(--ds-navy) / <alpha-value>)",
        social: {
          DEFAULT: "rgb(var(--ds-social) / <alpha-value>)",
          soft: "rgb(var(--ds-social-soft) / <alpha-value>)",
        },
        verified: {
          DEFAULT: "rgb(var(--ds-verified) / <alpha-value>)",
          soft: "rgb(var(--ds-verified-soft) / <alpha-value>)",
        },
        focus: "rgb(var(--ds-focus) / <alpha-value>)",
      },
      fontFamily: {
        display: ["var(--font-manrope)", "sans-serif"],
        body: ["var(--font-inter)", "sans-serif"],
        // Design system — only resolve inside an element that carries
        // designFontVariables from lib/fonts.ts.
        heading: ["var(--font-heading)", "system-ui", "sans-serif"],
        text: ["var(--font-text)", "system-ui", "sans-serif"],
      },
      borderRadius: {
        btn: "10px",
        card: "16px",
        "card-sm": "14px",
        panel: "24px",
        "panel-sm": "20px",
        chip: "999px",
      },
      maxWidth: {
        // Page content width from docs/home-v2.png (header, hero, sections).
        page: "1240px",
      },
      minHeight: {
        tap: "44px",
      },
      minWidth: {
        tap: "44px",
      },
      ringWidth: {
        3: "3px",
      },
      transitionDuration: {
        fast: "150ms",
        base: "200ms",
        slow: "250ms",
      },
    },
  },
  plugins: [],
};
export default config;
