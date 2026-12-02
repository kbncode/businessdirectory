import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth";
import { getHomeCityFeatureByCityId, setCityDisplayOrder } from "@/lib/queries/admin-home-cities";

// Body: { displayOrder: number | null }. A whole number 1–99 pins the city
// to that position on the home page; null returns it to automatic order.
export async function PATCH(request: Request, { params }: { params: { cityId: string } }) {
  const session = await getAdminSession();
  if (!session?.user) {
    return NextResponse.json({ error: "Not authenticated." }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  const value = body?.displayOrder;
  const valid = value === null || (Number.isInteger(value) && value >= 1 && value <= 99);
  if (!body || !valid) {
    return NextResponse.json({ error: "Position must be a whole number from 1 to 99, or empty." }, { status: 400 });
  }

  const existing = await getHomeCityFeatureByCityId(params.cityId);
  if (!existing) {
    return NextResponse.json({ error: "Feature the city first." }, { status: 404 });
  }

  const feature = await setCityDisplayOrder(params.cityId, value);
  return NextResponse.json({ feature });
}
