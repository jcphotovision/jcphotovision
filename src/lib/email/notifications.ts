import "server-only";
import { prisma } from "../db";
import { bookingIcs } from "../ics";
import { getSettings } from "../settings";
import { sendEmail } from "./send";
import {
  type BookingData,
  type Ctx,
  type PaymentData,
  bookingConfirmedEmail,
  bookingNotificationEmail,
  inquiryNotificationEmail,
  inquiryReceivedEmail,
  paymentReceiptEmail,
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
    include: { client: true, addOns: true, package: { select: { durationMinutes: true } } },
  });
  if (!b) return null;
  return {
    reference: b.reference,
    packageName: b.packageName,
    packagePrice: b.packagePrice,
    durationMinutes: b.package.durationMinutes,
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

/** Contact form: auto-reply to the client + heads-up to the studio. */
export async function notifyInquiryReceived(inquiryId: string) {
  try {
    const inq = await prisma.inquiry.findUnique({ where: { id: inquiryId } });
    if (!inq) return;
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
