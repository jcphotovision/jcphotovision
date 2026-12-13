// Pure pricing logic shared by the booking wizard (preview) and the server (source of truth).

export type PricedPackage = {
  /** The price the client pays for the package — after any live promotional price. */
  price: number;
  depositType: "PERCENT" | "FIXED";
  depositValue: number;
};

export type PricedAddOn = {
  id: string;
  name: string;
  price: number;
  allowQuantity: boolean;
  maxQuantity: number;
};

export type AddOnSelection = { id: string; quantity: number };

export type QuoteLine = { addOnId: string; name: string; unitPrice: number; quantity: number; total: number };

export type QuoteDiscount = { type: "PERCENT" | "FIXED"; value: number; label: string };

export type Quote = {
  packagePrice: number;
  lines: QuoteLine[];
  addOnsTotal: number;
  /** Package + add-ons, before any discount code. */
  subtotal: number;
  discount: number;
  discountLabel: string | null;
  total: number;
  deposit: number;
  balance: number;
};

export function clampQuantity(addOn: PricedAddOn, qty: number): number {
  const max = addOn.allowQuantity ? Math.max(1, addOn.maxQuantity) : 1;
  return Math.min(Math.max(1, Math.floor(qty) || 1), max);
}

export function computeDeposit(pkg: Pick<PricedPackage, "depositType" | "depositValue">, total: number): number {
  if (total <= 0) return 0;
  if (pkg.depositType === "FIXED") return Math.min(Math.max(pkg.depositValue, 0), total);
  const pct = Math.min(Math.max(pkg.depositValue, 0), 100);
  return Math.round((total * pct) / 100);
}

export function discountAmount(discount: QuoteDiscount | null | undefined, subtotal: number): number {
  if (!discount || subtotal <= 0) return 0;
  const raw = discount.type === "PERCENT" ? Math.round((subtotal * Math.min(Math.max(discount.value, 0), 100)) / 100) : discount.value;
  return Math.min(Math.max(raw, 0), subtotal);
}

export function computeQuote(
  pkg: PricedPackage,
  available: PricedAddOn[],
  selections: AddOnSelection[],
  discount?: QuoteDiscount | null,
): Quote {
  const byId = new Map(available.map((a) => [a.id, a]));
  const seen = new Set<string>();
  const lines: QuoteLine[] = [];
  for (const sel of selections) {
    const addOn = byId.get(sel.id);
    if (!addOn || seen.has(sel.id)) continue;
    seen.add(sel.id);
    const quantity = clampQuantity(addOn, sel.quantity);
    lines.push({ addOnId: addOn.id, name: addOn.name, unitPrice: addOn.price, quantity, total: addOn.price * quantity });
  }
  const addOnsTotal = lines.reduce((s, l) => s + l.total, 0);
  const subtotal = pkg.price + addOnsTotal;
  const off = discountAmount(discount, subtotal);
  const total = subtotal - off;
  const deposit = computeDeposit(pkg, total);
  return {
    packagePrice: pkg.price,
    lines,
    addOnsTotal,
    subtotal,
    discount: off,
    discountLabel: off > 0 ? (discount?.label ?? null) : null,
    total,
    deposit,
    balance: total - deposit,
  };
}

export function depositLabel(pkg: Pick<PricedPackage, "depositType" | "depositValue">, format: (c: number) => string): string {
  return pkg.depositType === "PERCENT" ? `${pkg.depositValue}% deposit` : `${format(pkg.depositValue)} deposit`;
}
