import * as md from "@/lib/queries/admin-master-data";
import { isCategoryColorKey, isCategoryIconKey } from "@/lib/category-style";

export const MASTER_DATA_TABLES = [
  "countries",
  "states",
  "cities",
  "business-entities",
  "business-types",
  "business-main-categories",
  "business-sub-categories",
] as const;

export type MasterDataTableSlug = (typeof MASTER_DATA_TABLES)[number];

export function isMasterDataTable(value: string): value is MasterDataTableSlug {
  return (MASTER_DATA_TABLES as readonly string[]).includes(value);
}

const TABLES_WITH_PARENT: ReadonlySet<MasterDataTableSlug> = new Set<MasterDataTableSlug>([
  "states",
  "cities",
  "business-sub-categories",
]);

export function tableHasParent(table: MasterDataTableSlug) {
  return TABLES_WITH_PARENT.has(table);
}

export async function createMasterDataItem(table: MasterDataTableSlug, input: md.MasterDataInput) {
  switch (table) {
    case "countries":
      return md.createCountry(input);
    case "states":
      return md.createState(input);
    case "cities":
      return md.createCity(input);
    case "business-entities":
      return md.createBusinessEntity(input);
    case "business-types":
      return md.createBusinessType(input);
    case "business-main-categories":
      return md.createBusinessMainCategory(input);
    case "business-sub-categories":
      return md.createBusinessSubCategory(input);
  }
}

export async function updateMasterDataItem(table: MasterDataTableSlug, id: string, patch: md.MasterDataPatch) {
  switch (table) {
    case "countries":
      return md.updateCountry(id, patch);
    case "states":
      return md.updateState(id, patch);
    case "cities":
      return md.updateCity(id, patch);
    case "business-entities":
      return md.updateBusinessEntity(id, patch);
    case "business-types":
      return md.updateBusinessType(id, patch);
    case "business-main-categories":
      return md.updateBusinessMainCategory(id, patch);
    case "business-sub-categories":
      return md.updateBusinessSubCategory(id, patch);
  }
}

const MAX_DISPLAY_ORDER = 100000;

// Request body → input. Returns an error message for bad input.
export function parseMasterDataBody(
  table: MasterDataTableSlug,
  body: unknown,
  partial: boolean
): { ok: true; patch: md.MasterDataPatch } | { ok: false; error: string } {
  const b = (body && typeof body === "object" ? body : {}) as Record<string, unknown>;
  const patch: md.MasterDataPatch = {};

  if (b.name !== undefined || !partial) {
    const name = typeof b.name === "string" ? b.name.replace(/\s+/g, " ").trim() : "";
    if (!name) return { ok: false, error: "Name is required." };
    if (name.length > 120) return { ok: false, error: "Name is too long (120 characters max)." };
    patch.name = name;
  }
  if (tableHasParent(table) && (b.parentId !== undefined || !partial)) {
    const parentId = typeof b.parentId === "string" ? b.parentId.trim() : "";
    if (!parentId) return { ok: false, error: "Please select a parent." };
    patch.parentId = parentId;
  }
  if (b.displayOrder !== undefined && b.displayOrder !== "") {
    const order = Number(b.displayOrder);
    if (!Number.isInteger(order) || order < 0 || order > MAX_DISPLAY_ORDER) {
      return { ok: false, error: "Display order must be a whole number, 0 or more." };
    }
    patch.displayOrder = order;
  }
  if (b.isActive !== undefined) {
    if (typeof b.isActive !== "boolean") return { ok: false, error: "Invalid active value." };
    patch.isActive = b.isActive;
  }
  // Look fields, only on the tables that have them. Icons/colours must be
  // keys of CATEGORY_ICONS / CATEGORY_COLORS; "" or null = automatic/none.
  if (b.icon !== undefined && TABLES_WITH_ICON.has(table)) {
    if (b.icon === null || b.icon === "") patch.icon = null;
    else if (isCategoryIconKey(b.icon)) patch.icon = b.icon;
    else return { ok: false, error: "Choose an icon from the list." };
  }
  if (b.color !== undefined && table === "business-main-categories") {
    if (b.color === null || b.color === "") patch.color = null;
    else if (isCategoryColorKey(b.color)) patch.color = b.color;
    else return { ok: false, error: "Choose a colour from the palette." };
  }
  if (b.slug !== undefined && table === "business-main-categories") {
    const slug = typeof b.slug === "string" ? b.slug.trim().toLowerCase() : "";
    // Blank on create = generated from the name; blank on edit = keep it.
    if (slug) {
      if (slug.length > 80 || !SLUG_PATTERN.test(slug)) {
        return { ok: false, error: "Slug: lowercase letters, numbers and single hyphens only (e.g. retail-trade)." };
      }
      patch.slug = slug;
    }
  }
  if (partial && Object.keys(patch).length === 0) return { ok: false, error: "Nothing to update." };
  return { ok: true, patch };
}

const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

const TABLES_WITH_ICON: ReadonlySet<MasterDataTableSlug> = new Set<MasterDataTableSlug>([
  "business-main-categories",
  "cities",
]);

export async function deleteMasterDataItem(table: MasterDataTableSlug, id: string): Promise<md.DeleteResult> {
  switch (table) {
    case "countries":
      return md.deleteCountry(id);
    case "states":
      return md.deleteState(id);
    case "cities":
      return md.deleteCity(id);
    case "business-entities":
      return md.deleteBusinessEntity(id);
    case "business-types":
      return md.deleteBusinessType(id);
    case "business-main-categories":
      return md.deleteBusinessMainCategory(id);
    case "business-sub-categories":
      return md.deleteBusinessSubCategory(id);
  }
}
