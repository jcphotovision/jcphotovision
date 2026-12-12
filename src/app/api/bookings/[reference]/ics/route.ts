import { prisma } from "@/lib/db";
import { bookingIcs } from "@/lib/ics";
import { getSettings } from "@/lib/settings";

export const dynamic = "force-dynamic";

export async function GET(_req: Request, { params }: { params: Promise<{ reference: string }> }) {
  const { reference } = await params;
  const booking = await prisma.booking.findUnique({ where: { reference } });
  if (!booking || (booking.status !== "CONFIRMED" && booking.status !== "COMPLETED")) {
    return new Response("Not found", { status: 404 });
  }
  const settings = await getSettings();
  return new Response(bookingIcs(booking, settings), {
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": `attachment; filename="${booking.reference}.ics"`,
    },
  });
}
