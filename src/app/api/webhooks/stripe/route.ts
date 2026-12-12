import type Stripe from "stripe";
import { prisma } from "@/lib/db";
import { markPaymentSucceeded } from "@/lib/payments";
import { getStripe } from "@/lib/payments/stripe";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const signature = req.headers.get("stripe-signature");
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!signature || !secret) return new Response("Webhook not configured", { status: 400 });

  let event: Stripe.Event;
  try {
    event = getStripe().webhooks.constructEvent(await req.text(), signature, secret);
  } catch (err) {
    console.error("[stripe] invalid webhook signature", err);
    return new Response("Invalid signature", { status: 400 });
  }

  switch (event.type) {
    case "checkout.session.completed":
    case "checkout.session.async_payment_succeeded": {
      const session = event.data.object;
      if (session.payment_status !== "paid") break;
      const payment = await prisma.payment.findUnique({ where: { providerRef: session.id } });
      if (payment) await markPaymentSucceeded(payment.id);
      break;
    }
    case "checkout.session.expired":
    case "checkout.session.async_payment_failed": {
      const session = event.data.object;
      await prisma.payment.updateMany({ where: { providerRef: session.id, status: "PENDING" }, data: { status: "FAILED" } });
      break;
    }
  }

  return Response.json({ received: true });
}
