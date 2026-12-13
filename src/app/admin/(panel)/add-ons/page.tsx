import type { Metadata } from "next";
import Link from "next/link";
import { Badge, Card, EmptyState, PageHeader } from "@/components/admin/ui";
import { prisma } from "@/lib/db";
import { formatMoney } from "@/lib/money";
import { getSettings } from "@/lib/settings";

export const metadata: Metadata = { title: "Add-ons" };

export default async function AddOnsPage() {
  const [settings, addOns] = await Promise.all([
    getSettings(),
    prisma.addOn.findMany({ orderBy: { sortOrder: "asc" }, include: { _count: { select: { packages: true, services: true } } } }),
  ]);

  return (
    <>
      <PageHeader
        title="Add-ons"
        description="Extras clients can choose while booking."
        actions={<Link href="/admin/add-ons/new" className="btn btn-primary btn-sm">New add-on</Link>}
      />
      <Card padded={false}>
        {addOns.length === 0 ? (
          <EmptyState title="No add-ons yet" />
        ) : (
          <ul className="divide-y divide-hairline">
            {addOns.map((a) => (
              <li key={a.id}>
                <Link href={`/admin/add-ons/${a.id}`} className="flex items-center gap-4 px-6 py-4 hover:bg-mist/60">
                  <div className="min-w-0 flex-1">
                    <p className="flex flex-wrap items-center gap-2 font-medium">
                      {a.name}
                      {!a.isActive && <Badge>Hidden</Badge>}
                      {a.allowQuantity && <Badge tone="gold">Up to {a.maxQuantity}</Badge>}
                    </p>
                    <p className="mt-0.5 truncate text-[13px] text-muted">
                      {a.description} · {a._count.services} service{a._count.services === 1 ? "" : "s"}
                      {a._count.packages > 0 && `, ${a._count.packages} single package${a._count.packages === 1 ? "" : "s"}`}
                    </p>
                  </div>
                  <span className="text-[15px] font-semibold whitespace-nowrap tabular-nums">
                    {formatMoney(a.price, settings.currency)}
                    {a.unitLabel && <span className="ml-1 text-[12px] font-normal text-muted">{a.unitLabel}</span>}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </>
  );
}
