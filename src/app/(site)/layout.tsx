import type { Metadata } from "next";
import { SiteFooter } from "@/components/site/site-footer";
import { SiteHeader } from "@/components/site/site-header";
import { prisma } from "@/lib/db";
import { OCCASIONS } from "@/lib/occasions";
import { getSettings } from "@/lib/settings";

// Content is edited from the dashboard, so always render fresh.
export const dynamic = "force-dynamic";

// "./" is each page's own address without its ?query, on the site's real domain: the one address
// search engines should list for it.
export const metadata: Metadata = { alternates: { canonical: "./" } };

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const [settings, categories] = await Promise.all([
    getSettings(),
    prisma.serviceCategory.findMany({ where: { status: "PUBLISHED" }, orderBy: { sortOrder: "asc" }, select: { slug: true, name: true } }),
  ]);

  return (
    <>
      <SiteHeader businessName={settings.businessName} />
      <main className="min-h-[60vh]">{children}</main>
      <SiteFooter
        businessName={settings.businessName}
        email={settings.email}
        phone={settings.phone}
        instagram={settings.instagram}
        categories={categories}
        occasions={OCCASIONS.map((o) => ({ path: o.path, label: o.label }))}
      />
    </>
  );
}
