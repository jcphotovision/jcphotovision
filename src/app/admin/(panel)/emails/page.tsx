import type { Metadata } from "next";
import Link from "next/link";
import { Card, EmailStatusBadge, EmptyState, PageHeader } from "@/components/admin/ui";
import { prisma } from "@/lib/db";
import { emailDeliveryEnabled } from "@/lib/email/send";
import { getSettings } from "@/lib/settings";
import { formatDate, formatTime } from "@/lib/time";

export const metadata: Metadata = { title: "Emails" };

const KIND: Record<string, string> = {
  inquiry_received: "Inquiry auto-reply",
  inquiry_notification: "New inquiry (to you)",
  booking_confirmed: "Booking confirmation",
  booking_notification: "New booking (to you)",
  payment_receipt: "Payment receipt",
};

export default async function EmailsPage() {
  const [emails, settings] = await Promise.all([
    prisma.emailLog.findMany({
      orderBy: { createdAt: "desc" },
      take: 200,
      select: { id: true, kind: true, to: true, subject: true, status: true, createdAt: true },
    }),
    getSettings(),
  ]);
  const tz = settings.timezone;
  const live = emailDeliveryEnabled();
  const failed = emails.filter((e) => e.status === "FAILED").length;

  return (
    <>
      <PageHeader title="Emails" description="Every message the website sends to clients and to you." />

      {!live && (
        <div className="mb-6 rounded-2xl bg-warning-soft px-5 py-4 text-[14px] text-warning">
          <p className="font-medium">Sending is off — emails are saved here for preview only.</p>
          <p className="mt-1 opacity-90">Add <code className="rounded bg-white/60 px-1">RESEND_API_KEY</code> and <code className="rounded bg-white/60 px-1">EMAIL_FROM</code> to the environment to deliver them for real.</p>
        </div>
      )}
      {live && failed > 0 && (
        <div className="mb-6 rounded-2xl bg-danger-soft px-5 py-4 text-[14px] text-danger">
          {failed} email{failed === 1 ? "" : "s"} could not be delivered. Open {failed === 1 ? "it" : "one"} to see why and retry.
        </div>
      )}

      {emails.length === 0 ? (
        <Card>
          <EmptyState title="No emails yet">Inquiry replies, booking confirmations and receipts will appear here.</EmptyState>
        </Card>
      ) : (
        <Card padded={false}>
          <ul className="divide-y divide-hairline">
            {emails.map((e) => (
              <li key={e.id}>
                <Link href={`/admin/emails/${e.id}`} className="flex flex-col gap-1 px-5 py-4 transition-colors hover:bg-mist/60 sm:flex-row sm:items-center sm:gap-6">
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[14px] font-medium">{e.subject}</p>
                    <p className="mt-0.5 truncate text-[13px] text-muted">
                      {KIND[e.kind] ?? e.kind} · to {e.to}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-3 text-[12px] text-muted">
                    <span>
                      {formatDate(e.createdAt, tz, "short")} {formatTime(e.createdAt, tz)}
                    </span>
                    <EmailStatusBadge status={e.status} />
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        </Card>
      )}
    </>
  );
}
