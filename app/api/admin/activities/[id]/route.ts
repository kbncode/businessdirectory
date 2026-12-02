import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth";
import { deleteActivity, parseActivityInput, updateActivity } from "@/lib/queries/admin-activities";

export async function PUT(request: Request, { params }: { params: { id: string } }) {
  const session = await getAdminSession();
  if (!session?.user) {
    return NextResponse.json({ error: "Not authenticated." }, { status: 401 });
  }

  const parsed = parseActivityInput(await request.json().catch(() => null));
  if (!parsed.ok) {
    return NextResponse.json({ error: parsed.error }, { status: 400 });
  }

  const activity = await updateActivity(params.id, parsed.data);
  if (!activity) {
    return NextResponse.json({ error: "Activity not found." }, { status: 404 });
  }
  return NextResponse.json({ activity });
}

export async function DELETE(_request: Request, { params }: { params: { id: string } }) {
  const session = await getAdminSession();
  if (!session?.user) {
    return NextResponse.json({ error: "Not authenticated." }, { status: 401 });
  }

  const deleted = await deleteActivity(params.id);
  if (!deleted) {
    return NextResponse.json({ error: "Activity not found." }, { status: 404 });
  }
  return NextResponse.json({ ok: true });
}
