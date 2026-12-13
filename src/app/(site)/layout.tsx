import { SiteFooter } from "@/components/site/site-footer";
import { SiteHeader } from "@/components/site/site-header";
import { prisma } from "@/lib/db";
import { getSettings } from "@/lib/settings";

// Content is edited from the dashboard, so always render fresh.
export const dynamic = "force-dynamic";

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
        location={settings.location}
        instagram={settings.instagram}
        categories={categories}
      />
    </>
  );
}
