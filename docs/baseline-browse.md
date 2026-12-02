# /browse performance: before and after the redesign

- **Before:** captured 2026-12-01 on branch `home-redesign`, before any /browse changes. The home page redesign was already in place.
- **After:** same day, after the new search bar, filter panel, toolbar and the performance step.

## Method (both runs)

- **Build:** `next build` (Next.js 14.2.35), then `next start -p 3100`, built in a separate copy of the project so the working folder's `.next` wasn't touched.
- **Data:** the live Neon database (46 approved listings).
- **Lighthouse:** 12.8.2 via CLI, **mobile** form factor, default simulated throttling (150 ms RTT, ~1.6 Mbps, 4× CPU slowdown), headless Chrome.
- **Runs:** `http://localhost:3100/browse` with no filters, 3 runs each. Compare medians: local scores move around a lot between runs (64–85 in the "after" set).

## Summary

| | Before (median) | After (median) | Change |
|---|---|---|---|
| **Performance** | 67 | **79** | +12 |
| **Accessibility** | 98 | **100** | +2 |
| Best Practices | 100 | 100 | — |
| SEO | 100 | 100 | — |
| Largest Contentful Paint | 4.0 s | 3.4 s | −0.6 s |
| Total Blocking Time | 910 ms | 430 ms | −480 ms |
| Cumulative Layout Shift | 0 | 0 | — |
| Speed Index | 2.1 s | 2.7 s | +0.6 s |
| **Total page weight** | 1,324 KiB | **402 KiB** | −70% |
| Images | 15 plain `<img>`, ~986 KB | 5 `next/image`, 59 KB | −94% |
| Server response (root doc) | 67–104 ms | 217–302 ms (median 142 ms measured directly) | slower, see below |
| First Load JS for `/browse` | 105 kB | 121 kB | +16 kB |

## Lighthouse runs (mobile)

### Before

| Run | Performance | Accessibility | Best Practices | SEO |
|---|---|---|---|---|
| 1 | 70 | 98 | 100 | 100 |
| 2 | 62 | 98 | 100 | 100 |
| 3 | 67 | 98 | 100 | 100 |
| **Median** | **67** | **98** | **100** | **100** |

| Metric | Run 1 | Run 2 | Run 3 (median) |
|---|---|---|---|
| First Contentful Paint | 2.2 s | 1.3 s | 1.2 s |
| Largest Contentful Paint | 3.8 s | 3.5 s | 4.0 s |
| Total Blocking Time | 590 ms | 2,160 ms | 910 ms |
| Cumulative Layout Shift | 0 | 0 | 0 |
| Speed Index | 3.7 s | 2.1 s | 2.1 s |
| Time to Interactive | 4.4 s | 4.3 s | 4.2 s |
| Server response (root doc) | 104 ms | 71 ms | 67 ms |
| Total page weight | 1,324 KiB | 1,324 KiB | 1,324 KiB |

### After

| Run | Performance | Accessibility | Best Practices | SEO |
|---|---|---|---|---|
| 1 | 79 | 100 | 100 | 100 |
| 2 | 85 | 100 | 100 | 100 |
| 3 | 64 | 100 | 100 | 100 |
| **Median** | **79** | **100** | **100** | **100** |

| Metric | Run 1 (median) | Run 2 | Run 3 |
|---|---|---|---|
| First Contentful Paint | 2.0 s | 1.3 s | 2.1 s |
| Largest Contentful Paint | 3.4 s | 2.4 s | 3.9 s |
| Total Blocking Time | 430 ms | 500 ms | 1,040 ms |
| Cumulative Layout Shift | 0 | 0 | 0 |
| Speed Index | 2.7 s | 2.1 s | 2.8 s |
| Time to Interactive | 4.1 s | 4.0 s | 4.1 s |
| Server response (root doc) | 217 ms | 266 ms | 302 ms |
| Total page weight | 402 KiB | 402 KiB | 402 KiB |

## What changed

### Images
- Cards use `next/image`, lazy-loaded and served at card size as AVIF/WebP. Only the first card's image loads eagerly.
- Image traffic dropped from about 986 KB to 59 KB.
- The largest element is now the subtitle text, not a full-size photo.

### Database work
- Filtering, sorting, counting and pagination all run in the database: one query for the page of results, one `COUNT` query for the total.
- Page size is 12 (`BROWSE_PAGE_SIZE`), with keyset pagination ("Load more") under every sort order.

### Indexes on `businesses`

| Index | Used for |
|---|---|
| `(status, city)` and `(status, mainCategoryId)` | grouped counts |
| `(status, createdAt)` | newest first |
| `(status, updatedAt)` | recently updated (new) |
| `(status, lower(trim(city)))` (new, raw SQL) | city filter |
| `(status, lower(businessName))` (new, raw SQL) | Name A–Z |
| GIN full-text index on `searchVector` (name + about + products/services) | keyword search |

All of these were confirmed with `EXPLAIN`.

### Lists, rendering and JavaScript
- **Lists:** the city and category lists (filters and chips) come from grouped count queries. They're cached for an hour and cleared whenever a listing is approved, rejected, edited or featured.
- **Server rendering:** the first page is rendered on the server and shows with JavaScript turned off. `generateMetadata` and the page share one set of queries per request (React `cache`).
- **JavaScript:** the filter form no longer receives every country, state, city and sub-category as props, which brought Total Blocking Time down. The new live filters, sheet and toolbar add 16 kB of JavaScript.

### SEO
- **Title per combination:** each filter combination gets its own title, e.g. "Financial Services in Surat | KBN", and its own description with the live count.
- **Canonical URLs:** these cover only category + city, in a fixed order. Sort, offer/photo toggles and old-style params point to that version.
- **noindex:** keyword-search pages and empty result pages are marked `noindex, follow`.

## Why server response is slower

- **What changed:** the per-filter title and description need the result count. Next.js 14 can't start sending the page until metadata resolves, so the first byte now waits for the database round trip to Neon.
- **Measured directly** (8 requests, not throttled): median 142 ms, or 160 ms with filters.
- **Options if it matters later:**
  - drop the count from the description
  - cache counts per filter combination for a few minutes

## Still flagged (after)

- **Total Blocking Time:** 430–1,040 ms on this machine. Most of it is React hydration of the filter/toolbar components and Next.js's own runtime.
- **Legacy JavaScript:** 11 KiB of Next.js polyfills.
- **Back/forward cache:** blocked for 3 reasons, partly the session-reading layout.
