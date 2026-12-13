import type { Metadata } from "next";
import Link from "next/link";
import type { InquiryKind, InquiryStatus, Prisma } from "@prisma/client";
import { Badge, Card, EmptyState, PageHeader } from "@/components/admin/ui";
import { prisma } from "@/lib/db";
import { getSettings } from "@/lib/settings";
import { formatDate, formatTime } from "@/lib/time";
import { cn } from "@/lib/utils";
import { setInquiryStatus } from "./actions";
import { KIND, STATUS } from "./labels";

export const metadata: Metadata = { title: "Inquiries" };

const TABS: { key: InquiryStatus; label: string }[] = [
  { key: "NEW", label: "New" },
  { key: "REPLIED", label: "Replied" },
  { key: "APPROVED", label: "Offer sent" },
  { key: "DECLINED", label: "Declined" },
  { key: "ARCHIVED", label: "Archived" },
];

export default async function InquiriesPage({ searchParams }: { searchParams: Promise<{ status?: string; kind?: string }> }) {
  const sp = await searchParams;
  const status = (TABS.find((t) => t.key === sp.status)?.key ?? "NEW") as InquiryStatus;
  const kind = sp.kind && sp.kind in KIND ? (sp.kind as InquiryKind) : undefined;
  const settings = await getSettings();
  const where: Prisma.InquiryWhereInput = { status, ...(kind ? { kind } : {}) };
  const [inquiries, counts] = await Promise.all([
    prisma.inquiry.findMany({ where, orderBy: { createdAt: "desc" }, include: { _count: { select: { offers: true } } } }),
    prisma.inquiry.groupBy({ by: ["kind"], where: { status }, _count: true }),
  ]);
  const count = (k: InquiryKind) => counts.find((c) => c.kind === k)?._count ?? 0;
  const href = (o: { status?: string; kind?: string }) => {
    const q = new URLSearchParams({ status: o.status ?? status, ...(o.kind ? { kind: o.kind } : {}) });
    return `/admin/inquiries?${q}`;
  };

  return (
    <>
      <PageHeader title="Inquiries" description="Messages, quote requests, consultation requests and collaboration requests from the website." />
      <nav className="no-scrollbar -mx-5 mb-3 flex gap-1.5 overflow-x-auto px-5 md:mx-0 md:px-0">
        {TABS.map((t) => (
          <Link key={t.key} href={href({ status: t.key, kind })} className={cn("shrink-0 rounded-full px-4 py-1.5 text-[13px]", status === t.key ? "bg-ink text-white" : "bg-white text-ink-2 ring-1 ring-black/[0.06]")}>
            {t.label}
          </Link>
        ))}
      </nav>
      <nav className="mb-5 flex flex-wrap gap-x-4 gap-y-1 text-[13px]">
        <Link href={href({})} className={cn(!kind ? "font-medium text-ink" : "text-muted hover:text-ink")}>
          All
        </Link>
        {(Object.keys(KIND) as InquiryKind[]).map((k) => (
          <Link key={k} href={href({ kind: k })} className={cn(kind === k ? "font-medium text-ink" : "text-muted hover:text-ink")}>
            {KIND[k].plural} <span className="text-faint">{count(k)}</span>
          </Link>
        ))}
      </nav>

      {inquiries.length === 0 ? (
        <Card padded={false}>
          <EmptyState title="Nothing here">New messages and requests from your website will appear in this inbox.</EmptyState>
        </Card>
      ) : (
        <div className="space-y-4">
          {inquiries.map((q) => (
            <Card key={q.id}>
              <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
                <Link href={`/admin/inquiries/${q.id}`} className="group min-w-0">
                  <p className="flex flex-wrap items-center gap-2 font-medium">
                    <span className="group-hover:underline">{q.name}</span>
                    {q.kind !== "GENERAL" && <Badge tone={KIND[q.kind].tone}>{KIND[q.kind].label}</Badge>}
                    {q.service && <Badge>{q.service}</Badge>}
                    {q._count.offers > 0 && <Badge tone="success">Offer sent</Badge>}
                  </p>
                  <p className="mt-0.5 text-[13px] text-muted">
                    {q.email}
                    {q.phone ? ` · ${q.phone}` : ""}
                    {q.eventDate ? ` · ${q.eventDate}` : ""}
                  </p>
                  <p className="mt-3 line-clamp-3 max-w-3xl text-[15px] leading-relaxed whitespace-pre-line text-ink-2">{q.message}</p>
                  <p className="mt-3 text-[12px] text-faint">
                    {formatDate(q.createdAt, settings.timezone, "medium")} at {formatTime(q.createdAt, settings.timezone)} · {STATUS[q.status]}
                  </p>
                </Link>
                <div className="flex shrink-0 gap-2">
                  <Link href={`/admin/inquiries/${q.id}`} className="btn btn-primary btn-sm">
                    Open
                  </Link>
                  {q.status === "NEW" && (
                    <form action={setInquiryStatus.bind(null, q.id, "REPLIED")}>
                      <button className="btn btn-outline btn-sm">Mark replied</button>
                    </form>
                  )}
                  {q.status !== "ARCHIVED" ? (
                    <form action={setInquiryStatus.bind(null, q.id, "ARCHIVED")}>
                      <button className="btn btn-outline btn-sm">Archive</button>
                    </form>
                  ) : (
                    <form action={setInquiryStatus.bind(null, q.id, "NEW")}>
                      <button className="btn btn-outline btn-sm">Move to inbox</button>
                    </form>
                  )}
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </>
  );
}
