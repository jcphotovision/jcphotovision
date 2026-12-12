import "server-only";
import Stripe from "stripe";
import type { CheckoutRequest, CheckoutResult, PaymentProvider } from "./types";

let client: Stripe | null = null;

export function getStripe(): Stripe {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) throw new Error("STRIPE_SECRET_KEY is not set");
  client ??= new Stripe(key);
  return client;
}

export const stripeProvider: PaymentProvider = {
  name: "stripe",

  async createCheckout(req: CheckoutRequest): Promise<CheckoutResult> {
    const stripe = getStripe();
    const session = await stripe.checkout.sessions.create({
      mode: "payment",
      customer_email: req.customerEmail,
      line_items: [
        {
          quantity: 1,
          price_data: {
            currency: req.currency.toLowerCase(),
            unit_amount: req.amount,
            product_data: { name: req.description },
          },
        },
      ],
      metadata: { ...req.metadata, paymentId: req.paymentId },
      payment_intent_data: { metadata: { ...req.metadata, paymentId: req.paymentId } },
      success_url: req.successUrl,
      cancel_url: req.cancelUrl,
      // Stripe requires at least 30 minutes.
      expires_at: Math.floor(Date.now() / 1000) + Math.max(30, req.expiresInMinutes) * 60,
    });
    if (!session.url) throw new Error("Stripe did not return a checkout URL");
    return { url: session.url, providerRef: session.id };
  },

  async isPaid(providerRef: string) {
    const session = await getStripe().checkout.sessions.retrieve(providerRef);
    return session.payment_status === "paid";
  },

  async expire(providerRef: string) {
    const stripe = getStripe();
    const session = await stripe.checkout.sessions.retrieve(providerRef);
    if (session.status === "open") await stripe.checkout.sessions.expire(providerRef);
  },
};
