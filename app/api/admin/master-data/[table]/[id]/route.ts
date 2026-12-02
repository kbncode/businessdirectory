import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth";
import {
  isMasterDataTable,
  updateMasterDataItem,
  deleteMasterDataItem,
  parseMasterDataBody,
} from "@/lib/master-data-registry";
import { MasterDataInputError } from "@/lib/queries/admin-master-data";

// Partial update: any of name, parentId, displayOrder, isActive.
export async function PATCH(request: Request, { params }: { params: { table: string; id: string } }) {
  const session = await getAdminSession();
  if (!session?.user) {
    return NextResponse.json({ error: "Not authenticated." }, { status: 401 });
  }

  if (!isMasterDataTable(params.table)) {
    return NextResponse.json({ error: "Unknown master data table." }, { status: 404 });
  }

  const parsed = parseMasterDataBody(params.table, await request.json().catch(() => null), true);
  if (!parsed.ok) {
    return NextResponse.json({ error: parsed.error }, { status: 400 });
  }

  try {
    const item = await updateMasterDataItem(params.table, params.id, parsed.patch);
    return NextResponse.json({ item });
  } catch (error) {
    if (error instanceof MasterDataInputError) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    console.error(`Failed to update ${params.table} row ${params.id}:`, error);
    return NextResponse.json({ error: "Failed to save changes." }, { status: 500 });
  }
}

// Blocked (409) while any listing or child record uses the row; the
// message says how many, and suggests deactivating instead.
export async function DELETE(_request: Request, { params }: { params: { table: string; id: string } }) {
  const session = await getAdminSession();
  if (!session?.user) {
    return NextResponse.json({ error: "Not authenticated." }, { status: 401 });
  }

  if (!isMasterDataTable(params.table)) {
    return NextResponse.json({ error: "Unknown master data table." }, { status: 404 });
  }

  const result = await deleteMasterDataItem(params.table, params.id);
  if (!result.ok) {
    return NextResponse.json({ error: result.message ?? "Unable to delete this row." }, { status: 409 });
  }

  return NextResponse.json({ ok: true });
}
