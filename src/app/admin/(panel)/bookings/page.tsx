import type { Metadata } from "next";
import Link from "next/link";
import type { Prisma } from "@prisma/client";
import { BookingStatusBadge, Card, EmptyState, PageHeader } from "@/components/admin/ui";
import { prisma } from "@/lib/db";
import { formatMoney } from "@/lib/money";
import { getSettings } from "@/lib/settings";
import { formatDate, formatTime } from "@/lib/time";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Bookings" };

const FILTERS = [
  { key: "upcoming", label: "Upcoming" },
  { key: "requests", label: "Requests" },
  { key: "pending", label: "Awaiting deposit" },
  { key: "past", label: "Past" },
  { key: "cancelled", label: "Cancelled" },
  { key: "all", label: "All" },
] as const;

export default async function BookingsPage({ searchParams }: { searchParams: Promise<{ status?: string; q?: string }> }) {
  const { status = "upcoming", q } = await searchParams;
  const settings = await getSettings();
  const tz = settings.timezone;
  const fmt = (c: number) => formatMoney(c, settings.currency);
  const now = new Date();

  const where: Prisma.BookingWhereInput = {};
  if (status === "upcoming") Object.assign(where, { status: "CONFIRMED", startAt: { gte: now } });
  if (status === "requests") Object.assign(where, { status: "REQUESTED" });
  if (status === "pending") Object.assign(where, { status: "PENDING_PAYMENT" });
  if (status === "past") Object.assign(where, { status: { in: ["CONFIRMED", "COMPLETED"] }, startAt: { lt: now } });
  if (status === "cancelled") Object.assign(where, { status: { in: ["CANCELLED", "DECLINED"] } });
  if (q) {
    where.OR = [
      { reference: { contains: q, mode: "insensitive" } },
      { client: { name: { contains: q, mode: "insensitive" } } },
      { client: { email: { contains: q, mode: "insensitive" } } },
      { packageName: { contains: q, mode: "insensitive" } },
    ];
  }

  const bookings = await prisma.booking.findMany({
    where,
    orderBy: { startAt: status === "upcoming" || status === "pending" || status === "requests" ? "asc" : "desc" },
    include: { client: { select: { name: true, email: true } } },
    take: 200,
  });

  return (
    <>
      <PageHeader title="Bookings" description="Every session, deposit and balance in one place." />

      <div className="mb-5 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <nav className="no-scrollbar -mx-5 flex gap-1.5 overflow-x-auto px-5 md:mx-0 md:px-0">
          {FILTERS.map((f) => (
            <Link
              key={f.key}
              href={`/admin/bookings?status=${f.key}${q ? `&q=${encodeURIComponent(q)}` : ""}`}
              className={cn("shrink-0 rounded-full px-4 py-1.5 text-[13px] transition-colors", status === f.key ? "bg-ink text-white" : "bg-white text-ink-2 ring-1 ring-black/[0.06] hover:text-ink")}
            >
              {f.label}
            </Link>
          ))}
        </nav>
        <form className="md:w-72">
          <input type="hidden" name="status" value={status} />
          <input name="q" defaultValue={q} placeholder="Search name, email or reference" className="field py-2 text-[14px]" />
        </form>
      </div>

      <Card padded={false}>
        {bookings.length === 0 ? (
          <EmptyState title="No bookings here">Try another filter.</EmptyState>
        ) : (
          <>
            <table className="hidden w-full text-[14px] md:table">
              <thead>
                <tr className="border-b border-hairline text-left text-[12px] text-muted">
                  <th className="px-6 py-3 font-medium">Client</th>
                  <th className="px-3 py-3 font-medium">Session</th>
                  <th className="px-3 py-3 font-medium">Date</th>
                  <th className="px-3 py-3 font-medium">Status</th>
                  <th className="px-3 py-3 text-right font-medium">Total</th>
                  <th className="px-6 py-3 text-right font-medium">Balance</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-hairline">
                {bookings.map((b) => (
                  <tr key={b.id} className="group relative hover:bg-mist/60">
                    <td className="px-6 py-3.5">
                      <Link href={`/admin/bookings/${b.id}`} className="font-medium after:absolute after:inset-0">
                        {b.client.name}
                      </Link>
                      <p className="text-[12px] text-faint">{b.reference}</p>
                    </td>
                    <td className="px-3 py-3.5 text-ink-2">{b.packageName}</td>
                    <td className="px-3 py-3.5 text-ink-2 tabular-nums">
                      {formatDate(b.startAt, tz, "short")}
                      <span className="block text-[12px] text-faint">{formatTime(b.startAt, tz)}</span>
                    </td>
                    <td className="px-3 py-3.5">
                      <BookingStatusBadge status={b.status} expired={!!b.holdExpiresAt && b.holdExpiresAt < now} />
                    </td>
                    <td className="px-3 py-3.5 text-right tabular-nums">{fmt(b.total)}</td>
                    <td className="px-6 py-3.5 text-right tabular-nums">
                      {b.status === "CANCELLED" ? "—" : b.total - b.amountPaid > 0 ? fmt(b.total - b.amountPaid) : <span className="text-success">Paid</span>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <ul className="divide-y divide-hairline md:hidden">
              {bookings.map((b) => (
                <li key={b.id}>
                  <Link href={`/admin/bookings/${b.id}`} className="block px-5 py-4">
                    <div className="flex items-center justify-between gap-3">
                      <p className="font-medium">{b.client.name}</p>
                      <BookingStatusBadge status={b.status} expired={!!b.holdExpiresAt && b.holdExpiresAt < now} />
                    </div>
                    <p className="mt-1 text-[13px] text-muted">
                      {b.packageName} · {formatDate(b.startAt, tz, "short")} {formatTime(b.startAt, tz)}
                    </p>
                    <p className="mt-1 text-[13px] text-ink-2">
                      {fmt(b.total)} · {b.total - b.amountPaid > 0 ? `${fmt(b.total - b.amountPaid)} due` : "Paid in full"}
                    </p>
                  </Link>
                </li>
              ))}
            </ul>
          </>
        )}
      </Card>
    </>
  );
}
