import "server-only";
import { prisma } from "../db";
import { notifyBookingConfirmed, notifyPaymentReceipt } from "../email/notifications";
import { stripeProvider } from "./stripe";
import type { CheckoutRequest, PaymentProvider } from "./types";

/** Development provider: redirects to a local simulated checkout page. */
const mockProvider: PaymentProvider = {
  name: "mock",
  async createCheckout(req: CheckoutRequest) {
    return { url: `/checkout/mock/${req.paymentId}`, providerRef: `mock_${req.paymentId}` };
  },
  async isPaid() {
    return false;
  },
  async expire() {},
};

export function getPaymentProvider(): PaymentProvider {
  return process.env.PAYMENT_PROVIDER === "stripe" ? stripeProvider : mockProvider;
}

export function providerByName(name: string): PaymentProvider | null {
  if (name === "stripe") return stripeProvider;
  if (name === "mock") return mockProvider;
  return null;
}

/**
 * Mark a payment as succeeded and roll it into its booking.
 * Idempotent: safe to call from webhooks, redirects and retries.
 */
export async function markPaymentSucceeded(paymentId: string): Promise<boolean> {
  const result = await prisma.$transaction(async (tx) => {
    const updated = await tx.payment.updateMany({
      where: { id: paymentId, status: "PENDING" },
      data: { status: "SUCCEEDED", paidAt: new Date() },
    });
    if (updated.count === 0) return null;

    const payment = await tx.payment.findUniqueOrThrow({ where: { id: paymentId } });
    let confirmedBooking = false;
    if (payment.bookingId) {
      const booking = await tx.booking.update({
        where: { id: payment.bookingId },
        data: { amountPaid: { increment: payment.amount } },
      });
      if (booking.status === "PENDING_PAYMENT") {
        await tx.booking.update({
          where: { id: booking.id },
          data: { status: "CONFIRMED", confirmedAt: new Date(), holdExpiresAt: null },
        });
        confirmedBooking = true;
      }
    }
    if (payment.invoiceId) {
      const invoice = await tx.invoice.update({
        where: { id: payment.invoiceId },
        data: { amountPaid: { increment: payment.amount } },
      });
      await tx.invoice.update({
        where: { id: invoice.id },
        data: { status: invoice.amountPaid >= invoice.total ? "PAID" : "PARTIALLY_PAID" },
      });
    }
    return { bookingId: payment.bookingId, confirmedBooking };
  });
  if (!result) return false;

  // Only the call that actually flipped the payment gets here, so emails go out once.
  if (result.bookingId) {
    if (result.confirmedBooking) await notifyBookingConfirmed(result.bookingId, paymentId);
    else await notifyPaymentReceipt(paymentId);
  }
  return true;
}

/** Ask the provider whether a pending payment has completed (fallback when a webhook is late). */
export async function syncPaymentStatus(paymentId: string) {
  const payment = await prisma.payment.findUnique({ where: { id: paymentId } });
  if (!payment || payment.status !== "PENDING" || !payment.providerRef) return;
  const provider = providerByName(payment.provider);
  if (!provider || provider.name === "mock") return;
  try {
    if (await provider.isPaid(payment.providerRef)) await markPaymentSucceeded(payment.id);
  } catch (err) {
    console.error("[payments] sync failed", err);
  }
}
