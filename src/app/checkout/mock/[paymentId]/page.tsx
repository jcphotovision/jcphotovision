import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Lock } from "lucide-react";
import { prisma } from "@/lib/db";
import { formatMoney } from "@/lib/money";
import { markPaymentSucceeded } from "@/lib/payments";
import { getSettings } from "@/lib/settings";

export const metadata: Metadata = { title: "Test checkout", robots: { index: false } };
export const dynamic = "force-dynamic";

/** Simulated checkout used when PAYMENT_PROVIDER=mock (local development only). */
export default async function MockCheckoutPage({ params }: { params: Promise<{ paymentId: string }> }) {
  if (process.env.PAYMENT_PROVIDER === "stripe") notFound();
  const { paymentId } = await params;
  const payment = await prisma.payment.findUnique({
    where: { id: paymentId },
    include: { booking: { select: { reference: true, packageName: true } } },
  });
  if (!payment || payment.provider !== "mock" || !payment.booking) notFound();
  const reference = payment.booking.reference;
  if (payment.status !== "PENDING") redirect(`/book/confirmation/${reference}`);
  const settings = await getSettings();

  async function pay() {
    "use server";
    if (process.env.PAYMENT_PROVIDER === "stripe") return;
    await markPaymentSucceeded(paymentId);
    redirect(`/book/confirmation/${reference}`);
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-mist px-5 py-16">
      <div className="w-full max-w-md">
        <p className="mb-4 text-center">
          <span className="rounded-full bg-warning-soft px-3 py-1 text-[12px] font-medium text-warning">Demo mode · simulated payment</span>
        </p>
        <div className="rounded-3xl bg-surface p-8 shadow-[0_24px_60px_-24px_rgba(0,0,0,0.18)] md:p-10">
          <p className="font-serif text-2xl">{settings.businessName}</p>
          <p className="mt-6 text-[14px] text-muted">{payment.booking.packageName} — deposit</p>
          <p className="mt-1 text-5xl font-semibold tracking-tight">{formatMoney(payment.amount, payment.currency)}</p>
          <p className="mt-1 text-[13px] text-faint">Booking {reference}</p>

          <div className="mt-8 rounded-2xl bg-mist p-5 text-[14px] leading-relaxed text-ink-2">
            This is a demo of the booking flow. In the live site, this step is a secure card payment with Stripe. Here, no card
            details are collected and no money moves — the booking, confirmation and emails all work as they will for real.
          </div>

          <form action={pay} className="mt-8">
            <button type="submit" className="btn btn-primary btn-lg w-full">
              <Lock className="h-4 w-4" /> Simulate successful payment
            </button>
          </form>
          <Link href={`/book/confirmation/${reference}?cancelled=1`} className="mt-4 block text-center text-[14px] text-muted hover:text-ink">
            Cancel and return
          </Link>
        </div>
      </div>
    </main>
  );
}
