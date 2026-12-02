import { unstable_cache } from "next/cache";
import { prisma } from "@/lib/prisma";
import { HOME_CACHE_TAGS } from "@/lib/home-cache";

// Home page hero. Cached; cleared by the /api/admin/hero-images routes.
export const getActiveHeroImages = unstable_cache(
  async () =>
    prisma.heroImage.findMany({
      where: { isActive: true },
      orderBy: { sortOrder: "asc" },
      select: { id: true, imageUrl: true, altText: true, width: true, height: true },
    }),
  ["home-hero-images"],
  { tags: [HOME_CACHE_TAGS.hero] }
);

export async function getAllHeroImagesForAdmin() {
  return prisma.heroImage.findMany({
    orderBy: { sortOrder: "asc" },
  });
}
