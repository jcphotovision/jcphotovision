import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Badge, Card, PageHeader } from "@/components/admin/ui";
import { prisma } from "@/lib/db";
import { formatMoney } from "@/lib/money";
import { depositLabel } from "@/lib/pricing";
import { getSettings } from "@/lib/settings";
import { formatDuration } from "@/lib/time";

export const metadata: Metadata = { title: "Packages" };

export default async function PackagesPage() {
  const [settings, categories] = await Promise.all([
    getSettings(),
    prisma.serviceCategory.findMany({
      orderBy: { sortOrder: "asc" },
      include: { packages: { orderBy: { sortOrder: "asc" }, include: { _count: { select: { bookings: true } } } } },
    }),
  ]);
  const fmt = (c: number) => formatMoney(c, settings.currency);

  return (
    <>
      <PageHeader
        title="Packages"
        description="Edit prices, inclusions and deposits — changes go live on the website instantly."
        actions={
          <>
            <Link href="/admin/packages/categories/new" className="btn btn-outline btn-sm">New category</Link>
            <Link href="/admin/packages/new" className="btn btn-primary btn-sm">New package</Link>
          </>
        }
      />

      <div className="space-y-6">
        {categories.map((cat) => (
          <Card
            key={cat.id}
            padded={false}
            title={
              <span className="flex items-center gap-2">
                {cat.name}
                {!cat.isActive && <Badge>Hidden</Badge>}
              </span>
            }
            action={<Link href={`/admin/packages/categories/${cat.id}`} className="text-[13px] text-muted hover:text-ink">Edit category</Link>}
          >
            {cat.packages.length === 0 ? (
              <p className="px-6 py-8 text-[14px] text-muted">No packages in this category yet.</p>
            ) : (
              <ul className="divide-y divide-hairline">
                {cat.packages.map((p) => (
                  <li key={p.id}>
                    <Link href={`/admin/packages/${p.id}`} className="flex items-center gap-4 px-6 py-4 hover:bg-mist/60">
                      <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-xl bg-mist">
                        {p.coverImage && <Image src={p.coverImage} alt="" fill sizes="56px" className="object-cover" />}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="flex flex-wrap items-center gap-2 font-medium">
                          {p.name}
                          {p.isFeatured && <Badge tone="gold">Featured</Badge>}
                          {!p.isActive && <Badge>Hidden</Badge>}
                        </p>
                        <p className="mt-0.5 truncate text-[13px] text-muted">
                          {formatDuration(p.durationMinutes)} · {depositLabel(p, fmt)} · {p._count.bookings} booking{p._count.bookings === 1 ? "" : "s"}
                        </p>
                      </div>
                      <span className="text-[15px] font-semibold tabular-nums">{fmt(p.price)}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        ))}
      </div>
    </>
  );
}
