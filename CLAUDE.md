# KBN Business Directory

Next.js 14 (App Router) + TypeScript, Tailwind CSS 3, Prisma 5 on Postgres (Neon), images on Vercel Blob (resized to WebP with `sharp`). See README.md for setup.

## Design system

Applies to the redesigned pages (starting with the home page, reference `docs/home-v2.png`). Older pages still use the legacy tokens (`paper`, `ink`, `stone`, `sand`, `signalOrange`, `font-display`, `font-body`). Don't mix the two sets on one element, and don't migrate a page unless asked.

### Hard rules

- **Never modify the footer** (`components/Footer.tsx`) or its styles, including global CSS that would change how it looks.
- **Wording:** always "Register your business". Never "List your business".
- **Icons:** Lucide (`lucide-react`) only. Never emoji, never a second icon library.
- **Text contrast ≥ 4.5:1.** Check any new color pairing before using it.
- **Touch targets:** every button and link is at least 44px tall (`min-h-tap`).
- **Focus:** every interactive element shows a visible focus ring: `focus-ring` class (3px `#F59E0B` outline, 2px offset, on `:focus-visible`).
- **Motion:** hover/state transitions 150–250ms (`duration-fast` / `duration-base` / `duration-slow`). Respect `prefers-reduced-motion`: put `data-ds` on the page root (global rule cuts motion inside it) and use `motion-reduce:` variants for anything extra.

### Where tokens live

- Colors: CSS variables (`--ds-*`) in `app/globals.css`, exposed as Tailwind colors in `tailwind.config.ts`.
- Fonts: `lib/fonts.ts`.
- Radius, tap size, ring width, durations: `tailwind.config.ts`.

### Fonts

Self-hosted via `next/font` (downloaded at build time, served from `/_next/static/media`), `font-display: swap`, Latin subset, only these weights:

| Use | Font | Weights | Tailwind |
|---|---|---|---|
| Headings | Poppins | 600, 700 | `font-heading` |
| Body | Open Sans | 400, 600, 700 | `font-text` |

The fonts aren't global yet. A redesigned page opts in on its root element:

```tsx
import { designFontVariables } from "@/lib/fonts";

<div data-ds className={`${designFontVariables} bg-canvas font-text text-fg`}>…</div>
```

Don't add other weights or families.

### Colors

| Token | Hex | Tailwind | Use |
|---|---|---|---|
| background | `#FBF8F3` | `canvas` | page background |
| surface | `#FFFFFF` | `surface` | cards, panels, inputs |
| text | `#1C1917` | `fg` | body and heading text |
| muted text | `#6B635B` | `muted` | secondary text, meta lines |
| border | `#EAE3D9` | `line` | card and input borders, dividers |
| primary | `#C2410C` | `primary` | primary buttons, links, accents |
| primary-hover | `#9A3412` | `primary-hover` | hover/active of primary |
| primary-soft | `#FFF6EE` | `primary-soft` | tinted backgrounds (business activities, icon chips) |
| highlight | `#FDBA74` | `highlight` | decorative accents; text only on navy |
| navy | `#1F2A44` | `navy` | dark panels and CTA band |
| social-blue | `#1F4E8C` | `social` | social activities text/icons |
| social-blue soft | `#F0F6FF` | `social-soft` | social activities background |
| verified | `#166534` | `verified` | verified badge text |
| verified soft | `#DCFCE7` | `verified-soft` | verified badge background |
| focus | `#F59E0B` | `focus` | focus ring only |

Opacity modifiers work (`bg-primary/10`).

Measured contrast:

| Pairing | Ratio | OK for text? |
|---|---|---|
| `fg` on `canvas` | 16.5 | yes |
| `muted` on `canvas` / `surface` / `primary-soft` | 5.6 / 5.9 / 5.5 | yes |
| `primary` on `surface` / `canvas` / `primary-soft` | 5.2 / 4.9 / 4.9 | yes |
| white on `primary` / `primary-hover` | 5.2 / 7.3 | yes |
| white on `navy` | 14.3 | yes |
| `highlight` on `navy` | 8.5 | yes |
| `social` on `social-soft` | 7.7 | yes |
| `verified` on `verified-soft` | 6.5 | yes |
| `highlight` on `canvas` | 1.6 | **no** (decorative only) |

The focus ring (`#F59E0B`) is about 2.0:1 against `canvas`/`surface`, below the 3:1 that WCAG asks of focus indicators. Keep the 2px offset so it sits on the page background, and consider pairing it with a dark inner edge if an accessibility audit flags it.

### Radius

| Use | Value | Tailwind |
|---|---|---|
| Buttons, inputs | 10px | `rounded-btn` |
| Cards | 16px (14px for small cards) | `rounded-card` / `rounded-card-sm` |
| Large panels | 24px (20px for smaller) | `rounded-panel` / `rounded-panel-sm` |
| Chips, pills, badges | 999px | `rounded-chip` |

### Spacing

Use only this scale: **4, 8, 12, 16, 24, 32, 48, 64, 80 px**, which is Tailwind steps `1, 2, 3, 4, 6, 8, 12, 16, 20` (for `p-`, `m-`, `gap-`, `space-` and so on). Avoid other steps (`5`, `7`, `10`, `14`, arbitrary values) in redesigned components.

### Layout

- Page content width: `max-w-page` (1240px) + `px-4` gutter. The header, hero and home sections use it. The search panel is narrower (1040px) on purpose.

### Category and city icons, colours, slugs

- `lib/category-style.tsx` is the only place category icons and colours come from: `resolveCategoryStyle(category)`. City icons resolve with `iconForKey(city.icon)`.
- Admins set them in Master Data with the icon and colour pickers:
  - main categories (`BusinessMainCategory.icon` / `.color` / `.slug`) in `/admin/master-data/business-main-categories`;
  - cities (`City.icon`) in `/admin/master-data/cities`.
- Only keys from `CATEGORY_ICONS` / `CATEGORY_COLORS` are accepted. A null category icon or colour falls back to the keyword map, which also holds shorter display labels for long names.
- To offer a new icon or colour, add it to those maps; it then shows up in the pickers. Never render a Lucide icon from an arbitrary stored string.
- Category links use the stored slug (`/browse?category=<slug>`). Changing a slug breaks old links to it.
- Main categories' `displayOrder` / `isActive` drive the home grid, `/browse` and the business form. Inactive categories stay on `/browse` while they still have approved listings.

### Home page data caching

- Every home page query is cached with a tag from `lib/home-cache.ts` (`hero`, `listings`, `offers`, `events`; activities use `home-activities`).
- Any new route or action that changes that data must call `revalidateHome("<part>")` after it succeeds, or the home page stays stale until the time-based fallback runs.
- Remember that `unstable_cache` returns `Date` fields as ISO strings.

### Database notes

- Some indexes on `businesses` exist only in raw SQL migrations because Prisma's schema can't express them: the `searchVector` GIN index, `(status, lower(trim(city)))` and `(status, lower(businessName))`. They're listed in a comment on the `Business` model. If `prisma migrate dev` ever generates `DROP INDEX` for them, delete those lines from the migration.
- `.env` / `.env.local` point at the live Neon database that production also uses. Only apply migrations there with the owner's approval, never pass it as a shadow database, and never run session settings (`SET …`) through the pooled connection.

### Building blocks

- Primary button: `inline-flex min-h-tap items-center justify-center gap-2 rounded-btn bg-primary px-6 font-text font-semibold text-white transition-colors duration-base hover:bg-primary-hover focus-ring`
- Secondary button: same shape, `border border-line bg-surface text-fg hover:border-primary hover:text-primary`
- Card: `rounded-card border border-line bg-surface`
- Chip: `inline-flex min-h-tap items-center rounded-chip border border-line bg-surface px-4`
- Verified badge: `rounded-chip bg-verified-soft text-verified` + Lucide `BadgeCheck`
