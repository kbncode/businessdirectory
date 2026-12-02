import { NextResponse } from "next/server";
import { getDependentOptions } from "@/lib/business-form-options";
import type { DependentKind } from "@/lib/business-form-shared";

// Dependent lists for the business form, from the cached Master Data:
//   ?kind=states&parentId=<countryId>
//   ?kind=cities&parentId=<stateId>             (or &byCountry=1 with a countryId)
//   ?kind=sub-categories&parentId=<mainCategoryId>
// Active records only, in display order. Public: Master Data isn't private.
const KINDS: readonly DependentKind[] = ["states", "cities", "sub-categories"];

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const kind = params.get("kind") as DependentKind | null;
  const parentId = (params.get("parentId") ?? "").trim();

  if (!kind || !KINDS.includes(kind) || !parentId || parentId.length > 64) {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  const options = await getDependentOptions(kind, parentId, kind === "cities" && params.get("byCountry") === "1");
  return NextResponse.json({ options });
}
