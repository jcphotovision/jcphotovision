import type { Metadata } from "next";
import Link from "next/link";
import { Card, EmptyState, PageHeader } from "@/components/admin/ui";
import { prisma } from "@/lib/db";
import { formatMoney } from "@/lib/money";
import { getSettings } from "@/lib/settings";
import { formatDate } from "@/lib/time";

export const metadata: Metadata = { title: "Clients" };

export default async function ClientsPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q } = await searchParams;
  const settings = await getSettings();
  const clients = await prisma.client.findMany({
    where: q ? { OR: [{ name: { contains: q, mode: "insensitive" } }, { email: { contains: q, mode: "insensitive" } }] } : undefined,
    orderBy: { createdAt: "desc" },
    include: {
      bookings: { where: { status: { not: "CANCELLED" } }, select: { startAt: true }, orderBy: { startAt: "desc" } },
      payments: { where: { status: "SUCCEEDED" }, select: { amount: true } },
    },
    take: 300,
  });

  return (
    <>
      <PageHeader title="Clients" description={`${clients.length} client${clients.length === 1 ? "" : "s"}`} />
      <form className="mb-5 md:w-80">
        <input name="q" defaultValue={q} placeholder="Search by name or email" className="field py-2 text-[14px]" />
      </form>
      <Card padded={false}>
        {clients.length === 0 ? (
          <EmptyState title="No clients yet">Clients are added automatically when they book.</EmptyState>
        ) : (
          <ul className="divide-y divide-hairline">
            {clients.map((c) => {
              const paid = c.payments.reduce((s, p) => s + p.amount, 0);
              return (
                <li key={c.id}>
                  <Link href={`/admin/clients/${c.id}`} className="flex items-center gap-4 px-6 py-4 hover:bg-mist/60">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-mist font-serif text-lg">
                      {c.name.charAt(0)}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-medium">{c.name}</p>
                      <p className="truncate text-[13px] text-muted">{c.email}</p>
                    </div>
                    <div className="hidden text-right text-[13px] sm:block">
                      <p>{c.bookings.length} session{c.bookings.length === 1 ? "" : "s"}</p>
                      <p className="text-muted">{c.bookings[0] ? `Last ${formatDate(c.bookings[0].startAt, settings.timezone, "short")}` : "—"}</p>
                    </div>
                    <span className="w-24 text-right text-[14px] font-medium tabular-nums">{formatMoney(paid, settings.currency)}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </Card>
    </>
  );
}
