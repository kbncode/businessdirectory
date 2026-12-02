// Pure validation logic, no Node-only or browser-only APIs, so it can run
// unmodified in the client form (inline errors) and the API route (server
// re-validation) without duplicating the rules in two places.

import { MAX_SUB_CATEGORIES } from "@/lib/business-form-shared";

export interface BusinessFormValues {
  ownerName: string;
  businessName: string;
  establishedYear: string;
  entityId: string;
  typeId: string;
  businessPhone: string;
  personalPhone: string;
  email: string;
  website: string;
  mainCategoryId: string;
  subCategoryIds: string[];
  countryId: string;
  stateId: string;
  // Master Data city id ("" when the country/state has no cities listed).
  cityId: string;
  area: string;
  nativePlace: string;
  address: string;
  about: string;
  productsServices: string;
  experience: string;
  socialLinks: string;
  additionalNote: string;
  // "LOGO" | "PHOTO" | "" (not stated).
  imageType: string;
}

// Upload errors use the same map so they show under their field.
export type BusinessFormErrors = Partial<Record<keyof BusinessFormValues | "photo" | "brochure", string>>;

export const IMAGE_TYPES = ["LOGO", "PHOTO"] as const;

// Backend length limits per text field (the form shows them as maxLength /
// counters). Set above the longest values already stored (about 1,693,
// products 2,888, experience 2,986 characters on 2026-12-02).
export const TEXT_LIMITS = {
  ownerName: 100,
  businessName: 150,
  area: 100,
  nativePlace: 100,
  address: 300,
  about: 2000,
  productsServices: 3000,
  experience: 3000,
  socialLinks: 1000,
  additionalNote: 1000,
} as const satisfies Partial<Record<keyof BusinessFormValues, number>>;

const PHONE_REGEX = /^[+]?[\d\s()-]{6,20}$/;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MIN_YEAR = 1800;

// Phone numbers are entered after a fixed "+91" box and stored as typed
// (most existing listings hold a bare 10-digit number). 6–15 digits.
function isValidPhone(raw: string) {
  const value = raw.trim();
  const digits = value.replace(/\D/g, "").length;
  return PHONE_REGEX.test(value) && digits >= 6 && digits <= 15;
}

// The form shows "+91" in a separate box; a stored "+91" prefix is taken
// off for editing so it isn't shown twice.
export function phoneForInput(stored: string | null | undefined) {
  return (stored ?? "").trim().replace(/^\+91[\s-]*/, "");
}

// Website as typed after the "https://" box → full URL to store.
// "example.com" → "https://example.com"; an address that already has a
// scheme is kept as is. Blank stays blank.
export function toWebsiteUrl(raw: string) {
  const value = raw.trim();
  if (!value) return "";
  return /^[a-z][a-z0-9+.-]*:\/\//i.test(value) ? value : `https://${value}`;
}

// Stored URL → what goes in the input after the "https://" box.
export function websiteForInput(stored: string | null | undefined) {
  return (stored ?? "").trim().replace(/^https:\/\//i, "");
}

export interface ValidateBusinessFormOptions {
  // The chosen country has states.
  stateRequired: boolean;
  // The chosen main category has sub-categories (default true).
  subCategoriesRequired?: boolean;
  // The chosen state (or state-less country) has cities in Master Data.
  cityRequired: boolean;
}

export function validateBusinessForm(
  values: BusinessFormValues,
  { stateRequired, cityRequired, subCategoriesRequired = true }: ValidateBusinessFormOptions
): BusinessFormErrors {
  const errors: BusinessFormErrors = {};

  if (!values.ownerName.trim()) errors.ownerName = "Enter your name.";
  if (!values.businessName.trim()) errors.businessName = "Enter the business name.";

  if (values.establishedYear.trim()) {
    const raw = values.establishedYear.trim();
    const year = Number(raw);
    const currentYear = new Date().getFullYear();
    if (!/^\d{4}$/.test(raw) || year < MIN_YEAR) {
      errors.establishedYear = "Enter the year as 4 digits, e.g. 2015.";
    } else if (year > currentYear) {
      errors.establishedYear = `The year can't be in the future (${currentYear} or earlier).`;
    }
  }

  if (!values.entityId) errors.entityId = "Select a business entity.";
  if (!values.typeId) errors.typeId = "Select a business type.";

  if (!values.businessPhone.trim()) {
    errors.businessPhone = "Enter your business phone number.";
  } else if (!isValidPhone(values.businessPhone)) {
    errors.businessPhone = "Enter a valid phone number, e.g. 98765 43210.";
  }

  if (values.personalPhone.trim() && !isValidPhone(values.personalPhone)) {
    errors.personalPhone = "Enter a valid phone number, e.g. 98765 43210.";
  }

  if (values.email.trim() && !EMAIL_REGEX.test(values.email.trim())) {
    errors.email = "Enter a valid email address, e.g. name@example.com.";
  }

  if (values.website.trim()) {
    let ok = false;
    try {
      const url = new URL(toWebsiteUrl(values.website));
      ok = (url.protocol === "https:" || url.protocol === "http:") && url.hostname.includes(".");
    } catch {
      ok = false;
    }
    if (!ok) errors.website = "Enter a valid website address, e.g. example.com.";
  }

  if (!values.mainCategoryId) errors.mainCategoryId = "Select a main category.";
  if (values.subCategoryIds.length === 0) {
    if (values.mainCategoryId && subCategoriesRequired) errors.subCategoryIds = "Select at least one sub-category.";
  } else if (values.subCategoryIds.length > MAX_SUB_CATEGORIES) {
    errors.subCategoryIds = `Choose up to ${MAX_SUB_CATEGORIES} sub-categories (${values.subCategoryIds.length} selected).`;
  }

  if (!values.countryId) errors.countryId = "Select a country.";
  if (stateRequired && !values.stateId) errors.stateId = "Select a state.";
  if (cityRequired && !values.cityId) errors.cityId = "Select a city.";

  if (!values.about.trim()) errors.about = "Describe the business.";
  if (!values.productsServices.trim()) errors.productsServices = "Describe your products or services.";

  const socialError = socialLinksError(values.socialLinks);
  if (socialError) errors.socialLinks = socialError;

  if (values.imageType && !IMAGE_TYPES.includes(values.imageType as (typeof IMAGE_TYPES)[number])) {
    errors.imageType = "Choose Logo or Photo.";
  }

  // Length limits (also set as maxLength on the inputs).
  for (const [key, max] of Object.entries(TEXT_LIMITS) as [keyof typeof TEXT_LIMITS, number][]) {
    if (!errors[key] && values[key].trim().length > max) {
      errors[key] = `Keep this under ${max.toLocaleString("en-IN")} characters (now ${values[key].trim().length.toLocaleString("en-IN")}).`;
    }
  }

  return errors;
}

// ---------- Social links ----------

// "One per line or comma separated". Each item must be a web address; a
// bare domain gets https:// ("instagram.com/shop" → "https://instagram.com/shop").
export function splitSocialLinks(raw: string): string[] {
  return raw
    .split(/[\n\r,]+/)
    .map((s) => s.trim())
    .filter(Boolean);
}

function isWebAddress(item: string) {
  if (/\s/.test(item)) return false;
  try {
    const url = new URL(toWebsiteUrl(item));
    return (url.protocol === "https:" || url.protocol === "http:") && /\.[a-z]{2,}$/i.test(url.hostname);
  } catch {
    return false;
  }
}

export function socialLinksError(raw: string): string | undefined {
  const bad = splitSocialLinks(raw).find((item) => !isWebAddress(item));
  if (!bad) return undefined;
  const shown = bad.length > 40 ? `${bad.slice(0, 40)}…` : bad;
  return `"${shown}" isn't a web address. Add one link per line, e.g. instagram.com/yourpage.`;
}

// Stored form: one full URL per line.
export function normalizeSocialLinks(raw: string): string {
  return splitSocialLinks(raw).map(toWebsiteUrl).join("\n");
}
