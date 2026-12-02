// The one backend source for every choice field in the business form
// (create, owner edit, admin edit), for the dependent-list API
// (/api/business-form-options) and for the server checks that reject
// anything else. Built only from the admin Master Data tables, cached, and
// cleared by tag whenever an admin changes a record (lib/master-data-tags.ts).

import { unstable_cache } from "next/cache";
import { prisma } from "@/lib/prisma";
import { resolveCategoryStyle } from "@/lib/category-style";
import { cityKey } from "@/lib/queries/city-counts";
import { ALL_MASTER_DATA_TAGS } from "@/lib/master-data-tags";
import {
  dependentKey,
  type BusinessFormOptions,
  type DependentKind,
  type FormOption,
} from "@/lib/business-form-shared";
import {
  toWebsiteUrl,
  validateBusinessForm,
  type BusinessFormErrors,
  type BusinessFormValues,
} from "@/lib/business-form-validation";

const DEFAULT_COUNTRY_NAME = "India";

const FLAGS = { id: true, name: true, isActive: true, displayOrder: true } as const;
const ORDER = [{ displayOrder: "asc" as const }, { name: "asc" as const }];

// Every Master Data record (active and inactive), in display order. Small
// tables (a few hundred rows in all), so one cached read serves everything.
export const getFormMasterData = unstable_cache(
  async () => {
    const [entities, types, mainCategories, subCategories, countries, states, cities] = await Promise.all([
      prisma.businessEntity.findMany({ select: FLAGS, orderBy: ORDER }),
      prisma.businessType.findMany({ select: FLAGS, orderBy: ORDER }),
      prisma.businessMainCategory.findMany({ select: { ...FLAGS, slug: true, icon: true, color: true }, orderBy: ORDER }),
      prisma.businessSubCategory.findMany({ select: { ...FLAGS, mainCategoryId: true }, orderBy: ORDER }),
      prisma.country.findMany({ select: FLAGS, orderBy: ORDER }),
      prisma.state.findMany({ select: { ...FLAGS, countryId: true }, orderBy: ORDER }),
      prisma.city.findMany({ select: { ...FLAGS, countryId: true, stateId: true, icon: true }, orderBy: ORDER }),
    ]);
    return { entities, types, mainCategories, subCategories, countries, states, cities };
  },
  ["business-form-master-data-v2"],
  { tags: ALL_MASTER_DATA_TAGS }
);

export interface CityLook {
  isActive: boolean;
  icon: string | null;
}

// Master Data city settings by lower-cased name (the key the home page and
// /browse use for listing counts, see cityKey in lib/queries/city-counts.ts).
// A name shared by several cities is active if any of them is; the icon
// comes from the first active one that has one.
export async function getCityLookByKey(): Promise<Map<string, CityLook>> {
  const { cities } = await getFormMasterData();
  const looks = new Map<string, CityLook>();
  for (const c of cities) {
    const key = cityKey(c.name);
    const prev = looks.get(key);
    if (!prev) {
      looks.set(key, { isActive: c.isActive, icon: c.isActive ? c.icon : null });
    } else if (c.isActive) {
      looks.set(key, { isActive: true, icon: prev.icon ?? c.icon });
    }
  }
  return looks;
}

type MasterData = Awaited<ReturnType<typeof getFormMasterData>>;
type Rec = { id: string; name: string; isActive: boolean };

// Active records, plus any inactive one the listing already uses (`keep`),
// so editing an older listing never silently drops its saved value.
function offered<T extends Rec>(rows: T[], keep: ReadonlySet<string>): T[] {
  return rows.filter((r) => r.isActive || keep.has(r.id));
}

function toOption(r: Rec): FormOption {
  return r.isActive ? { id: r.id, label: r.name } : { id: r.id, label: `${r.name} (no longer offered)`, inactive: true };
}

function dependentRows(master: MasterData, kind: DependentKind, parentId: string, byCountry: boolean, keep: ReadonlySet<string>) {
  switch (kind) {
    case "states":
      return offered(master.states.filter((s) => s.countryId === parentId), keep);
    case "cities":
      return offered(
        master.cities.filter((c) => (byCountry ? c.countryId === parentId && c.stateId === null : c.stateId === parentId)),
        keep
      );
    case "sub-categories":
      return offered(master.subCategories.filter((s) => s.mainCategoryId === parentId), keep);
  }
}

export function countryHasStates(master: MasterData, countryId: string, keep: ReadonlySet<string> = new Set()) {
  return dependentRows(master, "states", countryId, false, keep).length > 0;
}

// For the API: one dependent list (active records only).
export async function getDependentOptions(kind: DependentKind, parentId: string, byCountry: boolean): Promise<FormOption[]> {
  const master = await getFormMasterData();
  return dependentRows(master, kind, parentId, byCountry, new Set()).map(toOption);
}

type SavedChoices = Pick<
  BusinessFormValues,
  "entityId" | "typeId" | "mainCategoryId" | "subCategoryIds" | "countryId" | "stateId" | "cityId"
>;

function keepSet(saved?: Partial<SavedChoices>): Set<string> {
  if (!saved) return new Set();
  return new Set(
    [saved.entityId, saved.typeId, saved.mainCategoryId, saved.countryId, saved.stateId, saved.cityId, ...(saved.subCategoryIds ?? [])].filter(
      (id): id is string => Boolean(id)
    )
  );
}

// Options for the form. `saved` = the listing's current values when editing:
// their dependent lists are preloaded and inactive saved values kept.
export async function getBusinessFormOptions(saved?: Partial<SavedChoices>): Promise<BusinessFormOptions> {
  const master = await getFormMasterData();
  const keep = keepSet(saved);
  const defaultCountryId = master.countries.find((c) => c.name === DEFAULT_COUNTRY_NAME && c.isActive)?.id ?? null;

  const preloaded: Record<string, FormOption[]> = {};
  const preload = (kind: DependentKind, parentId: string, byCountry = false) => {
    preloaded[dependentKey(kind, parentId, byCountry)] = dependentRows(master, kind, parentId, byCountry, keep).map(toOption);
  };
  const countryId = saved ? saved.countryId : defaultCountryId;
  if (countryId) {
    if (countryHasStates(master, countryId, keep)) preload("states", countryId);
    else preload("cities", countryId, true);
  }
  if (saved?.stateId) preload("cities", saved.stateId);
  if (saved?.mainCategoryId) preload("sub-categories", saved.mainCategoryId);

  return {
    entities: offered(master.entities, keep).map(toOption),
    types: offered(master.types, keep).map(toOption),
    mainCategories: offered(master.mainCategories, keep).map((c) => {
      const style = resolveCategoryStyle(c);
      return { ...toOption(c), slug: c.slug, color: style.colorKey, icon: style.iconKey };
    }),
    countries: offered(master.countries, keep).map((c) => ({ ...toOption(c), hasStates: countryHasStates(master, c.id, keep) })),
    defaultCountryId,
    preloaded,
  };
}

export interface ChoiceCheck {
  errors: BusinessFormErrors;
  stateRequired: boolean;
  cityRequired: boolean;
  // The chosen main category offers sub-categories.
  subCategoriesRequired: boolean;
  // The chosen city's Master Data name, copied to Business.city ("" if none).
  cityName: string;
}

// Server-side check of every choice: the id exists, is active (or is the
// listing's own saved value), and belongs to its parent (state → country,
// city → state or country, sub-category → main category). The required /
// max-5 rules live in validateBusinessForm.
export async function checkBusinessChoices(values: BusinessFormValues, saved?: Partial<SavedChoices>): Promise<ChoiceCheck> {
  const master = await getFormMasterData();
  const keep = keepSet(saved);
  const errors: BusinessFormErrors = {};
  const allowed = (rows: Rec[], id: string) => offered(rows, keep).some((r) => r.id === id);

  if (values.entityId && !allowed(master.entities, values.entityId)) errors.entityId = "Choose a business entity from the list.";
  if (values.typeId && !allowed(master.types, values.typeId)) errors.typeId = "Choose a business type from the list.";

  let subCategoriesRequired = true;
  if (values.mainCategoryId && !allowed(master.mainCategories, values.mainCategoryId)) {
    errors.mainCategoryId = "Choose a main category from the list.";
  } else if (values.mainCategoryId) {
    const subs = new Set(dependentRows(master, "sub-categories", values.mainCategoryId, false, keep).map((s) => s.id));
    subCategoriesRequired = subs.size > 0;
    if (values.subCategoryIds.some((id) => !subs.has(id))) {
      errors.subCategoryIds = "Choose sub-categories that belong to the selected main category.";
    }
  }

  let stateRequired = false;
  let cityRequired = false;
  let cityName = "";

  if (values.countryId && !allowed(master.countries, values.countryId)) {
    errors.countryId = "Choose a country from the list.";
  } else if (values.countryId) {
    const states = dependentRows(master, "states", values.countryId, false, keep);
    stateRequired = states.length > 0;

    let cities: Rec[] | null = null;
    if (stateRequired) {
      if (values.stateId && !states.some((s) => s.id === values.stateId)) {
        errors.stateId = "Choose a state from the list for the selected country.";
      } else if (values.stateId) {
        cities = dependentRows(master, "cities", values.stateId, false, keep);
      }
    } else {
      if (values.stateId) errors.stateId = "The selected country has no states. Clear the state.";
      cities = dependentRows(master, "cities", values.countryId, true, keep);
    }

    if (cities) {
      cityRequired = cities.length > 0;
      if (values.cityId) {
        const city = cities.find((c) => c.id === values.cityId);
        if (city) cityName = city.name;
        else errors.cityId = `Choose a city from the list for the selected ${stateRequired ? "state" : "country"}.`;
      }
    }
  }

  return { errors, stateRequired, cityRequired, subCategoriesRequired, cityName };
}

function field(formData: FormData, name: string) {
  return String(formData.get(name) ?? "").trim();
}

// The submitted form, as sent by RegisterForm (create and both edit routes).
export function readBusinessFormValues(formData: FormData): BusinessFormValues {
  return {
    ownerName: field(formData, "ownerName"),
    businessName: field(formData, "businessName"),
    establishedYear: field(formData, "establishedYear"),
    entityId: field(formData, "entityId"),
    typeId: field(formData, "typeId"),
    businessPhone: field(formData, "businessPhone"),
    personalPhone: field(formData, "personalPhone"),
    email: field(formData, "email"),
    website: toWebsiteUrl(field(formData, "website")),
    mainCategoryId: field(formData, "mainCategoryId"),
    subCategoryIds: Array.from(new Set(formData.getAll("subCategoryIds").map(String).filter(Boolean))),
    countryId: field(formData, "countryId"),
    stateId: field(formData, "stateId"),
    cityId: field(formData, "cityId"),
    area: field(formData, "area"),
    nativePlace: field(formData, "nativePlace"),
    address: field(formData, "address"),
    about: field(formData, "about"),
    productsServices: field(formData, "productsServices"),
    experience: field(formData, "experience"),
    socialLinks: field(formData, "socialLinks"),
    additionalNote: field(formData, "additionalNote"),
    imageType: field(formData, "imageType"),
  };
}

// Full server validation: field rules + Master Data choices. On success,
// cityId/cityName are what to store (null/"" when no city applies).
export async function validateBusinessSubmission(
  values: BusinessFormValues,
  saved?: Partial<SavedChoices>
): Promise<{ errors: BusinessFormErrors; cityId: string | null; cityName: string }> {
  const choices = await checkBusinessChoices(values, saved);
  const errors = {
    ...validateBusinessForm(values, {
      stateRequired: choices.stateRequired,
      cityRequired: choices.cityRequired,
      subCategoriesRequired: choices.subCategoriesRequired,
    }),
    ...choices.errors,
  };
  return { errors, cityId: choices.cityName ? values.cityId : null, cityName: choices.cityName };
}
