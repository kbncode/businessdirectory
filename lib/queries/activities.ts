import { unstable_cache } from "next/cache";
import { prisma } from "@/lib/prisma";

export const ACTIVITIES_CACHE_TAG = "home-activities";

// Public read for the home page "Our Activities" section: active rows only,
// grouped by type, each group in sortOrder. Cached and invalidated by tag
// from every admin mutation (lib/queries/admin-activities.ts).
export const getActiveActivities = unstable_cache(
  async () => {
    const rows = await prisma.activity.findMany({
      where: { isActive: true },
      orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
      select: { id: true, title: true, description: true, type: true, metaLine: true, metaIcon: true },
    });
    return {
      business: rows.filter((r) => r.type === "BUSINESS"),
      social: rows.filter((r) => r.type === "SOCIAL"),
    };
  },
  ["home-activities"],
  { tags: [ACTIVITIES_CACHE_TAG] }
);

export type HomeActivity = Awaited<ReturnType<typeof getActiveActivities>>["business"][number];
