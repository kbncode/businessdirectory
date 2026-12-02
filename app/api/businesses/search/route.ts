import { NextResponse } from "next/server";
import { searchApprovedBusinessesCursor } from "@/lib/queries/business";
import { getBrowseFilterOptions, toBusinessFilters, withImageFit } from "@/lib/queries/browse";
import { parseBrowseParams } from "@/lib/browse-params";

// Backs "Load more" on /browse. Reads the same URL params as the page
// (lib/browse-params.ts, including legacy ones) plus `cursor`. Page size
// is hard capped inside searchApprovedBusinessesCursor.
export async function GET(request: Request) {
  const searchParams = new URL(request.url).searchParams;
  const params = parseBrowseParams(searchParams);
  const { categories } = await getBrowseFilterOptions();

  const page = await searchApprovedBusinessesCursor(
    toBusinessFilters(params, categories),
    searchParams.get("cursor") || undefined,
    params.sort
  );

  return NextResponse.json({ items: await withImageFit(page.items), nextCursor: page.nextCursor });
}
