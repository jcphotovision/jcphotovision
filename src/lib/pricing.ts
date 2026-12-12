// Pure pricing logic shared by the booking wizard (preview) and the server (source of truth).

export type PricedPackage = {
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

export type Quote = {
  packagePrice: number;
  lines: QuoteLine[];
  addOnsTotal: number;
  total: number;
  deposit: number;
  balance: number;
};

export function clampQuantity(addOn: PricedAddOn, qty: number): number {
  const max = addOn.allowQuantity ? Math.max(1, addOn.maxQuantity) : 1;
  return Math.min(Math.max(1, Math.floor(qty) || 1), max);
}

export function computeDeposit(pkg: PricedPackage, total: number): number {
  if (pkg.depositType === "FIXED") return Math.min(pkg.depositValue, total);
  const pct = Math.min(Math.max(pkg.depositValue, 0), 100);
  return Math.round((total * pct) / 100);
}

export function computeQuote(pkg: PricedPackage, available: PricedAddOn[], selections: AddOnSelection[]): Quote {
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
  const total = pkg.price + addOnsTotal;
  const deposit = computeDeposit(pkg, total);
  return { packagePrice: pkg.price, lines, addOnsTotal, total, deposit, balance: total - deposit };
}

export function depositLabel(pkg: PricedPackage, format: (c: number) => string): string {
  return pkg.depositType === "PERCENT" ? `${pkg.depositValue}% deposit` : `${format(pkg.depositValue)} deposit`;
}
