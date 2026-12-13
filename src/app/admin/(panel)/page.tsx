import Link from "next/link";
import { Card, EmptyState, PageHeader, StatTile } from "@/components/admin/ui";
import { RevenueChart } from "@/components/admin/revenue-chart";
import { prisma } from "@/lib/db";
import { formatMoney } from "@/lib/money";
import { getSettings } from "@/lib/settings";
import { dateKeyInTz, formatDate, formatTime, todayKey, zonedToUtc } from "@/lib/time";

export default async function OverviewPage() {
  const settings = await getSettings();
  const tz = settings.timezone;
  const fmt = (c: number) => formatMoney(c, settings.currency);
  const now = new Date();
  const today = todayKey(tz);
  const [y, m] = today.split("-").map(Number);
  const monthKey = (offset: number) => {
    const d = new Date(Date.UTC(y, m - 1 + offset, 1));
    return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
  };
  const monthStart = zonedToUtc(`${monthKey(0)}-01`, "00:00", tz);
  const sixMonthsAgo = zonedToUtc(`${monthKey(-5)}-01`, "00:00", tz);
  const in30 = new Date(now.getTime() + 30 * 86_400_000);

  const [payments, upcoming, upcomingCount, outstanding, newInquiries, pending, recentPayments, requests] = await Promise.all([
    prisma.payment.findMany({ where: { status: "SUCCEEDED", paidAt: { gte: sixMonthsAgo } }, select: { amount: true, paidAt: true } }),
    prisma.booking.findMany({
      where: { status: "CONFIRMED", startAt: { gte: now } },
      orderBy: { startAt: "asc" },
      take: 6,
      include: { client: { select: { name: true } } },
    }),
    prisma.booking.count({ where: { status: "CONFIRMED", startAt: { gte: now, lte: in30 } } }),
    prisma.booking.findMany({ where: { status: "CONFIRMED" }, select: { total: true, amountPaid: true } }),
    prisma.inquiry.findMany({ where: { status: "NEW" }, orderBy: { createdAt: "desc" }, take: 4 }),
    prisma.booking.findMany({
      where: { status: "PENDING_PAYMENT", holdExpiresAt: { gt: now } },
      include: { client: { select: { name: true } } },
      orderBy: { createdAt: "desc" },
    }),
    prisma.payment.findMany({
      where: { status: "SUCCEEDED" },
      orderBy: { paidAt: "desc" },
      take: 5,
      include: { booking: { select: { id: true, reference: true, packageName: true } }, client: { select: { name: true } } },
    }),
    prisma.booking.findMany({ where: { status: "REQUESTED" }, include: { client: { select: { name: true } } }, orderBy: { startAt: "asc" } }),
  ]);

  const byMonth = new Map<string, number>();
  for (const p of payments) {
    const k = dateKeyInTz(p.paidAt!, tz).slice(0, 7);
    byMonth.set(k, (byMonth.get(k) ?? 0) + p.amount);
  }
  const series = Array.from({ length: 6 }, (_, i) => {
    const key = monthKey(i - 5);
    const [yy, mm] = key.split("-").map(Number);
    return {
      key,
      label: new Intl.DateTimeFormat("en-US", { month: "short", year: "numeric", timeZone: "UTC" }).format(new Date(Date.UTC(yy, mm - 1, 1))),
      value: byMonth.get(key) ?? 0,
    };
  });
  const thisMonth = payments.filter((p) => p.paidAt! >= monthStart).reduce((s, p) => s + p.amount, 0);
  const lastMonth = series[4].value;
  const balance = outstanding.reduce((s, b) => s + Math.max(0, b.total - b.amountPaid), 0);
  const delta = lastMonth > 0 ? Math.round(((thisMonth - lastMonth) / lastMonth) * 100) : null;
  const greeting = new Intl.DateTimeFormat("en-US", { hour: "numeric", hourCycle: "h23", timeZone: tz }).format(now);
  const hour = Number(greeting);
  const hello = hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";

  return (
    <>
      <PageHeader title={`${hello}.`} description={formatDate(now, tz)} actions={<Link href="/book" target="_blank" className="btn btn-outline btn-sm">Open booking page</Link>} />

      <div className="grid grid-cols-2 gap-3 md:gap-4 lg:grid-cols-4">
        <StatTile
          label="Revenue this month"
          value={fmt(thisMonth)}
          sub={delta === null ? "No revenue last month" : `${delta >= 0 ? "+" : "−"}${Math.abs(delta)}% vs last month`}
        />
        <StatTile label="Sessions next 30 days" value={String(upcomingCount)} sub={`${upcoming.length ? "Next: " + formatDate(upcoming[0].startAt, tz, "short") : "Nothing scheduled"}`} />
        <StatTile label="Balance outstanding" value={fmt(balance)} sub="Across confirmed bookings" />
        <StatTile label="New inquiries" value={String(newInquiries.length)} sub={<Link href="/admin/inquiries" className="underline-offset-2 hover:underline">View inbox</Link>} />
      </div>

      {requests.length > 0 && (
        <div className="mt-4 rounded-2xl bg-gold-soft px-5 py-4 text-[14px] text-ink">
          {requests.length === 1 ? "1 booking request needs" : `${requests.length} booking requests need`} your approval:{" "}
          {requests.map((b, i) => (
            <span key={b.id}>
              {i > 0 && ", "}
              <Link href={`/admin/bookings/${b.id}`} className="font-medium underline underline-offset-2">
                {b.client.name} ({formatDate(b.startAt, tz, "short")})
              </Link>
            </span>
          ))}
        </div>
      )}

      {pending.length > 0 && (
        <div className="mt-4 rounded-2xl bg-warning-soft px-5 py-4 text-[14px] text-warning">
          {pending.length === 1 ? "1 client is" : `${pending.length} clients are`} completing checkout right now:{" "}
          {pending.map((b, i) => (
            <span key={b.id}>
              {i > 0 && ", "}
              <Link href={`/admin/bookings/${b.id}`} className="font-medium underline underline-offset-2">{b.client.name}</Link>
            </span>
          ))}
        </div>
      )}

      <div className="mt-6 grid gap-6 lg:grid-cols-[1.35fr_1fr]">
        <Card title="Revenue" action={<span className="text-[12px] text-muted">Payments received · last 6 months</span>}>
          <RevenueChart data={series} currency={settings.currency} />
        </Card>

        <Card title="Upcoming sessions" action={<Link href="/admin/bookings?status=upcoming" className="text-[13px] text-muted hover:text-ink">View all</Link>} padded={false}>
          {upcoming.length === 0 ? (
            <EmptyState title="No upcoming sessions">New bookings will appear here.</EmptyState>
          ) : (
            <ul className="divide-y divide-hairline">
              {upcoming.map((b) => (
                <li key={b.id}>
                  <Link href={`/admin/bookings/${b.id}`} className="flex items-center gap-4 px-6 py-3.5 hover:bg-mist/60">
                    <div className="w-12 shrink-0 text-center">
                      <p className="text-[11px] font-medium text-gold uppercase">{new Intl.DateTimeFormat("en-US", { month: "short", timeZone: tz }).format(b.startAt)}</p>
                      <p className="text-xl leading-tight font-semibold tabular-nums">{new Intl.DateTimeFormat("en-US", { day: "numeric", timeZone: tz }).format(b.startAt)}</p>
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[14px] font-medium">{b.client.name}</p>
                      <p className="truncate text-[13px] text-muted">
                        {b.packageName} · {formatTime(b.startAt, tz)}
                      </p>
                    </div>
                    {b.total - b.amountPaid > 0 && <span className="text-[12px] text-muted tabular-nums">{fmt(b.total - b.amountPaid)} due</span>}
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Card title="Recent payments" padded={false}>
          {recentPayments.length === 0 ? (
            <EmptyState title="No payments yet" />
          ) : (
            <ul className="divide-y divide-hairline">
              {recentPayments.map((p) => (
                <li key={p.id} className="flex items-center justify-between gap-4 px-6 py-3.5 text-[14px]">
                  <div className="min-w-0">
                    <p className="truncate font-medium">{p.client?.name ?? "—"}</p>
                    <p className="truncate text-[13px] text-muted">
                      {p.type === "DEPOSIT" ? "Deposit" : p.type === "BALANCE" ? "Balance" : "Payment"} · {p.booking?.packageName} · {p.paidAt ? formatDate(p.paidAt, tz, "short") : ""}
                    </p>
                  </div>
                  <span className="font-medium tabular-nums">{fmt(p.amount)}</span>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card title="New inquiries" action={<Link href="/admin/inquiries" className="text-[13px] text-muted hover:text-ink">Inbox</Link>} padded={false}>
          {newInquiries.length === 0 ? (
            <EmptyState title="Inbox zero">You&apos;re all caught up.</EmptyState>
          ) : (
            <ul className="divide-y divide-hairline">
              {newInquiries.map((q) => (
                <li key={q.id} className="px-6 py-3.5">
                  <div className="flex items-baseline justify-between gap-3">
                    <p className="text-[14px] font-medium">{q.name}</p>
                    <span className="text-[12px] text-faint">{formatDate(q.createdAt, tz, "short")}</span>
                  </div>
                  <p className="mt-0.5 line-clamp-2 text-[13px] text-muted">{q.message}</p>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </>
  );
}

