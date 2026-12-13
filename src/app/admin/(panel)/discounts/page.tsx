import type { Metadata } from "next";
import Link from "next/link";
import { Plus } from "lucide-react";
import { Badge, Card, EmptyState, PageHeader } from "@/components/admin/ui";
import { prisma } from "@/lib/db";
import { formatMoney } from "@/lib/money";
import { getSettings } from "@/lib/settings";
import { addDaysToKey, dateKeyInTz, formatDateKey } from "@/lib/time";

export const metadata: Metadata = { title: "Discount codes" };

export default async function DiscountsPage() {
  const [settings, codes] = await Promise.all([
    getSettings(),
    prisma.discountCode.findMany({
      orderBy: [{ isActive: "desc" }, { createdAt: "desc" }],
      include: {
        services: { select: { name: true } },
        packages: { select: { name: true, category: { select: { name: true } } } },
        _count: { select: { bookings: { where: { status: { notIn: ["CANCELLED", "DECLINED"] } } } } },
      },
    }),
  ]);
  const tz = settings.timezone;
  const now = new Date();

  return (
    <>
      <PageHeader
        title="Discount codes"
        description="Codes clients enter at checkout — graduation discounts, student promotions, seasonal offers. For a price shown to everyone, set a promotional price on the package instead."
        actions={
          <Link href="/admin/discounts/new" className="btn btn-primary btn-sm">
            <Plus className="h-4 w-4" /> New code
          </Link>
        }
      />
      <Card padded={false}>
        {codes.length === 0 ? (
          <EmptyState title="No discount codes yet">Create one to offer a percentage or fixed amount off.</EmptyState>
        ) : (
          <ul className="divide-y divide-hairline">
            {codes.map((c) => {
              const state = !c.isActive
                ? { label: "Off", tone: "neutral" as const }
                : c.endsAt && c.endsAt <= now
                  ? { label: "Expired", tone: "neutral" as const }
                  : c.startsAt && c.startsAt > now
                    ? { label: "Scheduled", tone: "warning" as const }
                    : c.maxRedemptions != null && c._count.bookings >= c.maxRedemptions
                      ? { label: "Used up", tone: "neutral" as const }
                      : { label: "Active", tone: "success" as const };
              const scope = c.appliesToAll
                ? "All sessions"
                : [...c.services.map((s) => s.name), ...c.packages.map((p) => `${p.category.name} — ${p.name}`)].join(", ");
              return (
                <li key={c.id}>
                  <Link href={`/admin/discounts/${c.id}`} className="flex items-center gap-4 px-6 py-4 hover:bg-mist/60">
                    <div className="min-w-0 flex-1">
                      <p className="flex flex-wrap items-center gap-2">
                        <code className="rounded-md bg-mist px-2 py-0.5 text-[14px] font-semibold">{c.code}</code>
                        <Badge tone={state.tone}>{state.label}</Badge>
                        {c.description && <span className="text-[14px] text-ink-2">{c.description}</span>}
                      </p>
                      <p className="mt-1 truncate text-[13px] text-muted">
                        {scope}
                        {c.startsAt && ` · from ${formatDateKey(dateKeyInTz(c.startsAt, tz), "medium")}`}
                        {c.endsAt && ` · until ${formatDateKey(addDaysToKey(dateKeyInTz(c.endsAt, tz), -1), "medium")}`}
                        {` · used ${c._count.bookings}${c.maxRedemptions != null ? ` of ${c.maxRedemptions}` : ""}`}
                      </p>
                    </div>
                    <span className="text-[15px] font-semibold whitespace-nowrap">{c.type === "PERCENT" ? `${c.value}% off` : `${formatMoney(c.value, settings.currency)} off`}</span>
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
