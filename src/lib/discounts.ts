import "server-only";
import { prisma } from "./db";
import { formatMoney } from "./money";
import type { QuoteDiscount } from "./pricing";

export type DiscountCheck =
  | { ok: true; id: string; code: string; discount: QuoteDiscount }
  | { ok: false; error: string };

export function normalizeCode(raw: string) {
  return raw.trim().toUpperCase().replace(/\s+/g, "");
}

/** Human label shown on the quote and stored on the booking, e.g. "GRAD25 (25% off)". */
export function discountLabel(code: string, type: "PERCENT" | "FIXED", value: number, currency: string) {
  return `${code} (${type === "PERCENT" ? `${value}%` : formatMoney(value, currency)} off)`;
}

/** Is this code usable for this package right now? Redemptions count every booking that wasn't cancelled or declined. */
export async function checkDiscountCode(
  raw: string,
  target: { serviceId: string | null; packageId: string | null },
  currency: string,
  now = new Date(),
): Promise<DiscountCheck> {
  const code = normalizeCode(raw);
  if (!code) return { ok: false, error: "Enter a code." };
  const found = await prisma.discountCode.findUnique({
    where: { code },
    include: { services: { select: { id: true } }, packages: { select: { id: true } } },
  });
  if (!found || !found.isActive) return { ok: false, error: "That code isn't valid." };
  if (found.startsAt && found.startsAt > now) return { ok: false, error: "That code isn't active yet." };
  if (found.endsAt && found.endsAt <= now) return { ok: false, error: "That code has expired." };
  if (!found.appliesToAll) {
    const fits =
      (target.serviceId && found.services.some((s) => s.id === target.serviceId)) ||
      (target.packageId && found.packages.some((p) => p.id === target.packageId));
    if (!fits) return { ok: false, error: "That code doesn't apply to this session." };
  }
  if (found.maxRedemptions != null) {
    const used = await prisma.booking.count({
      where: { discountCodeId: found.id, status: { notIn: ["CANCELLED", "DECLINED"] } },
    });
    if (used >= found.maxRedemptions) return { ok: false, error: "That code has been fully redeemed." };
  }
  return {
    ok: true,
    id: found.id,
    code: found.code,
    discount: { type: found.type, value: found.value, label: discountLabel(found.code, found.type, found.value, currency) },
  };
}
