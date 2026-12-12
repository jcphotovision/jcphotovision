import type { Metadata } from "next";
import { prisma } from "@/lib/db";
import { getSettings } from "@/lib/settings";
import { todayKey, tzShortName } from "@/lib/time";
import { BookingWizard, type WizardCategory } from "./booking-wizard";

export const metadata: Metadata = { title: "Book a Session" };

export default async function BookPage({ searchParams }: { searchParams: Promise<{ package?: string; category?: string }> }) {
  const sp = await searchParams;
  const [settings, categories, addOns, template] = await Promise.all([
    getSettings(),
    prisma.serviceCategory.findMany({
      where: { isActive: true, packages: { some: { isActive: true } } },
      orderBy: { sortOrder: "asc" },
      include: {
        packages: {
          where: { isActive: true },
          orderBy: { sortOrder: "asc" },
          include: { addOns: { where: { isActive: true }, select: { id: true } } },
        },
      },
    }),
    prisma.addOn.findMany({ where: { isActive: true }, orderBy: { sortOrder: "asc" } }),
    prisma.contractTemplate.findFirst({ where: { isDefault: true } }),
  ]);

  // Bring the requested category to the top.
  const ordered = sp.category ? [...categories].sort((a, b) => Number(b.slug === sp.category) - Number(a.slug === sp.category)) : categories;

  const wizardCategories: WizardCategory[] = ordered.map((c) => ({
    id: c.id,
    slug: c.slug,
    name: c.name,
    tagline: c.tagline,
    packages: c.packages.map((p) => ({
      id: p.id,
      slug: p.slug,
      name: p.name,
      subtitle: p.subtitle,
      price: p.price,
      durationMinutes: p.durationMinutes,
      depositType: p.depositType,
      depositValue: p.depositValue,
      coverImage: p.coverImage,
      addOnIds: p.addOns.map((a) => a.id),
    })),
  }));

  const initial = sp.package ? wizardCategories.flatMap((c) => c.packages).find((p) => p.slug === sp.package) : undefined;

  return (
    <BookingWizard
      categories={wizardCategories}
      addOns={addOns.map((a) => ({
        id: a.id,
        name: a.name,
        description: a.description,
        price: a.price,
        unitLabel: a.unitLabel,
        allowQuantity: a.allowQuantity,
        maxQuantity: a.maxQuantity,
      }))}
      businessName={settings.businessName}
      currency={settings.currency}
      timezone={settings.timezone}
      tzLabel={tzShortName(settings.timezone)}
      today={todayKey(settings.timezone)}
      contractBody={template?.body ?? null}
      paymentMode={process.env.PAYMENT_PROVIDER === "stripe" ? "stripe" : "mock"}
      initialPackageId={initial?.id ?? null}
    />
  );
}
