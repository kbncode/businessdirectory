import { revalidateTag } from "next/cache";
import type { ActivityType } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { ACTIVITIES_CACHE_TAG } from "@/lib/queries/activities";
import { isActivityMetaIconKey } from "@/lib/activity-icons";

// Admin reads/mutations for "Our Activities". Every write invalidates the
// public cache tag so the home page updates immediately.

export const ACTIVITY_TYPES: ActivityType[] = ["BUSINESS", "SOCIAL"];

export interface ActivityInput {
  title: string;
  description: string;
  type: ActivityType;
  metaLine: string | null;
  metaIcon: string | null;
  isActive: boolean;
}

export const ACTIVITY_LIMITS = { title: 80, description: 300, metaLine: 120 } as const;

// Validates an untrusted request body. Returns the clean input or an error.
export function parseActivityInput(body: unknown): { ok: true; data: ActivityInput } | { ok: false; error: string } {
  if (!body || typeof body !== "object") return { ok: false, error: "Invalid request." };
  const b = body as Record<string, unknown>;

  const title = typeof b.title === "string" ? b.title.trim() : "";
  const description = typeof b.description === "string" ? b.description.trim() : "";
  const metaLine = typeof b.metaLine === "string" && b.metaLine.trim() ? b.metaLine.trim() : null;
  const metaIcon = typeof b.metaIcon === "string" && b.metaIcon ? b.metaIcon : null;
  const type = b.type;
  const isActive = typeof b.isActive === "boolean" ? b.isActive : true;

  if (!title) return { ok: false, error: "Title is required." };
  if (title.length > ACTIVITY_LIMITS.title) return { ok: false, error: `Title must be ${ACTIVITY_LIMITS.title} characters or fewer.` };
  if (!description) return { ok: false, error: "Description is required." };
  if (description.length > ACTIVITY_LIMITS.description)
    return { ok: false, error: `Description must be ${ACTIVITY_LIMITS.description} characters or fewer.` };
  if (metaLine && metaLine.length > ACTIVITY_LIMITS.metaLine)
    return { ok: false, error: `Meta line must be ${ACTIVITY_LIMITS.metaLine} characters or fewer.` };
  if (type !== "BUSINESS" && type !== "SOCIAL") return { ok: false, error: "Type must be Business or Social." };
  if (metaIcon !== null && !isActivityMetaIconKey(metaIcon)) return { ok: false, error: "Unknown icon." };

  return { ok: true, data: { title, description, type, metaLine, metaIcon, isActive } };
}

export async function listActivitiesForAdmin() {
  return prisma.activity.findMany({ orderBy: [{ type: "asc" }, { sortOrder: "asc" }, { createdAt: "asc" }] });
}

export async function createActivity(input: ActivityInput) {
  const max = await prisma.activity.aggregate({ where: { type: input.type }, _max: { sortOrder: true } });
  const activity = await prisma.activity.create({
    data: { ...input, sortOrder: (max._max.sortOrder ?? -1) + 1 },
  });
  revalidateTag(ACTIVITIES_CACHE_TAG);
  return activity;
}

export async function updateActivity(id: string, input: ActivityInput) {
  const existing = await prisma.activity.findUnique({ where: { id } });
  if (!existing) return null;

  // Moving to the other column puts it at the end of that column.
  let sortOrder = existing.sortOrder;
  if (existing.type !== input.type) {
    const max = await prisma.activity.aggregate({ where: { type: input.type }, _max: { sortOrder: true } });
    sortOrder = (max._max.sortOrder ?? -1) + 1;
  }

  const activity = await prisma.activity.update({ where: { id }, data: { ...input, sortOrder } });
  revalidateTag(ACTIVITIES_CACHE_TAG);
  return activity;
}

export async function deleteActivity(id: string) {
  const deleted = await prisma.activity.delete({ where: { id } }).catch(() => null);
  revalidateTag(ACTIVITIES_CACHE_TAG);
  return deleted;
}

// orderedIds = one column's ids in their new order.
export async function reorderActivities(orderedIds: string[]) {
  await prisma.$transaction(
    orderedIds.map((id, index) => prisma.activity.update({ where: { id }, data: { sortOrder: index } }))
  );
  revalidateTag(ACTIVITIES_CACHE_TAG);
}
