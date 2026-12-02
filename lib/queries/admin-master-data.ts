import crypto from "crypto";
import { revalidateTag } from "next/cache";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { MASTER_DATA_TAGS } from "@/lib/master-data-tags";
import { categorySlug } from "@/lib/browse-params";

// Admin-only Master Data CRUD (countries/states/cities/entities/types/
// categories/sub-categories). Every change revalidates the table's cache
// tag, which clears the business form options (lib/business-form-options.ts)
// and the browse/home reads that list the same tag.
//
// Ids: seed rows keep their human codes ("C1", "MC7"); rows created here
// get a UUID.
function newId() {
  return crypto.randomUUID();
}

export interface DeleteResult {
  ok: boolean;
  message?: string;
}

// One row in the admin table.
export interface MasterDataRow {
  id: string;
  name: string;
  parentId?: string;
  isActive: boolean;
  displayOrder: number;
  // Listings that use this record (delete is blocked while > 0).
  usedBy: number;
  // Child records (states of a country, cities of a state, …), also blocking delete.
  children: number;
  // Optional look fields (main categories: slug/icon/color; cities: icon).
  slug?: string;
  icon?: string | null;
  color?: string | null;
}

export interface MasterDataInput {
  name: string;
  parentId: string;
  displayOrder: number;
  isActive: boolean;
  // Main categories: empty = generated from the name.
  slug?: string;
  icon?: string | null;
  color?: string | null;
}

// Partial update: only the given fields change.
export interface MasterDataPatch {
  name?: string;
  parentId?: string;
  isActive?: boolean;
  displayOrder?: number;
  slug?: string;
  // null clears it (automatic / none).
  icon?: string | null;
  color?: string | null;
}

function pluralize(count: number, noun: string, plural = `${noun}s`) {
  return `${count} ${count === 1 ? noun : plural}`;
}

// Sort used everywhere Master Data is listed: display order, then name.
function byOrder() {
  return [{ displayOrder: "asc" as const }, { name: "asc" as const }];
}

function blockDelete(name: string, usedBy: number, children: number, childNoun: string, childPlural?: string): DeleteResult | null {
  if (usedBy > 0) {
    return {
      ok: false,
      message: `Can't delete "${name}": used by ${pluralize(usedBy, "listing")}. Deactivate it instead to hide it from the form.`,
    };
  }
  if (children > 0) {
    return {
      ok: false,
      message: `Can't delete "${name}": it has ${pluralize(children, childNoun, childPlural)}. Move or delete them first, or deactivate it.`,
    };
  }
  return null;
}

// Common fields for a partial update.
function flagsPatch(patch: MasterDataPatch) {
  return {
    ...(patch.name !== undefined ? { name: patch.name } : {}),
    ...(patch.isActive !== undefined ? { isActive: patch.isActive } : {}),
    ...(patch.displayOrder !== undefined ? { displayOrder: patch.displayOrder } : {}),
  };
}

// ---------- Countries ----------

export async function listCountries(): Promise<MasterDataRow[]> {
  const rows = await prisma.country.findMany({
    orderBy: byOrder(),
    include: { _count: { select: { businesses: true, states: true, cities: true } } },
  });
  return rows.map((r) => ({
    id: r.id,
    name: r.name,
    isActive: r.isActive,
    displayOrder: r.displayOrder,
    usedBy: r._count.businesses,
    children: r._count.states + r._count.cities,
  }));
}

export async function createCountry({ name, displayOrder, isActive }: MasterDataInput) {
  const row = await prisma.country.create({ data: { id: newId(), name, displayOrder, isActive } });
  revalidateTag(MASTER_DATA_TAGS.countries);
  return row;
}

export async function updateCountry(id: string, patch: MasterDataPatch) {
  const row = await prisma.country.update({ where: { id }, data: flagsPatch(patch) });
  revalidateTag(MASTER_DATA_TAGS.countries);
  // Whether a country "has states" depends on its states being active.
  revalidateTag(MASTER_DATA_TAGS.states);
  return row;
}

export async function deleteCountry(id: string): Promise<DeleteResult> {
  const row = await prisma.country.findUnique({
    where: { id },
    include: { _count: { select: { businesses: true, states: true, cities: true } } },
  });
  if (!row) return { ok: false, message: "Country not found." };
  const blocked = blockDelete(row.name, row._count.businesses, row._count.states + row._count.cities, "state or city", "states or cities");
  if (blocked) return blocked;

  await prisma.country.delete({ where: { id } });
  revalidateTag(MASTER_DATA_TAGS.countries);
  return { ok: true };
}

// ---------- States ----------

export async function listStates(): Promise<MasterDataRow[]> {
  const rows = await prisma.state.findMany({
    orderBy: byOrder(),
    include: { _count: { select: { businesses: true, cities: true } } },
  });
  return rows.map((r) => ({
    id: r.id,
    name: r.name,
    parentId: r.countryId,
    isActive: r.isActive,
    displayOrder: r.displayOrder,
    usedBy: r._count.businesses,
    children: r._count.cities,
  }));
}

export async function createState({ name, parentId, displayOrder, isActive }: MasterDataInput) {
  const row = await prisma.state.create({ data: { id: newId(), name, countryId: parentId, displayOrder, isActive } });
  revalidateTag(MASTER_DATA_TAGS.states);
  return row;
}

export async function updateState(id: string, patch: MasterDataPatch) {
  const row = await prisma.$transaction(async (tx) => {
    const state = await tx.state.update({
      where: { id },
      data: { ...flagsPatch(patch), ...(patch.parentId ? { countryId: patch.parentId } : {}) },
    });
    // Cities copy their state's country; keep them in step if it moved.
    if (patch.parentId) await tx.city.updateMany({ where: { stateId: id }, data: { countryId: patch.parentId } });
    return state;
  });
  revalidateTag(MASTER_DATA_TAGS.states);
  if (patch.parentId) revalidateTag(MASTER_DATA_TAGS.cities);
  return row;
}

export async function deleteState(id: string): Promise<DeleteResult> {
  const row = await prisma.state.findUnique({
    where: { id },
    include: { _count: { select: { businesses: true, cities: true } } },
  });
  if (!row) return { ok: false, message: "State not found." };
  const blocked = blockDelete(row.name, row._count.businesses, row._count.cities, "city", "cities");
  if (blocked) return blocked;

  await prisma.state.delete({ where: { id } });
  revalidateTag(MASTER_DATA_TAGS.states);
  return { ok: true };
}

// ---------- Cities ----------
// A city's parent is a state, or a country that has no states. The admin
// picks one "parent" id; resolve it to stateId + countryId.

async function resolveCityParent(parentId: string): Promise<{ stateId: string | null; countryId: string } | null> {
  const state = await prisma.state.findUnique({ where: { id: parentId }, select: { id: true, countryId: true } });
  if (state) return { stateId: state.id, countryId: state.countryId };
  const country = await prisma.country.findUnique({
    where: { id: parentId },
    select: { id: true, _count: { select: { states: true } } },
  });
  // Countries with states take cities under a state, never directly.
  if (country && country._count.states === 0) return { stateId: null, countryId: country.id };
  return null;
}

export class MasterDataInputError extends Error {}

export async function listCities(): Promise<MasterDataRow[]> {
  const rows = await prisma.city.findMany({
    orderBy: byOrder(),
    include: { _count: { select: { businesses: true } } },
  });
  return rows.map((r) => ({
    id: r.id,
    name: r.name,
    parentId: r.stateId ?? r.countryId,
    isActive: r.isActive,
    displayOrder: r.displayOrder,
    usedBy: r._count.businesses,
    children: 0,
    icon: r.icon,
  }));
}

export async function createCity({ name, parentId, displayOrder, isActive, icon }: MasterDataInput) {
  const parent = await resolveCityParent(parentId);
  if (!parent) throw new MasterDataInputError("Choose a state, or a country that has no states.");
  const row = await prisma.city.create({
    data: { id: newId(), name, displayOrder, isActive, icon: icon ?? null, ...parent },
  });
  revalidateTag(MASTER_DATA_TAGS.cities);
  return row;
}

export async function updateCity(id: string, patch: MasterDataPatch) {
  let parent = null;
  if (patch.parentId) {
    parent = await resolveCityParent(patch.parentId);
    if (!parent) throw new MasterDataInputError("Choose a state, or a country that has no states.");
  }
  const row = await prisma.city.update({
    where: { id },
    data: { ...flagsPatch(patch), ...(patch.icon !== undefined ? { icon: patch.icon } : {}), ...(parent ?? {}) },
  });
  revalidateTag(MASTER_DATA_TAGS.cities);
  return row;
}

export async function deleteCity(id: string): Promise<DeleteResult> {
  const row = await prisma.city.findUnique({ where: { id }, include: { _count: { select: { businesses: true } } } });
  if (!row) return { ok: false, message: "City not found." };
  const blocked = blockDelete(row.name, row._count.businesses, 0, "");
  if (blocked) return blocked;

  // Home page "Browse by city" settings belong to the city.
  await prisma.$transaction([
    prisma.homeCityFeature.deleteMany({ where: { cityId: id } }),
    prisma.city.delete({ where: { id } }),
  ]);
  revalidateTag(MASTER_DATA_TAGS.cities);
  revalidateTag("home-cities");
  return { ok: true };
}

// ---------- Business Entities ----------

export async function listBusinessEntities(): Promise<MasterDataRow[]> {
  const rows = await prisma.businessEntity.findMany({
    orderBy: byOrder(),
    include: { _count: { select: { businesses: true } } },
  });
  return rows.map((r) => ({
    id: r.id,
    name: r.name,
    isActive: r.isActive,
    displayOrder: r.displayOrder,
    usedBy: r._count.businesses,
    children: 0,
  }));
}

export async function createBusinessEntity({ name, displayOrder, isActive }: MasterDataInput) {
  const row = await prisma.businessEntity.create({ data: { id: newId(), name, displayOrder, isActive } });
  revalidateTag(MASTER_DATA_TAGS.entities);
  return row;
}

export async function updateBusinessEntity(id: string, patch: MasterDataPatch) {
  const row = await prisma.businessEntity.update({ where: { id }, data: flagsPatch(patch) });
  revalidateTag(MASTER_DATA_TAGS.entities);
  return row;
}

export async function deleteBusinessEntity(id: string): Promise<DeleteResult> {
  const row = await prisma.businessEntity.findUnique({ where: { id }, include: { _count: { select: { businesses: true } } } });
  if (!row) return { ok: false, message: "Business entity not found." };
  const blocked = blockDelete(row.name, row._count.businesses, 0, "");
  if (blocked) return blocked;

  await prisma.businessEntity.delete({ where: { id } });
  revalidateTag(MASTER_DATA_TAGS.entities);
  return { ok: true };
}

// ---------- Business Types ----------

export async function listBusinessTypes(): Promise<MasterDataRow[]> {
  const rows = await prisma.businessType.findMany({
    orderBy: byOrder(),
    include: { _count: { select: { businesses: true } } },
  });
  return rows.map((r) => ({
    id: r.id,
    name: r.name,
    isActive: r.isActive,
    displayOrder: r.displayOrder,
    usedBy: r._count.businesses,
    children: 0,
  }));
}

export async function createBusinessType({ name, displayOrder, isActive }: MasterDataInput) {
  const row = await prisma.businessType.create({ data: { id: newId(), name, displayOrder, isActive } });
  revalidateTag(MASTER_DATA_TAGS.types);
  return row;
}

export async function updateBusinessType(id: string, patch: MasterDataPatch) {
  const row = await prisma.businessType.update({ where: { id }, data: flagsPatch(patch) });
  revalidateTag(MASTER_DATA_TAGS.types);
  return row;
}

export async function deleteBusinessType(id: string): Promise<DeleteResult> {
  const row = await prisma.businessType.findUnique({ where: { id }, include: { _count: { select: { businesses: true } } } });
  if (!row) return { ok: false, message: "Business type not found." };
  const blocked = blockDelete(row.name, row._count.businesses, 0, "");
  if (blocked) return blocked;

  await prisma.businessType.delete({ where: { id } });
  revalidateTag(MASTER_DATA_TAGS.types);
  return { ok: true };
}

// ---------- Business Main Categories ----------

export async function listBusinessMainCategories(): Promise<MasterDataRow[]> {
  const rows = await prisma.businessMainCategory.findMany({
    orderBy: byOrder(),
    include: { _count: { select: { businesses: true, subCategories: true } } },
  });
  return rows.map((r) => ({
    id: r.id,
    name: r.name,
    isActive: r.isActive,
    displayOrder: r.displayOrder,
    usedBy: r._count.businesses,
    children: r._count.subCategories,
    slug: r.slug,
    icon: r.icon,
    color: r.color,
  }));
}

// A free slug based on `base`: "retail", then "retail-2", "retail-3", …
async function freeCategorySlug(base: string) {
  const root = base || "category";
  for (let n = 1; ; n++) {
    const candidate = n === 1 ? root : `${root}-${n}`;
    const taken = await prisma.businessMainCategory.findUnique({ where: { slug: candidate }, select: { id: true } });
    if (!taken) return candidate;
  }
}

function isUniqueConflict(error: unknown) {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002";
}

export async function createBusinessMainCategory({ name, displayOrder, isActive, slug, icon, color }: MasterDataInput) {
  try {
    const row = await prisma.businessMainCategory.create({
      data: {
        id: newId(),
        name,
        displayOrder,
        isActive,
        slug: slug || (await freeCategorySlug(categorySlug(name))),
        icon: icon ?? null,
        color: color ?? null,
      },
    });
    revalidateTag(MASTER_DATA_TAGS.mainCategories);
    return row;
  } catch (error) {
    if (isUniqueConflict(error)) throw new MasterDataInputError("That name or slug is already used by another category.");
    throw error;
  }
}

// Note: a new slug changes the category's /browse link; links using the
// old slug stop matching.
export async function updateBusinessMainCategory(id: string, patch: MasterDataPatch) {
  try {
    const row = await prisma.businessMainCategory.update({
      where: { id },
      data: {
        ...flagsPatch(patch),
        ...(patch.slug !== undefined ? { slug: patch.slug } : {}),
        ...(patch.icon !== undefined ? { icon: patch.icon } : {}),
        ...(patch.color !== undefined ? { color: patch.color } : {}),
      },
    });
    revalidateTag(MASTER_DATA_TAGS.mainCategories);
    return row;
  } catch (error) {
    if (isUniqueConflict(error)) throw new MasterDataInputError("That name or slug is already used by another category.");
    throw error;
  }
}

export async function deleteBusinessMainCategory(id: string): Promise<DeleteResult> {
  const row = await prisma.businessMainCategory.findUnique({
    where: { id },
    include: { _count: { select: { businesses: true, subCategories: true } } },
  });
  if (!row) return { ok: false, message: "Main category not found." };
  const blocked = blockDelete(row.name, row._count.businesses, row._count.subCategories, "sub-category", "sub-categories");
  if (blocked) return blocked;

  await prisma.businessMainCategory.delete({ where: { id } });
  revalidateTag(MASTER_DATA_TAGS.mainCategories);
  return { ok: true };
}

// ---------- Business Sub-Categories ----------

export async function listBusinessSubCategories(): Promise<MasterDataRow[]> {
  const rows = await prisma.businessSubCategory.findMany({
    orderBy: byOrder(),
    include: { _count: { select: { businesses: true } } },
  });
  return rows.map((r) => ({
    id: r.id,
    name: r.name,
    parentId: r.mainCategoryId,
    isActive: r.isActive,
    displayOrder: r.displayOrder,
    usedBy: r._count.businesses,
    children: 0,
  }));
}

export async function createBusinessSubCategory({ name, parentId, displayOrder, isActive }: MasterDataInput) {
  const row = await prisma.businessSubCategory.create({
    data: { id: newId(), name, mainCategoryId: parentId, displayOrder, isActive },
  });
  revalidateTag(MASTER_DATA_TAGS.subCategories);
  return row;
}

export async function updateBusinessSubCategory(id: string, patch: MasterDataPatch) {
  const row = await prisma.businessSubCategory.update({
    where: { id },
    data: { ...flagsPatch(patch), ...(patch.parentId ? { mainCategoryId: patch.parentId } : {}) },
  });
  revalidateTag(MASTER_DATA_TAGS.subCategories);
  return row;
}

export async function deleteBusinessSubCategory(id: string): Promise<DeleteResult> {
  const row = await prisma.businessSubCategory.findUnique({
    where: { id },
    include: { _count: { select: { businesses: true } } },
  });
  if (!row) return { ok: false, message: "Sub-category not found." };
  const blocked = blockDelete(row.name, row._count.businesses, 0, "");
  if (blocked) return blocked;

  await prisma.businessSubCategory.delete({ where: { id } });
  revalidateTag(MASTER_DATA_TAGS.subCategories);
  return { ok: true };
}
