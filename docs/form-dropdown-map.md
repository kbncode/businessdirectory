# Add/edit business form: dropdown data map

The business form (`RegisterForm`) is used for new listings (`/register` when logged in), owner edits (`/my-listings/[id]/edit`) and admin edits (`/admin/listings/[id]/edit`). Updated 2026-12-01: every dropdown now comes **only from admin Master Data**.

## How it works

- **Source:** the admin Master Data tables, nothing else. There are no hard-coded option lists in the front end.
  - Admins manage them at `/admin/master-data/*`.
  - Every form screen calls `getBusinessFormOptions()` in `lib/business-form-options.ts`.
- **Saved vs shown:** the form saves the record **id** and shows its **label**.
  - City also copies its name into `Business.city`, which search, browse filters and display still use.
- **Active and order:** each Master Data table has `isActive` and `displayOrder`, both editable in the admin.
  - The form offers **active records only**, sorted by display order, then name.
  - Existing records start active with order 0, so they sort by name.
- **Cascading lists:** sub-categories, states and cities load from `GET /api/business-form-options` when their parent changes. Each dependent field:
  - shows a loading state while its list loads, and a "Try again" link if loading fails;
  - is disabled, with a hint, until its parent is chosen (for example "Pick a state first to see its cities");
  - is cleared when its parent changes:
    - Country clears State, City and Area.
    - State clears City and Area.
    - Main category clears Sub-categories.
- **Editing:** the edit pages pass the saved values to the loader. The cascaded lists for those values (states, cities, sub-categories) arrive preloaded, so everything is preselected without a loading flash.
  - If a listing uses a record that was later **deactivated**, the record still shows, labelled "(no longer offered)". The listing keeps it, but it isn't offered for new choices.
- **Caching:** all Master Data is read in one cached query, `getFormMasterData()`.
  - The cache has no time limit and carries every Master Data tag (`lib/master-data-tags.ts`).
  - Every admin add, edit, delete or (de)activation revalidates its table's tag, so the form updates immediately.
- **Server checks:** `validateBusinessSubmission()` runs on create (`POST /api/businesses`) and on both edit routes (`lib/business-edit.ts`). It checks that every id:
  - exists;
  - is active, or is the listing's own saved value;
  - belongs to its parent.

  Anything else gets a field error, and the response is **400 "Please fix the highlighted fields."** The form shows each error under its field and focuses the first one.
- **Admin safety:**
  - A record used by listings can't be deleted. The admin table shows "Used by N listings" and the delete button is disabled; the API also refuses with a 409 and suggests deactivating.
  - Records that have child records (a country's states, a state's cities, a category's sub-categories) can't be deleted either.

## Map

| Field | Master Data table | Filtered by | Saved as | Shown | Server rejects |
|---|---|---|---|---|---|
| **Business entity** | Business Entities (`business_entities`) | — | id → `Business.entityId` | name | unknown or inactive id: "Choose a business entity from the list." |
| **Business type** | Business Types (`business_types`) | — | id → `Business.typeId` | name | "Choose a business type from the list." |
| **Main category** | Main Categories (`business_main_categories`), the same table as the home and browse pages, with the same slug, colour and icon | — | id → `Business.mainCategoryId` | name | "Choose a main category from the list." |
| **Sub-categories** | Sub-Categories (`business_sub_categories`) | selected main category | ids → join table `business_sub_category_map` (already existed, so no new table was needed). Multi-select, **max 5**. | name, with a "N of 5" counter; other boxes are disabled at 5 | must belong to the main category ("Choose sub-categories that belong to the selected main category."); more than 5: "Choose up to 5 sub-categories (N selected)." |
| **Country / region** | Countries (`countries`) | — | id → `Business.countryId`. **Defaults to India.** | name | "Choose a country from the list." |
| **State** | States (`states`) | selected country. **Hidden** when the country has no active states. | id → `Business.stateId` | name | must belong to the country ("Choose a state from the list for the selected country."). Required when the country has states. |
| **City** | Cities (`cities`) | selected state; or, when the country has no states, cities linked directly to the country (`cities.countryId`, `stateId` empty) | id → `Business.cityId`; name copied → `Business.city` | name | must belong to the state or country ("Choose a city from the list for the selected state/country."). **Required when the list has cities.** When it's empty, the form says "No cities are listed for this state/country yet. You can leave City empty." |
| **Area** | free text (no Master Data table) | — | text → `Business.area` | — | n/a (optional) |

## Look fields (added 2026-12-01)

| Table | Field | Values | Used by |
|---|---|---|---|
| Main Categories | `slug` | unique; lowercase letters, numbers, single hyphens. Generated from the name when left blank. Seeded with the slugs /browse already used, so links didn't change. | home grid links and /browse (`?category=<slug>`), form options |
| Main Categories | `icon` | key from `CATEGORY_ICONS` (searchable Lucide icon picker); empty = automatic from the name | home grid, /browse, form options |
| Main Categories | `color` | key from `CATEGORY_COLORS` (swatches from the category palette only); empty = automatic | home grid, /browse filter dots, form options |
| Main Categories | `displayOrder`, `isActive` | see above | home grid (active only), /browse (display order first; inactive only while it still has listings), form |
| Cities | `icon` | key from `CATEGORY_ICONS`; empty = none | home "Browse by city" card when no landmark image is uploaded (image, then icon, then map pin) |
| Cities | `displayOrder`, `isActive` | see above | form; inactive cities are hidden on the home page and in the /browse city filter |

Seeded icon and colour: Financial = indian-rupee/orange, IT = monitor/indigo, Manufacturing = factory/stone, Healthcare = heart-pulse/rose, Construction = building/amber, Education = graduation-cap/sky, Energy = zap/yellow, Environmental = globe/emerald, Government = landmark/slate, Hospitality = plane/pink, Import & Export = package/teal, Professional = briefcase/purple, Retail = shopping-bag/orange, Agriculture = sprout/lime. The other 6 categories got the values they already showed: Media = clapperboard/fuchsia, Non-Profit = hand-heart/red, Personal = scissors/violet, Sports = trophy/lime, Telecom = radio/cyan, Transport = truck/blue. Migration: `20261201150000_category_slug_city_icon`.

## Migration (applied 2026-12-01, with approval)

`prisma/migrations/20261201140000_master_data_active_order_city_ids`:

- Added `isActive` and `displayOrder` to all 7 Master Data tables.
- Added `cities.countryId`, backfilled from each city's state. `cities.stateId` is now optional, so a country without states can have cities.
  - In the admin, a city's parent can be a state, or a country that has no states.
- Added `businesses.cityId` (foreign key), backfilled by matching the old free-text city within the listing's state.
  - **Unmatched values before running: none.** All 46 listings matched exactly one city, and all 46 now have a `cityId`.
- It was dry-run in a rolled-back transaction first, then applied and re-checked.

## Known items

- **11 existing listings have more than 5 sub-categories** (up to 10). They were kept as they are, on request. The max of 5 applies when they are next edited: the form asks to untick down to 5.
- **No cities yet** for 17 countries and 8 Indian states (Delhi (NCT), Chandigarh, Puducherry, Jammu and Kashmir, Ladakh, Andaman and Nicobar Islands, Lakshadweep, Dadra and Nagar Haveli and Daman and Diu). City is optional there until an admin adds cities.
- **Countries** still mixes regions with countries ("Africa", "North America", "Other Europe", …), left as-is on request.
- **Browse and home filters** still list all Master Data records, including inactive ones; only the business form hides them.
