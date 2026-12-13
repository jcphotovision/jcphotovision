import type { Metadata } from "next";
import Link from "next/link";
import { Plus } from "lucide-react";
import { Badge, Card, PageHeader } from "@/components/admin/ui";
import { prisma } from "@/lib/db";
import { getSettings } from "@/lib/settings";
import { formatDate } from "@/lib/time";

export const metadata: Metadata = { title: "Contracts" };

export default async function ContractsPage() {
  const [settings, templates] = await Promise.all([
    getSettings(),
    prisma.contractTemplate.findMany({
      orderBy: [{ isDefault: "desc" }, { name: "asc" }],
      include: { _count: { select: { services: true, packages: true, contracts: true } } },
    }),
  ]);
  return (
    <>
      <PageHeader
        title="Contracts"
        description="Clients read and sign an agreement while booking. Assign a different one to any service or package; everything else uses the default."
        actions={
          <Link href="/admin/contract/new" className="btn btn-primary btn-sm">
            <Plus className="h-4 w-4" /> New agreement
          </Link>
        }
      />
      <Card padded={false}>
        <ul className="divide-y divide-hairline">
          {templates.map((t) => (
            <li key={t.id}>
              <Link href={`/admin/contract/${t.id}`} className="flex items-center gap-4 px-6 py-4 hover:bg-mist/60">
                <div className="min-w-0 flex-1">
                  <p className="flex flex-wrap items-center gap-2 font-medium">
                    {t.name}
                    {t.isDefault && <Badge tone="ink">Default</Badge>}
                  </p>
                  <p className="mt-0.5 text-[13px] text-muted">
                    {t.isDefault ? "Used by every service without its own agreement" : `Assigned to ${t._count.services} service${t._count.services === 1 ? "" : "s"} and ${t._count.packages} package${t._count.packages === 1 ? "" : "s"}`} · {t._count.contracts} signed · updated {formatDate(t.updatedAt, settings.timezone, "medium")}
                  </p>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      </Card>
    </>
  );
}
