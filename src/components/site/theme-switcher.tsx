"use client";

import { Check, Palette, X } from "lucide-react";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { THEME_STORAGE_KEY, THEMES, storedTheme } from "@/lib/themes";
import { cn } from "@/lib/utils";

function applyTheme(id: string) {
  document.documentElement.setAttribute("data-theme", id);
  // Match the browser's toolbar colour to the new page colour.
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute("content", getComputedStyle(document.body).backgroundColor);
}

/** Temporary palette picker for choosing the studio's colour theme. */
export function ThemeSwitcher({ className }: { className?: string }) {
  const [open, setOpen] = useState(false);
  const [current, setCurrent] = useState<string>();
  const ref = useRef<HTMLDivElement>(null);

  // The startup script in <head> sets the theme before paint; React's development remount
  // clears it, so apply it again here (a no-op in production apart from the toolbar colour).
  useLayoutEffect(() => applyTheme(storedTheme()), []);

  useEffect(() => {
    if (!open) return;
    const onPointer = (e: PointerEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  function toggle() {
    setCurrent(document.documentElement.getAttribute("data-theme") ?? undefined);
    setOpen((v) => !v);
  }

  function choose(id: string) {
    applyTheme(id);
    setCurrent(id);
    try {
      localStorage.setItem(THEME_STORAGE_KEY, id);
    } catch {
      /* storage unavailable: the theme still applies until the page reloads */
    }
  }

  return (
    <div ref={ref} className={cn("relative", className)}>
      <button
        type="button"
        aria-label="Colour theme"
        aria-expanded={open}
        onClick={toggle}
        className="flex h-10 w-10 items-center justify-center rounded-full opacity-75 transition-opacity hover:opacity-100"
      >
        <Palette className="h-[18px] w-[18px]" strokeWidth={1.6} />
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="Colour theme"
          className="fixed inset-x-3 top-16 z-[70] max-h-[calc(100svh-5rem)] overflow-y-auto rounded-3xl border border-hairline bg-surface p-3 text-ink shadow-[0_24px_60px_-20px_rgba(0,0,0,0.5)] md:absolute md:inset-x-auto md:top-12 md:right-0 md:w-[340px]"
        >
          <div className="flex items-start justify-between gap-3 px-2 pt-1 pb-3">
            <div>
              <p className="eyebrow">Theme preview</p>
              <p className="mt-1 text-[13px] leading-snug text-muted">Pick a palette — it is remembered on this device.</p>
            </div>
            <button type="button" aria-label="Close" onClick={() => setOpen(false)} className="-mt-1 -mr-1 rounded-full p-2 text-muted hover:bg-mist hover:text-ink">
              <X className="h-4 w-4" />
            </button>
          </div>
          <ul className="space-y-1">
            {THEMES.map((t) => {
              const selected = current === t.id;
              return (
                <li key={t.id}>
                  <button
                    type="button"
                    onClick={() => choose(t.id)}
                    aria-pressed={selected}
                    className={cn("flex w-full items-center gap-3 rounded-2xl p-2 text-left transition-colors hover:bg-mist", selected && "bg-mist")}
                  >
                    {/* The swatch carries its own data-theme, so it shows that theme's colours. */}
                    <span data-theme={t.id} className="relative flex h-11 w-14 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-canvas ring-1 ring-black/10">
                      <span className="font-serif text-xl leading-none text-ink">Aa</span>
                      <span className="absolute inset-x-0 bottom-0 h-1.5 bg-gold" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-[14px] font-medium">{t.name}</span>
                      <span className="block truncate text-[12px] text-muted">{t.description}</span>
                    </span>
                    {selected && <Check className="mr-1 h-4 w-4 shrink-0 text-gold" />}
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </div>
  );
}
