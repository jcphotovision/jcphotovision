import "server-only";
import { Prisma } from "@prisma/client";
import { prisma } from "../db";
import { appUrl } from "../utils";

export type EmailAttachment = { filename: string; content: string; contentType?: string };

export type EmailMessage = {
  kind: string;
  to: string;
  subject: string;
  html: string;
  text: string;
  replyTo?: string;
  attachments?: EmailAttachment[];
  /** Same key = same notification; a second send with this key is skipped. */
  dedupeKey?: string;
  bookingId?: string;
  inquiryId?: string;
};

/** True when a real provider is configured; otherwise emails are only logged for preview. */
export function emailDeliveryEnabled() {
  return !!process.env.RESEND_API_KEY;
}

function fromAddress() {
  return process.env.EMAIL_FROM || "Jasmine Gallery <onboarding@resend.dev>";
}

/**
 * Outbox pattern: the email is stored first, then delivered. If delivery fails the record
 * stays FAILED and can be retried from the dashboard — nothing is lost silently.
 * Never throws: a mail problem must not break a booking or a payment.
 */
export async function sendEmail(msg: EmailMessage): Promise<{ id: string | null; status: string }> {
  let logId: string;
  try {
    const log = await prisma.emailLog.create({
      data: {
        kind: msg.kind,
        dedupeKey: msg.dedupeKey,
        to: msg.to,
        replyTo: msg.replyTo,
        subject: msg.subject,
        html: msg.html,
        text: msg.text,
        attachments: msg.attachments?.length ? JSON.stringify(msg.attachments) : null,
        bookingId: msg.bookingId,
        inquiryId: msg.inquiryId,
      },
    });
    logId = log.id;
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") {
      return { id: null, status: "DUPLICATE" }; // already sent — e.g. a webhook retried
    }
    console.error("[email] could not queue", msg.kind, err);
    return { id: null, status: "ERROR" };
  }
  const status = await deliverEmail(logId);
  return { id: logId, status };
}

/** Deliver (or re-deliver) a stored email. Used by sendEmail and the dashboard's Retry button. */
export async function deliverEmail(logId: string): Promise<string> {
  const log = await prisma.emailLog.findUnique({ where: { id: logId } });
  if (!log) return "MISSING";
  if (log.status === "SENT") return "SENT";

  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    await prisma.emailLog.update({ where: { id: logId }, data: { status: "LOGGED", provider: "log", attempts: { increment: 1 } } });
    console.info(`[email] (not sent — no RESEND_API_KEY) "${log.subject}" → ${log.to}  preview: ${appUrl(`/admin/emails/${logId}`)}`);
    return "LOGGED";
  }

  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
        "Idempotency-Key": `jg-${logId}`,
      },
      body: JSON.stringify({
        from: fromAddress(),
        to: [log.to],
        subject: log.subject,
        html: log.html,
        text: log.text,
        reply_to: log.replyTo ?? undefined,
        attachments: log.attachments
          ? (JSON.parse(log.attachments) as EmailAttachment[]).map((a) => ({ filename: a.filename, content: a.content, content_type: a.contentType }))
          : undefined,
      }),
    });
    const body = (await res.json().catch(() => ({}))) as { id?: string; message?: string };
    if (!res.ok) throw new Error(body.message ?? `Resend responded ${res.status}`);
    await prisma.emailLog.update({
      where: { id: logId },
      data: { status: "SENT", provider: "resend", providerId: body.id ?? null, error: null, sentAt: new Date(), attempts: { increment: 1 } },
    });
    return "SENT";
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    console.error("[email] delivery failed", log.kind, message);
    await prisma.emailLog.update({
      where: { id: logId },
      data: { status: "FAILED", provider: "resend", error: message.slice(0, 500), attempts: { increment: 1 } },
    });
    return "FAILED";
  }
}
