import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth";
import { createActivity, parseActivityInput } from "@/lib/queries/admin-activities";

export async function POST(request: Request) {
  const session = await getAdminSession();
  if (!session?.user) {
    return NextResponse.json({ error: "Not authenticated." }, { status: 401 });
  }

  const parsed = parseActivityInput(await request.json().catch(() => null));
  if (!parsed.ok) {
    return NextResponse.json({ error: parsed.error }, { status: 400 });
  }

  const activity = await createActivity(parsed.data);
  return NextResponse.json({ activity }, { status: 201 });
}
