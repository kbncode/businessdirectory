import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth";
import { isMasterDataTable, createMasterDataItem, parseMasterDataBody } from "@/lib/master-data-registry";
import { MasterDataInputError } from "@/lib/queries/admin-master-data";

export async function POST(request: Request, { params }: { params: { table: string } }) {
  const session = await getAdminSession();
  if (!session?.user) {
    return NextResponse.json({ error: "Not authenticated." }, { status: 401 });
  }

  if (!isMasterDataTable(params.table)) {
    return NextResponse.json({ error: "Unknown master data table." }, { status: 404 });
  }

  const parsed = parseMasterDataBody(params.table, await request.json().catch(() => null), false);
  if (!parsed.ok) {
    return NextResponse.json({ error: parsed.error }, { status: 400 });
  }

  try {
    const item = await createMasterDataItem(params.table, {
      name: parsed.patch.name ?? "",
      parentId: parsed.patch.parentId ?? "",
      displayOrder: parsed.patch.displayOrder ?? 0,
      isActive: parsed.patch.isActive ?? true,
      slug: parsed.patch.slug,
      icon: parsed.patch.icon,
      color: parsed.patch.color,
    });
    return NextResponse.json({ item }, { status: 201 });
  } catch (error) {
    if (error instanceof MasterDataInputError) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    console.error(`Failed to create ${params.table} row:`, error);
    return NextResponse.json({ error: "Failed to create row. It may already exist." }, { status: 500 });
  }
}
