import type { Metadata } from "next";
import { prisma } from "@/lib/db";
import { loadQuestionnaires, loadServices } from "@/lib/public-catalog";
import { getSettings } from "@/lib/settings";
import { todayKey, tzShortName } from "@/lib/time";
import { BookingWizard, type WizardService } from "./booking-wizard";

export const metadata: Metadata = {
  title: "Book a Photo Session in Tallahassee",
  description: "Choose a session and package, pick an available date and time, and reserve it online with Jcphotovision in Tallahassee, Florida.",
};

type SearchParams = { package?: string; service?: string; category?: string };

export default async function BookPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const sp = await searchParams;
  const settings = await getSettings();
  const serviceSlug = sp.service ?? sp.category;

  // Published services are listed. A Hidden service is bookable through its direct link,
  // so it joins the list only when the link names it (or one of its packages).
  const linked = sp.package
    ? await prisma.package.findUnique({ where: { slug: sp.package }, select: { category: { select: { slug: true } } } })
    : null;
  const direct = serviceSlug ?? linked?.category.slug;
  const [listed, extra] = await Promise.all([
    loadServices(settings, {}, ["PUBLISHED"]),
    direct ? loadServices(settings, { slug: direct }, ["HIDDEN"]) : Promise.resolve([]),
  ]);
  const services = [...listed, ...extra].filter((s) => s.mode !== "BOOKABLE" || s.packages.length > 0 || s.requests.length > 0);

  const addOnIds = new Set(services.flatMap((s) => s.packages.flatMap((p) => p.addOnIds)));
  const questionnaireIds = [...new Set(services.flatMap((s) => s.packages.flatMap((p) => p.questionnaireIds)))];
  const [addOns, questionnaires] = await Promise.all([
    prisma.addOn.findMany({ where: { isActive: true, id: { in: [...addOnIds] } }, orderBy: { sortOrder: "asc" } }),
    loadQuestionnaires(questionnaireIds),
  ]);

  const wizardServices: WizardService[] = services.map((s) => ({
    id: s.id,
    slug: s.slug,
    name: s.name,
    tagline: s.tagline,
    description: s.description,
    coverImage: s.coverImage,
    fromPrice: s.fromPrice,
    mode: s.mode,
    requests: s.requests,
    packages: s.packages,
  }));
  const initialPackage = sp.package ? wizardServices.flatMap((s) => s.packages).find((p) => p.slug === sp.package) : undefined;
  const initialService = direct ? wizardServices.find((s) => s.slug === direct && s.mode === "BOOKABLE") : undefined;

  return (
    <BookingWizard
      services={wizardServices}
      addOns={addOns.map((a) => ({
        id: a.id,
        name: a.name,
        description: a.description,
        price: a.price,
        unitLabel: a.unitLabel,
        allowQuantity: a.allowQuantity,
        maxQuantity: a.maxQuantity,
      }))}
      questionnaires={questionnaires}
      businessName={settings.businessName}
      currency={settings.currency}
      timezone={settings.timezone}
      tzLabel={tzShortName(settings.timezone)}
      today={todayKey(settings.timezone)}
      paymentMode={process.env.PAYMENT_PROVIDER === "stripe" ? "stripe" : "mock"}
      initialServiceId={initialService?.id ?? null}
      initialPackageId={initialPackage?.id ?? null}
    />
  );
}
