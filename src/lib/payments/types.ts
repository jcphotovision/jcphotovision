export type CheckoutRequest = {
  paymentId: string;
  amount: number; // minor units
  currency: string;
  description: string;
  customerEmail: string;
  successUrl: string;
  cancelUrl: string;
  expiresInMinutes: number;
  metadata: Record<string, string>;
};

export type CheckoutResult = { url: string; providerRef: string };

export interface PaymentProvider {
  readonly name: "mock" | "stripe";
  createCheckout(req: CheckoutRequest): Promise<CheckoutResult>;
  /** Returns true when the provider reports this checkout as paid. */
  isPaid(providerRef: string): Promise<boolean>;
  /** Invalidate an open checkout so it can no longer be paid. */
  expire(providerRef: string): Promise<void>;
}
