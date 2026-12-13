import { NextResponse } from "next/server";
import { getMonthAvailability } from "@/lib/availability";
import { BOOKABLE_STATUSES } from "@/lib/catalog";
import { prisma } from "@/lib/db";

export const dynamic = "force-dynamic";

/** Open slots for a month: ?month=YYYY-MM plus either ?packageId= or ?offer=<token>. */
export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const packageId = searchParams.get("packageId");
  const offerToken = searchParams.get("offer");
  const month = searchParams.get("month");
  if ((!packageId && !offerToken) || !month || !/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) {
    return NextResponse.json({ error: "packageId (or offer) and month (YYYY-MM) are required" }, { status: 400 });
  }

  let duration: number;
  let serviceId: string | null;
  if (packageId) {
    const pkg = await prisma.package.findFirst({
      where: { id: packageId, isActive: true, category: { status: { in: BOOKABLE_STATUSES } } },
      select: { durationMinutes: true, categoryId: true },
    });
    if (!pkg) return NextResponse.json({ error: "Package not found" }, { status: 404 });
    duration = pkg.durationMinutes;
    serviceId = pkg.categoryId;
  } else {
    const offer = await prisma.customOffer.findFirst({
      where: { token: offerToken!, status: "SENT" },
      select: { durationMinutes: true, serviceId: true },
    });
    if (!offer) return NextResponse.json({ error: "Offer not found" }, { status: 404 });
    duration = offer.durationMinutes;
    serviceId = offer.serviceId;
  }

  const data = await getMonthAvailability(month, duration, serviceId);
  return NextResponse.json(data, { headers: { "Cache-Control": "no-store" } });
}
