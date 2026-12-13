"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import type { ActionState } from "@/components/admin/action-form";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { notifyBookingApproved, notifyBookingConfirmed, notifyBookingDeclined, notifyPaymentReceipt } from "@/lib/email/notifications";
import { getSettings } from "@/lib/settings";
import { emailDeliveryEnabled } from "@/lib/email/send";
import { toCents } from "@/lib/money";

function done(message: string): ActionState {
  return { ok: true, message, at: Date.now() };
}
function fail(message: string): ActionState {
  return { ok: false, message, at: Date.now() };
}

export async function setBookingStatus(bookingId: string, status: "CONFIRMED" | "COMPLETED" | "CANCELLED") {
  await requireAdmin();
  const booking = await prisma.booking.findUnique({ where: { id: bookingId } });
  if (!booking) return;
  await prisma.$transaction(async (tx) => {
    await tx.booking.update({
      where: { id: bookingId },
      data: {
        status,
        holdExpiresAt: null,
        confirmedAt: status === "CONFIRMED" && !booking.confirmedAt ? new Date() : undefined,
        cancelledAt: status === "CANCELLED" ? new Date() : null,
      },
    });
    if (status === "CANCELLED") {
      await tx.payment.updateMany({ where: { bookingId, status: "PENDING" }, data: { status: "FAILED" } });
    }
  });
  // "Confirm without deposit": the client still gets their confirmation + calendar invite.
  if (status === "CONFIRMED" && booking.status === "PENDING_PAYMENT") await notifyBookingConfirmed(bookingId);
  revalidatePath(`/admin/bookings/${bookingId}`);
  revalidatePath("/admin");
}

/** Approve a request: the client gets a link to pay the deposit (or is confirmed straight away when none is due). */
export async function approveBooking(bookingId: string) {
  await requireAdmin();
  const booking = await prisma.booking.findUnique({ where: { id: bookingId } });
  if (!booking || booking.status !== "REQUESTED") return;
  const settings = await getSettings();
  const now = new Date();
  if (booking.depositAmount <= 0) {
    await prisma.booking.update({ where: { id: bookingId }, data: { status: "CONFIRMED", approvedAt: now, confirmedAt: now } });
    await notifyBookingConfirmed(bookingId);
  } else {
    await prisma.booking.update({
      where: { id: bookingId },
      // The client gets the usual window to pay, but never past the session itself.
      data: {
        status: "PENDING_PAYMENT",
        approvedAt: now,
        holdExpiresAt: new Date(Math.min(now.getTime() + settings.approvalPaymentHours * 3_600_000, booking.startAt.getTime())),
      },
    });
    await notifyBookingApproved(bookingId);
  }
  revalidatePath(`/admin/bookings/${bookingId}`);
  revalidatePath("/admin");
}

export async function declineBooking(_prev: ActionState, formData: FormData): Promise<ActionState> {
  await requireAdmin();
  const bookingId = String(formData.get("bookingId") ?? "");
  const reason = String(formData.get("reason") ?? "").trim().slice(0, 1000) || null;
  const booking = await prisma.booking.findUnique({ where: { id: bookingId } });
  if (!booking || booking.status !== "REQUESTED") return fail("This request has already been handled.");
  await prisma.booking.update({ where: { id: bookingId }, data: { status: "DECLINED", declinedAt: new Date(), declineReason: reason } });
  if (formData.get("notify") === "on") await notifyBookingDeclined(bookingId);
  revalidatePath(`/admin/bookings/${bookingId}`);
  revalidatePath("/admin");
  return done("Request declined. The time is free again.");
}

const paymentSchema = z.object({
  bookingId: z.string(),
  amount: z.number().int().positive(),
  method: z.enum(["CASH", "BANK_TRANSFER", "CARD", "OTHER"]),
  type: z.enum(["DEPOSIT", "BALANCE", "OTHER"]),
  note: z.string().trim().max(300).optional(),
});

export async function recordPayment(_prev: ActionState, formData: FormData): Promise<ActionState> {
  await requireAdmin();
  const parsed = paymentSchema.safeParse({
    bookingId: formData.get("bookingId"),
    amount: toCents(formData.get("amount")),
    method: formData.get("method"),
    type: formData.get("type"),
    note: (formData.get("note") as string) || undefined,
  });
  if (!parsed.success) return fail("Enter a valid amount.");
  const { bookingId, amount, method, type, note } = parsed.data;

  const sendReceipt = formData.get("sendReceipt") === "on";
  const booking = await prisma.booking.findUnique({ where: { id: bookingId } });
  if (!booking) return fail("Booking not found.");
  if (booking.status === "CANCELLED") return fail("This booking is cancelled.");

  const { paymentId, confirmed } = await prisma.$transaction(async (tx) => {
    const payment = await tx.payment.create({
      data: {
        bookingId,
        clientId: booking.clientId,
        amount,
        currency: booking.currency,
        type,
        method,
        provider: "manual",
        status: "SUCCEEDED",
        note,
        paidAt: new Date(),
      },
    });
    const updated = await tx.booking.update({ where: { id: bookingId }, data: { amountPaid: { increment: amount } } });
    if (updated.status === "PENDING_PAYMENT") {
      await tx.booking.update({ where: { id: bookingId }, data: { status: "CONFIRMED", confirmedAt: new Date(), holdExpiresAt: null } });
      await tx.payment.updateMany({ where: { bookingId, status: "PENDING" }, data: { status: "FAILED" } });
      return { paymentId: payment.id, confirmed: true };
    }
    return { paymentId: payment.id, confirmed: false };
  });

  if (sendReceipt) {
    if (confirmed) await notifyBookingConfirmed(bookingId, paymentId);
    else await notifyPaymentReceipt(paymentId);
  }
  revalidatePath(`/admin/bookings/${bookingId}`);
  revalidatePath("/admin");
  if (!sendReceipt) return done("Payment recorded.");
  return done(
    emailDeliveryEnabled()
      ? "Payment recorded and a receipt was emailed to the client."
      : "Payment recorded. The receipt is in Emails (sending is off until RESEND_API_KEY is set).",
  );
}

/**
 * Void a payment that was recorded by mistake. Only manual entries can be voided here —
 * card payments must be refunded at the payment provider. The record is kept (struck through)
 * so the history stays honest; to correct an amount, void it and record the right one.
 */
export async function voidPayment(_prev: ActionState, formData: FormData): Promise<ActionState> {
  await requireAdmin();
  const paymentId = String(formData.get("paymentId") ?? "");
  const payment = await prisma.payment.findUnique({ where: { id: paymentId } });
  if (!payment || !payment.bookingId) return fail("Payment not found.");
  if (payment.provider !== "manual") return fail("Online card payments can't be voided here — refund them in Stripe instead.");
  if (payment.status !== "SUCCEEDED") return fail("This payment is already voided.");

  const bookingId = payment.bookingId;
  await prisma.$transaction(async (tx) => {
    const flipped = await tx.payment.updateMany({ where: { id: paymentId, status: "SUCCEEDED" }, data: { status: "VOIDED", voidedAt: new Date() } });
    if (flipped.count === 0) return;
    const booking = await tx.booking.findUniqueOrThrow({ where: { id: bookingId }, select: { amountPaid: true } });
    await tx.booking.update({ where: { id: bookingId }, data: { amountPaid: Math.max(0, booking.amountPaid - payment.amount) } });
  });
  revalidatePath(`/admin/bookings/${bookingId}`);
  revalidatePath("/admin");
  return done("Payment voided. Record the correct amount if needed.");
}

export async function saveInternalNotes(_prev: ActionState, formData: FormData): Promise<ActionState> {
  await requireAdmin();
  const id = String(formData.get("bookingId"));
  const notes = String(formData.get("internalNotes") ?? "").slice(0, 5000);
  await prisma.booking.update({ where: { id }, data: { internalNotes: notes || null } });
  revalidatePath(`/admin/bookings/${id}`);
  return done("Notes saved.");
}
