"use client";

import { useState } from "react";
import { formatMoney, formatMoneyCompact } from "@/lib/money";

type Point = { key: string; label: string; value: number };

/** Single-series monthly revenue column chart (no legend; hover tooltip; table fallback). */
export function RevenueChart({ data, currency }: { data: Point[]; currency: string }) {
  const format = (c: number) => formatMoney(c, currency);
  const compact = (c: number) => formatMoneyCompact(c, currency);
  const [hover, setHover] = useState<number | null>(null);
  const max = Math.max(...data.map((d) => d.value), 1);
  const step = niceStep(max / 4);
  const top = Math.ceil(max / step) * step;
  const ticks = Array.from({ length: Math.round(top / step) + 1 }, (_, i) => i * step);
  const H = 200;
  const peak = data.reduce((best, d, i) => (d.value > data[best].value ? i : best), 0);

  return (
    <div>
      <div className="relative flex gap-3" style={{ height: H + 28 }}>
        {/* y axis */}
        <div className="relative w-12 shrink-0 text-right text-[11px] text-faint tabular-nums" style={{ height: H }}>
          {ticks.map((t) => (
            <span key={t} className="absolute right-0 -translate-y-1/2" style={{ top: H - (t / top) * H }}>
              {compact(t)}
            </span>
          ))}
        </div>
        <div className="relative flex-1">
          {/* grid */}
          {ticks.map((t) => (
            <div key={t} className="absolute inset-x-0 h-px bg-hairline" style={{ top: H - (t / top) * H }} />
          ))}
          <div className="absolute inset-x-0 top-0 flex items-end" style={{ height: H }}>
            {data.map((d, i) => {
              const h = Math.max(d.value > 0 ? 2 : 0, (d.value / top) * H);
              return (
                <div
                  key={d.key}
                  className="relative flex h-full flex-1 items-end justify-center"
                  onMouseEnter={() => setHover(i)}
                  onMouseLeave={() => setHover(null)}
                  onFocus={() => setHover(i)}
                  onBlur={() => setHover(null)}
                  tabIndex={0}
                  aria-label={`${d.label}: ${format(d.value)}`}
                >
                  <div
                    className="w-full max-w-6 rounded-t-[4px] bg-ink transition-opacity"
                    style={{ height: h, opacity: hover === null || hover === i ? 1 : 0.35 }}
                  />
                  {i === peak && d.value > 0 && hover === null && (
                    <span className="absolute text-[11px] font-medium text-ink-2 tabular-nums" style={{ bottom: h + 6 }}>
                      {compact(d.value)}
                    </span>
                  )}
                  {hover === i && (
                    <div
                      className="pointer-events-none absolute z-10 rounded-lg bg-white px-3 py-2 text-[12px] whitespace-nowrap shadow-lg ring-1 ring-black/5"
                      style={{ bottom: h + 10 }}
                    >
                      <p className="text-muted">{d.label}</p>
                      <p className="font-semibold tabular-nums">{format(d.value)}</p>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
          {/* x axis labels */}
          <div className="absolute inset-x-0 flex" style={{ top: H + 8 }}>
            {data.map((d) => (
              <span key={d.key} className="flex-1 text-center text-[11px] text-faint">
                {d.label.split(" ")[0]}
              </span>
            ))}
          </div>
        </div>
      </div>
      <details className="mt-3 text-[12px] text-muted">
        <summary className="cursor-pointer select-none hover:text-ink">View as table</summary>
        <table className="mt-2 w-full max-w-sm">
          <tbody>
            {data.map((d) => (
              <tr key={d.key} className="border-t border-hairline">
                <td className="py-1.5">{d.label}</td>
                <td className="py-1.5 text-right tabular-nums">{format(d.value)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </div>
  );
}

function niceStep(raw: number) {
  const pow = Math.pow(10, Math.floor(Math.log10(Math.max(raw, 1))));
  const n = raw / pow;
  return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10) * pow;
}
