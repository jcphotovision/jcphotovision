import { parseContract } from "@/lib/contract";

export function ContractBody({ text, className }: { text: string; className?: string }) {
  const blocks = parseContract(text);
  return (
    <div className={className}>
      {blocks.map((b, i) => {
        if (b.type === "h")
          return (
            <h3 key={i} className={i === 0 ? "display text-3xl" : "mt-7 text-[15px] font-semibold tracking-tight"}>
              {b.text}
            </h3>
          );
        if (b.type === "ul")
          return (
            <ul key={i} className="mt-3 space-y-1.5 text-[15px] leading-relaxed text-ink-2">
              {b.items.map((item, j) => (
                <li key={j} className="flex gap-2.5">
                  <span className="mt-[11px] h-px w-2.5 shrink-0 bg-gold" />
                  {item}
                </li>
              ))}
            </ul>
          );
        return (
          <p key={i} className="mt-3 text-[15px] leading-relaxed text-ink-2">
            {b.text}
          </p>
        );
      })}
    </div>
  );
}
