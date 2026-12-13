"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";
import { ThemeSwitcher } from "./theme-switcher";

const NAV = [
  { href: "/portfolio", label: "Portfolio" },
  { href: "/services", label: "Sessions" },
  { href: "/about", label: "About" },
  { href: "/contact", label: "Contact" },
];

export function SiteHeader({ businessName }: { businessName: string }) {
  const pathname = usePathname();
  const overHero = pathname === "/";
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => setOpen(false), [pathname]);

  useEffect(() => {
    document.documentElement.style.overflow = open ? "hidden" : "";
    return () => {
      document.documentElement.style.overflow = "";
    };
  }, [open]);

  const transparent = overHero && !scrolled && !open;

  return (
    <>
      <header
        className={cn(
          "fixed inset-x-0 top-0 z-50 transition-[background-color,color,border-color] duration-500",
          transparent ? "border-b border-transparent text-white" : "glass border-b border-hairline text-ink",
        )}
      >
        <div className="container-x flex h-14 items-center justify-between md:h-16">
          <Link href="/" className="font-serif text-[22px] leading-none tracking-[0.01em] md:text-2xl" aria-label={`${businessName} home`}>
            {businessName}
          </Link>

          <div className="flex items-center gap-1 md:gap-5">
            <nav className="hidden items-center gap-9 md:flex" aria-label="Main">
              {NAV.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "text-[13px] font-medium tracking-wide transition-opacity hover:opacity-100",
                    pathname.startsWith(item.href) ? "opacity-100" : "opacity-70",
                  )}
                >
                  {item.label}
                </Link>
              ))}
              <Link href="/book" className={cn("btn btn-sm", transparent ? "btn-light" : "btn-primary")}>
                Book a session
              </Link>
            </nav>

            <ThemeSwitcher className="md:-mr-2" />

            <button
              type="button"
              className="relative -mr-2 flex h-10 w-10 items-center justify-center md:hidden"
              aria-label={open ? "Close menu" : "Open menu"}
              aria-expanded={open}
              onClick={() => setOpen((v) => !v)}
            >
              <span className={cn("absolute h-px w-5 bg-current transition-transform duration-500", open ? "rotate-45" : "-translate-y-[4px]")} />
              <span className={cn("absolute h-px w-5 bg-current transition-transform duration-500", open ? "-rotate-45" : "translate-y-[4px]")} />
            </button>
          </div>
        </div>
      </header>

      {/* Mobile menu — kept outside <header>: the header's backdrop-filter makes it the containing
          block for fixed children in Safari/WebKit, which would shrink this panel to the header's height. */}
      <div
        className={cn(
          "fixed inset-x-0 top-14 bottom-0 z-40 overflow-y-auto overscroll-contain bg-canvas px-6 pt-8 pb-[max(2rem,env(safe-area-inset-bottom))] transition-[opacity,visibility] duration-500 md:hidden",
          open ? "visible opacity-100" : "invisible opacity-0",
        )}
      >
        <nav className="flex flex-col gap-1" aria-label="Mobile">
          {[...NAV, { href: "/book", label: "Book a session" }].map((item, i) => (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "display border-b border-hairline py-4 text-4xl text-ink transition-all duration-700",
                open ? "translate-y-0 opacity-100" : "-translate-y-3 opacity-0",
              )}
              style={{ transitionDelay: open ? `${80 + i * 50}ms` : "0ms" }}
            >
              {item.label}
            </Link>
          ))}
        </nav>
      </div>
    </>
  );
}
