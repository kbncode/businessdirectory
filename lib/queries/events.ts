import { unstable_cache } from "next/cache";
import { prisma } from "@/lib/prisma";
import { HOME_CACHE_TAGS } from "@/lib/home-cache";

// Public-facing Event reads only — always scoped to status: PUBLISHED.
// Deliberately separate from lib/queries/admin-events.ts (draft-visible,
// mutation-capable) so nothing here can accidentally leak a draft.

export async function getPublishedEventBySlug(slug: string) {
  return prisma.event.findFirst({ where: { slug, status: "PUBLISHED" } });
}

export async function getUpcomingPublishedEvents() {
  return prisma.event.findMany({
    where: { status: "PUBLISHED", eventDate: { gte: new Date() } },
    orderBy: { eventDate: "asc" },
  });
}

export async function getPastPublishedEvents() {
  return prisma.event.findMany({
    where: { status: "PUBLISHED", eventDate: { lt: new Date() } },
    orderBy: { eventDate: "desc" },
  });
}

// Cached for the home page: cleared by the admin event routes and refreshed
// hourly so past events drop off. Dates come back as ISO strings.
export const getFeaturedUpcomingEvents = unstable_cache(
  async (limit: number = 3) =>
    prisma.event.findMany({
      where: { status: "PUBLISHED", isFeatured: true, eventDate: { gte: new Date() } },
      orderBy: { eventDate: "asc" },
      take: limit,
    }),
  ["home-featured-events"],
  { tags: [HOME_CACHE_TAGS.events], revalidate: 60 * 60 }
);
