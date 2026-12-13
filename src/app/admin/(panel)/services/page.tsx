import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowDown, ArrowUp, Copy, Eye, Plus } from "lucide-react";
import { ActionForm, SubmitButton } from "@/components/admin/action-form";
import { Badge, Card, EmptyState, Field, PageHeader } from "@/components/admin/ui";
import { SERVICE_MODE, SERVICE_STATUS, durationText, resolveDeposit, saleIsLive } from "@/lib/catalog";
import { prisma } from "@/lib/db";
import { centsToInput, formatMoney } from "@/lib/money";
import { depositLabel } from "@/lib/pricing";
import { getSettings } from "@/lib/settings";
import { cn } from "@/lib/utils";
import { duplicateService, moveService, saveBookingDefaults } from "./actions";

export const metadata: Metadata = { title: "Services" };

const STATUS_TONE = { DRAFT: "warning", PUBLISHED: "success", HIDDEN: "neutral", ARCHIVED: "neutral" } as const;

export default async function ServicesAdminPage({ searchParams }: { searchParams: Promise<{ view?: string }> }) {
  const { view } = await searchParams;
  const archived = view === "archived";
  const [settings, services, archivedCount] = await Promise.all([
    getSettings(),
    prisma.serviceCategory.findMany({
      where: archived ? { status: "ARCHIVED" } : { status: { not: "ARCHIVED" } },
      orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
      include: { packages: { orderBy: { sortOrder: "asc" }, include: { _count: { select: { bookings: true } } } } },
    }),
    prisma.serviceCategory.count({ where: { status: "ARCHIVED" } }),
  ]);
  const fmt = (c: number) => formatMoney(c, settings.currency);
  const now = new Date();

  return (
    <>
      <PageHeader
        title="Services"
        description="Each service is its own listing on the website, with its packages nested underneath. Everything here is editable."
        actions={
          <Link href="/admin/services/new" className="btn btn-primary btn-sm">
            <Plus className="h-4 w-4" /> New service
          </Link>
        }
      />

      <nav className="mb-5 flex gap-1.5">
        {[
          { href: "/admin/services", label: "Current", on: !archived },
          { href: "/admin/services?view=archived", label: `Archived${archivedCount ? ` (${archivedCount})` : ""}`, on: archived },
        ].map((t) => (
          <Link key={t.href} href={t.href} className={cn("rounded-full px-4 py-1.5 text-[13px] transition-colors", t.on ? "bg-ink text-white" : "bg-white text-ink-2 ring-1 ring-black/[0.06] hover:text-ink")}>
            {t.label}
          </Link>
        ))}
      </nav>

      {services.length === 0 ? (
        <EmptyState title={archived ? "No archived services" : "No services yet"}>
          {archived ? "Services you archive are kept here with their booking history." : "Create your first service to start taking bookings."}
        </EmptyState>
      ) : (
        <div className="space-y-6">
          {services.map((s, i) => (
            <Card key={s.id} padded={false}>
              <div className="flex flex-wrap items-center gap-4 border-b border-hairline px-5 py-4 md:px-6">
                <div className="relative h-14 w-20 shrink-0 overflow-hidden rounded-xl bg-mist">
                  {s.coverImage && <Image src={s.coverImage} alt="" fill sizes="80px" className="object-cover" />}
                </div>
                <div className="min-w-0 flex-1">
                  <Link href={`/admin/services/${s.id}`} className="text-[17px] font-semibold tracking-tight hover:underline">
                    {s.name}
                  </Link>
                  <p className="mt-1 flex flex-wrap items-center gap-1.5">
                    <Badge tone={STATUS_TONE[s.status]}>{SERVICE_STATUS[s.status].label}</Badge>
                    {s.mode !== "BOOKABLE" && <Badge tone="ink">{SERVICE_MODE[s.mode].label}</Badge>}
                    {s.bookingMode === "APPROVAL" && <Badge tone="gold">Manual approval</Badge>}
                    {s.customAvailability && <Badge>Own hours</Badge>}
                  </p>
                </div>
                <div className="flex items-center gap-1">
                  {!archived && (
                    <>
                      <form action={moveService.bind(null, s.id, "up")}>
                        <button className="flex h-8 w-8 items-center justify-center rounded-full text-muted hover:bg-mist hover:text-ink disabled:opacity-30" disabled={i === 0} aria-label={`Move ${s.name} up`}>
                          <ArrowUp className="h-4 w-4" />
                        </button>
                      </form>
                      <form action={moveService.bind(null, s.id, "down")}>
                        <button className="flex h-8 w-8 items-center justify-center rounded-full text-muted hover:bg-mist hover:text-ink disabled:opacity-30" disabled={i === services.length - 1} aria-label={`Move ${s.name} down`}>
                          <ArrowDown className="h-4 w-4" />
                        </button>
                      </form>
                    </>
                  )}
                  <Link href={`/services/${s.slug}?preview=1`} target="_blank" className="flex h-8 w-8 items-center justify-center rounded-full text-muted hover:bg-mist hover:text-ink" aria-label={`Preview ${s.name}`} title="Preview">
                    <Eye className="h-4 w-4" />
                  </Link>
                  <form action={duplicateService.bind(null, s.id)}>
                    <button className="flex h-8 w-8 items-center justify-center rounded-full text-muted hover:bg-mist hover:text-ink" aria-label={`Duplicate ${s.name}`} title="Duplicate">
                      <Copy className="h-4 w-4" />
                    </button>
                  </form>
                  <Link href={`/admin/services/${s.id}`} className="btn btn-outline btn-sm ml-1">
                    Edit
                  </Link>
                </div>
              </div>

              {s.mode !== "BOOKABLE" ? (
                <p className="px-6 py-4 text-[14px] text-muted">{SERVICE_MODE[s.mode].hint}.</p>
              ) : s.packages.length === 0 ? (
                <p className="px-6 py-4 text-[14px] text-muted">No packages yet.</p>
              ) : (
                <ul className="divide-y divide-hairline">
                  {s.packages.map((p) => {
                    const sale = saleIsLive(p, now);
                    return (
                      <li key={p.id}>
                        <Link href={`/admin/services/packages/${p.id}`} className={cn("flex items-center gap-4 px-6 py-3.5 hover:bg-mist/60", !p.isActive && "opacity-55")}>
                          <div className="min-w-0 flex-1">
                            <p className="flex flex-wrap items-center gap-2 text-[15px] font-medium">
                              {p.name}
                              {!p.isActive && <Badge>Paused</Badge>}
                              {sale && <Badge tone="gold">{p.saleLabel || "Promotion"}</Badge>}
                              {p.isFeatured && <Badge tone="ink">Featured</Badge>}
                            </p>
                            <p className="mt-0.5 truncate text-[13px] text-muted">
                              {durationText(p)} · {depositLabel(resolveDeposit(p, settings), fmt)}
                              {p.useDefaultDeposit ? " (default)" : ""} · {p._count.bookings} booking{p._count.bookings === 1 ? "" : "s"}
                            </p>
                          </div>
                          <span className="text-right text-[15px] font-semibold tabular-nums">
                            {sale && <span className="mr-2 text-[13px] font-normal text-faint line-through">{fmt(p.price)}</span>}
                            {fmt(sale ? p.salePrice! : p.price)}
                          </span>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              )}
              {s.mode === "BOOKABLE" && (
                <div className="border-t border-hairline px-6 py-3">
                  <Link href={`/admin/services/packages/new?service=${s.id}`} className="inline-flex items-center gap-1.5 text-[13px] text-muted hover:text-ink">
                    <Plus className="h-3.5 w-3.5" /> Add package
                  </Link>
                </div>
              )}
            </Card>
          ))}
        </div>
      )}

      <div id="defaults" className="scroll-mt-24" />
      <Card title="Booking defaults" className="mt-8">
        <ActionForm action={saveBookingDefaults} className="@container">
          <div className="grid gap-4 @lg:grid-cols-3">
            <Field label="Default deposit type">
              <select name="defaultDepositType" className="field" defaultValue={settings.defaultDepositType}>
                <option value="FIXED">Fixed amount</option>
                <option value="PERCENT">Percentage</option>
              </select>
            </Field>
            <Field label="Default deposit" hint={`Amount in ${settings.currency}, or a percentage`}>
              <input
                name="defaultDepositValue"
                className="field"
                inputMode="decimal"
                defaultValue={settings.defaultDepositType === "FIXED" ? centsToInput(settings.defaultDepositValue) : settings.defaultDepositValue}
              />
            </Field>
            <Field label="Pay deposit within" hint="hours after you approve a request">
              <input name="approvalPaymentHours" type="number" min={1} className="field" defaultValue={settings.approvalPaymentHours} />
            </Field>
          </div>
          <p className="mt-3 text-[13px] text-muted">Packages set to “Studio default” use this deposit. Packages with their own deposit are unaffected.</p>
          <SubmitButton className="btn-sm mt-4">Save defaults</SubmitButton>
        </ActionForm>
      </Card>
    </>
  );
}
