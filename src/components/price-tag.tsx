import { Tag } from "lucide-react";
import { formatMoney } from "@/lib/money";
import { cn } from "@/lib/utils";

/** Package price, with the regular price struck through while a promotion is live. */
export function PriceTag({
  price,
  salePrice,
  saleLabel,
  currency,
  size = "md",
  className,
}: {
  price: number;
  salePrice: number | null;
  saleLabel?: string | null;
  currency: string;
  size?: "sm" | "md" | "lg";
  className?: string;
}) {
  const fmt = (c: number) => formatMoney(c, currency);
  return (
    <div className={cn("flex flex-wrap items-baseline gap-x-2.5 gap-y-1", className)}>
      <span className={cn("font-semibold tracking-tight", size === "lg" ? "text-4xl" : size === "md" ? "text-2xl" : "text-[17px]")}>{fmt(salePrice ?? price)}</span>
      {salePrice != null && (
        <>
          <span className="text-[15px] text-muted line-through">{fmt(price)}</span>
          <span className="inline-flex items-center gap-1 self-center rounded-full bg-gold-soft px-2.5 py-0.5 text-[12px] font-medium text-gold">
            <Tag className="h-3 w-3" /> {saleLabel || "Special offer"}
          </span>
        </>
      )}
    </div>
  );
}
