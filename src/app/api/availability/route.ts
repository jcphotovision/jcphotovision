import { NextResponse } from "next/server";
import { getMonthAvailability } from "@/lib/availability";
import { prisma } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const packageId = searchParams.get("packageId");
  const month = searchParams.get("month");
  if (!packageId || !month || !/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) {
    return NextResponse.json({ error: "packageId and month (YYYY-MM) are required" }, { status: 400 });
  }
  const pkg = await prisma.package.findFirst({ where: { id: packageId, isActive: true }, select: { durationMinutes: true } });
  if (!pkg) return NextResponse.json({ error: "Package not found" }, { status: 404 });

  const data = await getMonthAvailability(month, pkg.durationMinutes);
  return NextResponse.json(data, { headers: { "Cache-Control": "no-store" } });
}
