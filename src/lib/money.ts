/** Format integer minor units (cents) as currency. */
export function formatMoney(cents: number, currency = "USD"): string {
  const hasCents = cents % 100 !== 0;
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
    minimumFractionDigits: hasCents ? 2 : 0,
    maximumFractionDigits: hasCents ? 2 : 0,
  }).format(cents / 100);
}

/**
 * Short currency label for chart axes: "$0", "$950", "$1.2K", "$3M".
 * Hand-rolled on purpose: Intl's `notation: "compact"` output differs between ICU
 * versions (Node on the server vs. the browser), which breaks React hydration.
 */
export function formatMoneyCompact(cents: number, currency = "USD"): string {
  const value = Math.abs(cents) / 100;
  let n = value;
  let suffix = "";
  if (value >= 999_950) {
    n = value / 1_000_000;
    suffix = "M";
  } else if (value >= 1_000) {
    n = value / 1_000;
    suffix = "K";
  }
  const digits = suffix ? String(Math.round(n * 10) / 10) : String(Math.round(n));
  return `${cents < 0 ? "-" : ""}${currencySymbol(currency)}${digits}${suffix}`;
}

function currencySymbol(currency: string): string {
  const part = new Intl.NumberFormat("en-US", { style: "currency", currency, currencyDisplay: "narrowSymbol" })
    .formatToParts(0)
    .find((p) => p.type === "currency");
  return part?.value ?? `${currency} `;
}

/** Parse a user-entered amount ("1,250.50") into cents. Returns NaN when invalid. */
export function toCents(input: FormDataEntryValue | string | number | null): number {
  if (input === null) return NaN;
  const n = typeof input === "number" ? input : parseFloat(String(input).replace(/[^0-9.-]/g, ""));
  return Number.isFinite(n) ? Math.round(n * 100) : NaN;
}

export function centsToInput(cents: number): string {
  return (cents / 100).toFixed(2);
}
