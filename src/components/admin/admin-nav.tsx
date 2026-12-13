"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import {
  CalendarClock,
  ClipboardList,
  Tag,
  FileSignature,
  Inbox,
  LayoutGrid,
  LogOut,
  Mail,
  Menu,
  Package,
  PlusSquare,
  Settings,
  Users,
  X,
  BookOpen,
  ExternalLink,
} from "lucide-react";
import { cn } from "@/lib/utils";

const NAV = [
  { href: "/admin", label: "Overview", icon: LayoutGrid, exact: true },
  { href: "/admin/bookings", label: "Bookings", icon: BookOpen },
  { href: "/admin/clients", label: "Clients", icon: Users },
  { href: "/admin/inquiries", label: "Inquiries", icon: Inbox, badgeKey: "inquiries" as const },
  { section: "Catalogue" },
  { href: "/admin/services", label: "Services", icon: Package },
  { href: "/admin/add-ons", label: "Add-ons", icon: PlusSquare },
  { href: "/admin/discounts", label: "Discount codes", icon: Tag },
  { href: "/admin/questionnaires", label: "Questionnaires", icon: ClipboardList },
  { href: "/admin/availability", label: "Availability", icon: CalendarClock },
  { href: "/admin/contract", label: "Contracts", icon: FileSignature },
  { section: "Studio" },
  { href: "/admin/emails", label: "Emails", icon: Mail },
  { href: "/admin/settings", label: "Settings", icon: Settings },
] as const;

export function AdminNav({
  businessName,
  userName,
  newInquiries,
  logout,
}: {
  businessName: string;
  userName: string;
  newInquiries: number;
  logout: () => Promise<void>;
}) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  useEffect(() => setOpen(false), [pathname]);

  const links = (
    <nav className="flex flex-col gap-0.5" aria-label="Dashboard">
      {NAV.map((item, i) => {
        if ("section" in item) {
          return (
            <p key={i} className="mt-6 mb-1.5 px-3 text-[11px] font-medium tracking-[0.14em] text-faint uppercase">
              {item.section}
            </p>
          );
        }
        const active = "exact" in item && item.exact ? pathname === item.href : pathname.startsWith(item.href);
        const Icon = item.icon;
        return (
          <Link
            key={item.href}
            href={item.href}
            className={cn(
              "flex items-center gap-3 rounded-xl px-3 py-2 text-[14px] transition-colors",
              active ? "bg-ink text-white" : "text-ink-2 hover:bg-mist hover:text-ink",
            )}
          >
            <Icon className="h-[18px] w-[18px]" strokeWidth={1.6} />
            <span className="flex-1">{item.label}</span>
            {"badgeKey" in item && newInquiries > 0 && (
              <span className={cn("rounded-full px-1.5 text-[11px] font-semibold tabular-nums", active ? "bg-white text-ink" : "bg-gold-soft text-gold")}>
                {newInquiries}
              </span>
            )}
          </Link>
        );
      })}
    </nav>
  );

  const footer = (
    <div className="space-y-1 border-t border-hairline pt-4">
      <Link href="/" target="_blank" className="flex items-center gap-3 rounded-xl px-3 py-2 text-[14px] text-ink-2 hover:bg-mist">
        <ExternalLink className="h-[18px] w-[18px]" strokeWidth={1.6} /> View website
      </Link>
      <form action={logout}>
        <button type="submit" className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-[14px] text-ink-2 hover:bg-mist">
          <LogOut className="h-[18px] w-[18px]" strokeWidth={1.6} /> Sign out
        </button>
      </form>
      <p className="px-3 pt-2 text-[12px] text-faint">Signed in as {userName}</p>
    </div>
  );

  return (
    <>
      {/* Desktop sidebar */}
      <aside className="sticky top-0 hidden h-screen flex-col justify-between border-r border-hairline bg-white px-4 py-6 lg:flex">
        <div>
          <Link href="/admin" className="block px-3 pb-6">
            <span className="font-serif text-2xl">{businessName}</span>
            <span className="mt-0.5 block text-[11px] tracking-[0.14em] text-faint uppercase">Studio dashboard</span>
          </Link>
          {links}
        </div>
        {footer}
      </aside>

      {/* Mobile top bar */}
      <div className="glass sticky top-0 z-40 flex h-14 items-center justify-between border-b border-black/[0.06] px-5 lg:hidden">
        <Link href="/admin" className="font-serif text-xl">{businessName}</Link>
        <button type="button" onClick={() => setOpen(true)} className="-mr-2 p-2" aria-label="Open menu">
          <Menu className="h-5 w-5" />
        </button>
      </div>
      <div className={cn("fixed inset-0 z-50 lg:hidden", open ? "visible" : "invisible")}>
        <div className={cn("absolute inset-0 bg-black/30 transition-opacity", open ? "opacity-100" : "opacity-0")} onClick={() => setOpen(false)} />
        <div className={cn("absolute inset-y-0 left-0 flex w-72 flex-col justify-between overflow-y-auto bg-white px-4 py-5 transition-transform duration-300", open ? "translate-x-0" : "-translate-x-full")}>
          <div>
            <div className="flex items-center justify-between px-3 pb-5">
              <span className="font-serif text-xl">{businessName}</span>
              <button type="button" onClick={() => setOpen(false)} className="p-1" aria-label="Close menu">
                <X className="h-5 w-5" />
              </button>
            </div>
            {links}
          </div>
          {footer}
        </div>
      </div>
    </>
  );
}
