// Business form option types, shared by the server loader
// (lib/business-form-options.ts), the options API and the client form.
// Pure: no DB, no Node APIs.

export const MAX_SUB_CATEGORIES = 5;

export interface FormOption {
  id: string;
  label: string;
  // Deactivated in Master Data. Only ever sent for a listing's own saved
  // value, so an edit can keep it; never offered to new listings.
  inactive?: boolean;
}

export interface CountryOption extends FormOption {
  // Has active states: the form shows State and lists cities per state.
  // Otherwise State is hidden and cities are listed per country.
  hasStates: boolean;
}

export interface MainCategoryOption extends FormOption {
  // Same slug / colour / icon as the home + browse pages (lib/category-style.tsx).
  slug: string;
  color: string;
  icon: string;
}

// Lists that depend on a parent choice, fetched from /api/business-form-options.
export type DependentKind = "states" | "cities" | "sub-categories";

// Cache key for a dependent list. Cities are keyed by state, or by country
// when the country has no states.
export function dependentKey(kind: DependentKind, parentId: string, byCountry = false): string {
  return `${kind}:${byCountry ? "country:" : ""}${parentId}`;
}

export interface BusinessFormOptions {
  entities: FormOption[];
  types: FormOption[];
  mainCategories: MainCategoryOption[];
  countries: CountryOption[];
  // India's id, the default country for new listings (null if missing).
  defaultCountryId: string | null;
  // Dependent lists for the initial selection (keyed by dependentKey), so
  // the form renders preselected without a loading flash.
  preloaded: Record<string, FormOption[]>;
}
