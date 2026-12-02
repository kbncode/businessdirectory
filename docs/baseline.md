# Home page performance: before and after the redesign

- **Before:** captured 2026-12-01 on branch `home-redesign` (from `main` @ `383319e`), before any home page changes.
- **After:** captured 2026-12-01 on the same branch, after the redesign and the optimisation step.

Both runs used the same machine, the same live Neon database and the same method.

## Method (both runs)

- **Build:** `next build` (Next.js 14.2.35), then `next start -p 3100`. The "after" build ran in a separate copy of the project so the working folder's `.next` wasn't touched.
- **Lighthouse:** 12.8.2 via CLI, **mobile** form factor, default simulated throttling (150 ms RTT, ~1.6 Mbps, 4× CPU slowdown), headless Chrome.
- **Runs:** `http://localhost:3100/`, 3 runs each. Compare medians: local scores move around a lot between runs.

## Summary

| | Before (median) | After (median) | Change |
|---|---|---|---|
| **Performance** | 72 | **85** | +13 |
| **Accessibility** | 96 | **100** | +4 |
| Best Practices | 100 | 100 | — |
| SEO | 100 | 100 | — |
| Largest Contentful Paint | 4.0 s | 3.4 s | −0.6 s |
| Total Blocking Time | 370 ms | 270 ms | −100 ms |
| Cumulative Layout Shift | 0.128 | **0** | fixed |
| Speed Index | 3.9 s | 2.1 s | −1.8 s |
| Server response (root doc) | 920 ms | 90 ms | −90% |
| First Load JS for `/` | 127 kB | 106 kB | −21 kB |

**These aren't strictly like-for-like:**
- **Before:** the largest element was the hero carousel image.
- **After:** the only hero image in the database is set to inactive, so the hero uses its solid-colour fallback and the largest element is the H1 text. With an active hero image, the image becomes the largest element again. It's preloaded and served as AVIF at about 23 KB on a phone (measured during the hero step), against about 103 KB before.

## Build size: `/`

| | Size | First Load JS |
|---|---|---|
| Before | 4.85 kB | 127 kB |
| After | 2.48 kB | 106 kB |
| Shared by all routes | — | 89.8 kB (unchanged) |

## Lighthouse runs (mobile)

### Before

| Run | Performance | Accessibility | Best Practices | SEO |
|---|---|---|---|---|
| 1 (cold) | 53 | 96 | 100 | 100 |
| 2 | 72 | 96 | 100 | 100 |
| 3 | 77 | 96 | 100 | 100 |
| **Median** | **72** | **96** | **100** | **100** |

| Metric | Run 1 | Run 2 (median) | Run 3 |
|---|---|---|---|
| First Contentful Paint | 1.8 s | 1.6 s | 1.6 s |
| Largest Contentful Paint | 3.5 s | 4.0 s | 3.5 s |
| Total Blocking Time | 2,120 ms | 370 ms | 540 ms |
| Cumulative Layout Shift | 0.128 | 0.128 | 0 |
| Speed Index | 5.4 s | 3.9 s | 2.5 s |
| Time to Interactive | 4.4 s | 4.0 s | 3.6 s |
| Server response (root doc) | 1,340 ms | 920 ms | 660 ms |

### After

| Run | Performance | Accessibility | Best Practices | SEO |
|---|---|---|---|---|
| 1 (cold) | 67 | 100 | 100 | 100 |
| 2 | 90 | 100 | 100 | 100 |
| 3 | 85 | 100 | 100 | 100 |
| **Median** | **85** | **100** | **100** | **100** |

| Metric | Run 1 | Run 2 | Run 3 (median) |
|---|---|---|---|
| First Contentful Paint | 2.4 s | 2.0 s | 2.0 s |
| Largest Contentful Paint | 4.4 s | 3.4 s | 3.4 s |
| Total Blocking Time | 490 ms | 90 ms | 270 ms |
| Cumulative Layout Shift | 0 | 0 | 0 |
| Speed Index | 4.4 s | 2.1 s | 2.1 s |
| Time to Interactive | 4.7 s | 3.6 s | 3.7 s |
| Server response (root doc) | 164 ms | 90 ms | 73 ms |

## What changed

### Images
- The hero uses `next/image`: preloaded with high fetch priority, `sizes="100vw"`, served as AVIF/WebP. About 23 KB on a phone and 67 KB at 1920px, against about 103 KB before.
- Listing photos are lazy-loaded through `next/image` inside a fixed 16:10 frame, so there's no layout shift. Event photos are lazy-loaded in a fixed 4:3 frame.

### Layout shift
- The install-app banner used to appear above the header after load and push the page down. It's now a floating card.
- The hero reserves its height before the image loads.

### Fonts
- **Design fonts:** self-hosted via `next/font`, Latin only. Poppins 600/700 is preloaded as the heading font; Open Sans 400/600/700 is the body font.
- **Legacy fonts:** Manrope and Inter (older pages, footer) are no longer preloaded. They still load when used.

### Data and caching
- All home queries run in parallel. Each one is cached and tagged (`lib/home-cache.ts`), and every admin or owner change to the hero, listings, offers, events or activities clears its tag. Time-based fallbacks cover date-driven changes: featured windows every 15 min, offers every 10 min, events hourly.
- Full static/ISR caching of the page isn't possible yet. The root layout reads the session (header login state), which makes every route dynamic. Data caching gets most of the gain: server response is about 90 ms.

### Database
- New indexes `businesses(status, city)` and `businesses(status, mainCategoryId)` for the approved-listing counts.

### JavaScript
- Removed unused components: `HeroCarousel`, `CategoryTile`, `CityTile`, `PromotionOfferCard`, `category-icons`. JavaScript for `/` dropped from 127 kB to 106 kB.

### Accessibility
- Contrast fixes (bottom tab bar, orange links).
- All text at least 14px and all tap targets at least 44px on redesigned parts.
- City links have accessible names that contain their visible text.

## Still flagged (after)

- **Render-blocking CSS:** about 670 ms estimated, 2 small files of 12 KB in total. Inlining critical CSS would need an extra build dependency.
- **Legacy JavaScript:** 11 KiB of Next.js's own polyfills.
- **Back/forward cache:** blocked for 3 reasons, partly the session-reading layout.
- **Short cache lifetime:** 10 static resources. That's local `next start` behaviour; Vercel serves these with long cache headers.
