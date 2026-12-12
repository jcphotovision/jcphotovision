import type { Metadata } from "next";
import Link from "next/link";
import { revalidatePath } from "next/cache";
import { Badge, Card, EmptyState, PageHeader } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { getSettings } from "@/lib/settings";
import { formatDate, formatTime } from "@/lib/time";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Inquiries" };

async function setInquiryStatus(id: string, status: "NEW" | "REPLIED" | "ARCHIVED") {
  "use server";
  await requireAdmin();
  await prisma.inquiry.update({ where: { id }, data: { status } });
  revalidatePath("/admin", "layout");
}

const TABS = [
  { key: "NEW", label: "New" },
  { key: "REPLIED", label: "Replied" },
  { key: "ARCHIVED", label: "Archived" },
] as const;

export default async function InquiriesPage({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const { status = "NEW" } = await searchParams;
  const settings = await getSettings();
  const inquiries = await prisma.inquiry.findMany({
    where: { status: status as "NEW" | "REPLIED" | "ARCHIVED" },
    orderBy: { createdAt: "desc" },
  });

  return (
    <>
      <PageHeader title="Inquiries" description="Messages from the contact form." />
      <nav className="mb-5 flex gap-1.5">
        {TABS.map((t) => (
          <Link
            key={t.key}
            href={`/admin/inquiries?status=${t.key}`}
            className={cn("rounded-full px-4 py-1.5 text-[13px]", status === t.key ? "bg-ink text-white" : "bg-white text-ink-2 ring-1 ring-black/[0.06]")}
          >
            {t.label}
          </Link>
        ))}
      </nav>
      {inquiries.length === 0 ? (
        <Card padded={false}>
          <EmptyState title="Nothing here">New messages from your website will appear in this inbox.</EmptyState>
        </Card>
      ) : (
        <div className="space-y-4">
          {inquiries.map((q) => (
            <Card key={q.id}>
              <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
                <div className="min-w-0">
                  <p className="flex flex-wrap items-center gap-2 font-medium">
                    {q.name}
                    {q.service && <Badge tone="gold">{q.service}</Badge>}
                  </p>
                  <p className="mt-0.5 text-[13px] text-muted">
                    <a href={`mailto:${q.email}?subject=${encodeURIComponent(`Re: your enquiry to ${settings.businessName}`)}`} className="hover:underline">
                      {q.email}
                    </a>
                    {q.phone ? ` · ${q.phone}` : ""}
                    {q.eventDate ? ` · prefers ${q.eventDate}` : ""}
                  </p>
                  <p className="mt-3 max-w-3xl text-[15px] leading-relaxed whitespace-pre-line text-ink-2">{q.message}</p>
                  <p className="mt-3 text-[12px] text-faint">
                    {formatDate(q.createdAt, settings.timezone, "medium")} at {formatTime(q.createdAt, settings.timezone)}
                  </p>
                </div>
                <div className="flex shrink-0 gap-2">
                  {q.status !== "REPLIED" && (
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
