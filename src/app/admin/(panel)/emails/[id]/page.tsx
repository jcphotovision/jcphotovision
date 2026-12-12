import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ActionForm, SubmitButton } from "@/components/admin/action-form";
import { Card, EmailStatusBadge, PageHeader } from "@/components/admin/ui";
import { prisma } from "@/lib/db";
import { getSettings } from "@/lib/settings";
import { formatDate, formatTime } from "@/lib/time";
import { retryEmail } from "../actions";

export const metadata: Metadata = { title: "Email" };

export default async function EmailPreviewPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [email, settings] = await Promise.all([prisma.emailLog.findUnique({ where: { id } }), getSettings()]);
  if (!email) notFound();
  const tz = settings.timezone;
  const attachments = email.attachments ? (JSON.parse(email.attachments) as { filename: string }[]) : [];
  const booking = email.bookingId ? await prisma.booking.findUnique({ where: { id: email.bookingId }, select: { id: true, reference: true } }) : null;

  return (
    <>
      <PageHeader back={{ href: "/admin/emails", label: "Emails" }} title={email.subject} description={<EmailStatusBadge status={email.status} />} />

      <div className="grid gap-6 lg:grid-cols-[1fr_300px]">
        <Card padded={false} className="overflow-hidden">
          {/* sandboxed: the stored HTML can never run scripts inside the dashboard */}
          <iframe title="Email preview" sandbox="" srcDoc={email.html} className="h-[78vh] w-full bg-mist" />
        </Card>

        <div className="space-y-6">
          <Card title="Details">
            <dl className="space-y-3 text-[13px]">
              <div>
                <dt className="text-muted">To</dt>
                <dd className="break-all">{email.to}</dd>
              </div>
              {email.replyTo && (
                <div>
                  <dt className="text-muted">Replies go to</dt>
                  <dd className="break-all">{email.replyTo}</dd>
                </div>
              )}
              <div>
                <dt className="text-muted">Created</dt>
                <dd>
                  {formatDate(email.createdAt, tz, "medium")}, {formatTime(email.createdAt, tz)}
                </dd>
              </div>
              {email.sentAt && (
                <div>
                  <dt className="text-muted">Delivered to provider</dt>
                  <dd>
                    {formatDate(email.sentAt, tz, "medium")}, {formatTime(email.sentAt, tz)}
                  </dd>
                </div>
              )}
              {attachments.length > 0 && (
                <div>
                  <dt className="text-muted">Attachments</dt>
                  <dd>{attachments.map((a) => a.filename).join(", ")}</dd>
                </div>
              )}
              {booking && (
                <div>
                  <dt className="text-muted">Booking</dt>
                  <dd>
                    <Link href={`/admin/bookings/${booking.id}`} className="underline">
                      {booking.reference}
                    </Link>
                  </dd>
                </div>
              )}
              <div>
                <dt className="text-muted">Attempts</dt>
                <dd>{email.attempts}</dd>
              </div>
            </dl>
          </Card>

          {email.error && (
            <Card title={email.status === "FAILED" ? "Delivery error" : "Note"}>
              <p className={email.status === "FAILED" ? "font-mono text-[12px] break-words text-danger" : "text-[13px] text-muted"}>{email.error}</p>
            </Card>
          )}

          {(email.status === "FAILED" || (email.status === "LOGGED" && email.provider !== "skipped")) && (
            <Card title={email.status === "FAILED" ? "Try again" : "Send for real"}>
              <p className="text-[13px] text-muted">
                {email.status === "FAILED"
                  ? "Fix the problem above (often the sender domain isn't verified yet), then retry."
                  : "This email was saved while sending was off. Once RESEND_API_KEY is set you can send it now."}
              </p>
              <ActionForm action={retryEmail} className="mt-4">
                <input type="hidden" name="id" value={email.id} />
                <SubmitButton className="btn-sm">{email.status === "FAILED" ? "Retry" : "Send now"}</SubmitButton>
              </ActionForm>
            </Card>
          )}

          <Card title="Plain-text version">
            <pre className="max-h-72 overflow-auto font-sans text-[12px] whitespace-pre-wrap text-ink-2">{email.text}</pre>
          </Card>
        </div>
      </div>
    </>
  );
}
