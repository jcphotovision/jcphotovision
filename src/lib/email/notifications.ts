import "server-only";
import { prisma } from "../db";
import { bookingIcs } from "../ics";
import { computeDeposit } from "../pricing";
import { getSettings } from "../settings";
import { appUrl } from "../utils";
import { sendEmail } from "./send";
import {
  type BookingData,
  type Ctx,
  type InquiryData,
  type PaymentData,
  bookingApprovedEmail,
  bookingConfirmedEmail,
  bookingDeclinedEmail,
  bookingNotificationEmail,
  bookingRequestedEmail,
  bookingRequestNotificationEmail,
  customOfferEmail,
  inquiryNotificationEmail,
  inquiryReceivedEmail,
  paymentReceiptEmail,
  requestDeclinedEmail,
} from "./templates";

/*
 * Each function here is safe to call more than once: a dedupe key stops the same
 * notification from going out twice (webhook retries, double clicks). None of them throw.
 */

async function context(): Promise<Ctx & { studioEmail: string }> {
  const s = await getSettings();
  return {
    brand: { businessName: s.businessName, email: s.email, phone: s.phone, location: s.location },
    timezone: s.timezone,
    studioEmail: s.email,
  };
}

async function loadBooking(bookingId: string): Promise<BookingData | null> {
  const b = await prisma.booking.findUnique({
    where: { id: bookingId },
    include: { client: true, addOns: true, package: { select: { durationLabel: true } }, offer: { select: { durationLabel: true } } },
  });
  if (!b) return null;
  return {
    reference: b.reference,
    packageName: b.packageName,
    packagePrice: b.packagePrice,
    durationMinutes: Math.round((b.endAt.getTime() - b.startAt.getTime()) / 60_000),
    durationLabel: b.package?.durationLabel ?? b.offer?.durationLabel ?? null,
    discountLabel: b.discountLabel,
    discountAmount: b.discountAmount,
    addOns: b.addOns.map((a) => ({ name: a.name, quantity: a.quantity, total: a.total })),
    total: b.total,
    depositAmount: b.depositAmount,
    amountPaid: b.amountPaid,
    currency: b.currency,
    startAt: b.startAt,
    endAt: b.endAt,
    location: b.location,
    notes: b.notes,
    client: { name: b.client.name, email: b.client.email, phone: b.client.phone },
  };
}

async function loadPayment(paymentId: string): Promise<PaymentData | null> {
  const pay = await prisma.payment.findUnique({ where: { id: paymentId } });
  return pay ? { id: pay.id, amount: pay.amount, method: pay.method, provider: pay.provider, type: pay.type, paidAt: pay.paidAt } : null;
}

function toInquiryData(row: NonNullable<Awaited<ReturnType<typeof prisma.inquiry.findUnique>>>): InquiryData & { email: string } {
  const details = Array.isArray(row.details)
    ? row.details.flatMap((d) => {
        const o = d as { label?: unknown; value?: unknown } | null;
        return o && typeof o.label === "string" && typeof o.value === "string" && o.value.trim() ? [{ label: o.label, value: o.value }] : [];
      })
    : [];
  return { ...row, details };
}

/** Contact form: auto-reply to the client + heads-up to the studio. */
export async function notifyInquiryReceived(inquiryId: string) {
  try {
    const row = await prisma.inquiry.findUnique({ where: { id: inquiryId } });
    if (!row) return;
    const inq = toInquiryData(row);
    const ctx = await context();
    const toClient = inquiryReceivedEmail(inq, ctx);
    const toStudio = inquiryNotificationEmail(inq, ctx);
    await Promise.all([
      sendEmail({ kind: "inquiry_received", dedupeKey: `inquiry_received:${inq.id}`, to: inq.email, replyTo: ctx.studioEmail, inquiryId: inq.id, ...toClient }),
      sendEmail({ kind: "inquiry_notification", dedupeKey: `inquiry_notification:${inq.id}`, to: ctx.studioEmail, replyTo: inq.email, inquiryId: inq.id, ...toStudio }),
    ]);
  } catch (err) {
    console.error("[email] inquiry notification failed", err);
  }
}

/**
 * Booking confirmed (deposit paid online, recorded manually, or confirmed by the studio):
 * confirmation + receipt to the client with a calendar invite, and a heads-up to the studio.
 */
export async function notifyBookingConfirmed(bookingId: string, paymentId?: string) {
  try {
    const [booking, payment, row] = await Promise.all([
      loadBooking(bookingId),
      paymentId ? loadPayment(paymentId) : Promise.resolve(null),
      prisma.booking.findUnique({ where: { id: bookingId }, select: { reference: true, packageName: true, startAt: true, endAt: true, location: true } }),
    ]);
    if (!booking || !row) return;
    const ctx = await context();
    const ics = Buffer.from(bookingIcs(row, { businessName: ctx.brand.businessName, email: ctx.studioEmail })).toString("base64");
    const toClient = bookingConfirmedEmail(booking, payment, ctx);
    const toStudio = bookingNotificationEmail(booking, payment, ctx);
    await Promise.all([
      sendEmail({
        kind: "booking_confirmed",
        dedupeKey: `booking_confirmed:${bookingId}`,
        to: booking.client.email,
        replyTo: ctx.studioEmail,
        bookingId,
        attachments: [{ filename: `${booking.reference}.ics`, content: ics, contentType: "text/calendar" }],
        ...toClient,
      }),
      sendEmail({ kind: "booking_notification", dedupeKey: `booking_notification:${bookingId}`, to: ctx.studioEmail, replyTo: booking.client.email, bookingId, ...toStudio }),
    ]);
  } catch (err) {
    console.error("[email] booking notification failed", err);
  }
}

/** Receipt for a later payment (e.g. the balance recorded in the dashboard). */
export async function notifyPaymentReceipt(paymentId: string) {
  try {
    const payment = await prisma.payment.findUnique({ where: { id: paymentId }, select: { bookingId: true } });
    if (!payment?.bookingId) return;
    const [booking, pay] = await Promise.all([loadBooking(payment.bookingId), loadPayment(paymentId)]);
    if (!booking || !pay) return;
    const ctx = await context();
    await sendEmail({
      kind: "payment_receipt",
      dedupeKey: `payment_receipt:${paymentId}`,
      to: booking.client.email,
      replyTo: ctx.studioEmail,
      bookingId: payment.bookingId,
      ...paymentReceiptEmail(booking, pay, ctx),
    });
  } catch (err) {
    console.error("[email] receipt failed", err);
  }
}

/** A request for a service that needs approval: "request received" to the client, "please review" to the studio. */
export async function notifyBookingRequested(bookingId: string) {
  try {
    const booking = await loadBooking(bookingId);
    if (!booking) return;
    const ctx = await context();
    await Promise.all([
      sendEmail({ kind: "booking_requested", dedupeKey: `booking_requested:${bookingId}`, to: booking.client.email, replyTo: ctx.studioEmail, bookingId, ...bookingRequestedEmail(booking, ctx) }),
      sendEmail({
        kind: "booking_request_notification",
        dedupeKey: `booking_request_notification:${bookingId}`,
        to: ctx.studioEmail,
        replyTo: booking.client.email,
        bookingId,
        ...bookingRequestNotificationEmail(booking, ctx, appUrl(`/admin/bookings/${bookingId}`)),
      }),
    ]);
  } catch (err) {
    console.error("[email] booking request notification failed", err);
  }
}

export async function notifyBookingApproved(bookingId: string) {
  try {
    const [booking, row] = await Promise.all([loadBooking(bookingId), prisma.booking.findUnique({ where: { id: bookingId }, select: { holdExpiresAt: true } })]);
    if (!booking) return;
    const ctx = await context();
    await sendEmail({
      kind: "booking_approved",
      dedupeKey: `booking_approved:${bookingId}`,
      to: booking.client.email,
      replyTo: ctx.studioEmail,
      bookingId,
      ...bookingApprovedEmail(booking, row?.holdExpiresAt ?? null, ctx),
    });
  } catch (err) {
    console.error("[email] approval email failed", err);
  }
}

export async function notifyBookingDeclined(bookingId: string) {
  try {
    const [booking, row] = await Promise.all([loadBooking(bookingId), prisma.booking.findUnique({ where: { id: bookingId }, select: { declineReason: true } })]);
    if (!booking) return;
    const ctx = await context();
    await sendEmail({
      kind: "booking_declined",
      dedupeKey: `booking_declined:${bookingId}`,
      to: booking.client.email,
      replyTo: ctx.studioEmail,
      bookingId,
      ...bookingDeclinedEmail(booking, row?.declineReason ?? null, ctx),
    });
  } catch (err) {
    console.error("[email] decline email failed", err);
  }
}

/** Send (or re-send) a custom offer link. */
export async function notifyCustomOffer(offerId: string, resend = false) {
  try {
    const o = await prisma.customOffer.findUnique({ where: { id: offerId }, include: { service: { select: { name: true } } } });
    if (!o) return;
    const s = await getSettings();
    const ctx = await context();
    await sendEmail({
      kind: "custom_offer",
      dedupeKey: resend ? `custom_offer:${o.id}:${Date.now()}` : `custom_offer:${o.id}`,
      to: o.clientEmail,
      replyTo: ctx.studioEmail,
      inquiryId: o.inquiryId ?? undefined,
      ...customOfferEmail(
        {
          token: o.token,
          clientName: o.clientName,
          title: o.title,
          description: o.description,
          price: o.price,
          durationMinutes: o.durationMinutes,
          durationLabel: o.durationLabel,
          deposit: computeDeposit(o, o.price),
          currency: s.currency,
          // Stored as midnight after the last valid day; emails show the last day itself.
          expiresAt: o.expiresAt ? new Date(o.expiresAt.getTime() - 1) : null,
          serviceName: o.service?.name ?? null,
        },
        ctx,
      ),
    });
  } catch (err) {
    console.error("[email] offer email failed", err);
  }
}

export async function notifyRequestDeclined(inquiryId: string, message: string | null) {
  try {
    const row = await prisma.inquiry.findUnique({ where: { id: inquiryId } });
    if (!row) return;
    const ctx = await context();
    await sendEmail({
      kind: "request_declined",
      dedupeKey: `request_declined:${inquiryId}`,
      to: row.email,
      replyTo: ctx.studioEmail,
      inquiryId,
      ...requestDeclinedEmail(toInquiryData(row), message, ctx),
    });
  } catch (err) {
    console.error("[email] request decline failed", err);
  }
}
