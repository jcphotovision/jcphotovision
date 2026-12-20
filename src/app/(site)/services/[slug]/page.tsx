import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound, permanentRedirect, redirect } from "next/navigation";
import { Eye } from "lucide-react";
import { JsonLd } from "@/components/json-ld";
import { PriceTag } from "@/components/price-tag";
import { Reveal } from "@/components/reveal";
import { getCurrentUser } from "@/lib/auth";
import { SERVICE_STATUS } from "@/lib/catalog";
import { prisma } from "@/lib/db";
import { formatMoney } from "@/lib/money";
import { OCCASIONS } from "@/lib/occasions";
import { computeDeposit, depositLabel } from "@/lib/pricing";
import { loadServices } from "@/lib/public-catalog";
import { breadcrumbJsonLd, serviceDescription, serviceJsonLd, withCity } from "@/lib/seo";
import { getSettings } from "@/lib/settings";
import { formatDate } from "@/lib/time";

type Props = { params: Promise<{ slug: string }>; searchParams: Promise<{ preview?: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const settings = await getSettings();
  const [s] = await loadServices(settings, { slug }, ["PUBLISHED", "HIDDEN", "DRAFT", "ARCHIVED"]);
  if (!s) return {};
  return {
    title: withCity(s.name, settings),
    description: serviceDescription(s, settings),
    robots: s.status === "PUBLISHED" ? undefined : { index: false },
  };
}

export default async function ServicePage({ params, searchParams }: Props) {
  const { slug } = await params;
  const { preview } = await searchParams;
  const settings = await getSettings();

  // The studio can preview drafts and archived services while signed in.
  const admin = preview ? await getCurrentUser() : null;
  const [service] = await loadServices(settings, { slug }, admin ? ["PUBLISHED", "HIDDEN", "DRAFT", "ARCHIVED"] : ["PUBLISHED", "HIDDEN"]);
  if (!service) {
    // Old links pointed at individual packages: send them to the package's service.
    const pkg = await prisma.package.findUnique({ where: { slug }, select: { category: { select: { slug: true, status: true } } } });
    if (pkg && pkg.category.status !== "ARCHIVED" && pkg.category.status !== "DRAFT") permanentRedirect(`/services/${pkg.category.slug}`);
    // A retired package or service: show what's offered now rather than a dead end.
    if (pkg || (await prisma.serviceCategory.count({ where: { slug, status: "ARCHIVED" } }))) redirect("/services");
    notFound();
  }
  const fmt = (c: number) => formatMoney(c, settings.currency);
  const addOnIds = [...new Set(service.packages.flatMap((p) => p.addOnIds))];
  const addOns = addOnIds.length ? await prisma.addOn.findMany({ where: { id: { in: addOnIds }, isActive: true }, orderBy: { sortOrder: "asc" } }) : [];
  const isPreview = service.status !== "PUBLISHED";
  const bookable = service.mode === "BOOKABLE" && service.packages.length > 0 && (service.status === "PUBLISHED" || service.status === "HIDDEN");
  const occasions = OCCASIONS.filter((o) => o.services.includes(service.slug));
  const needsApproval = service.packages.some((p) => p.bookingMode === "APPROVAL");

  const onlyCollab = service.requests.length === 1 && service.requests[0].type === "collaboration";
  const cta = onlyCollab
    ? {
        title: "Let's create together.",
        body: "Models, brands and creatives: share your concept. Collaborations are reviewed personally and, if it's a fit, you'll receive tailored collaboration pricing.",
      }
    : service.mode === "BOOKABLE"
      ? { title: "Need something tailored?", body: "Tell us about your plans and we'll put together the right coverage and pricing for you." }
      : { title: "Let's plan it together.", body: "This session is tailored to every client. Send a few details and we'll be in touch personally." };

  return (
    <>
      {service.status === "PUBLISHED" && (
        <>
          <JsonLd data={serviceJsonLd(service, settings)} />
          <JsonLd data={breadcrumbJsonLd([{ name: "Sessions", path: "/services" }, { name: service.name, path: `/services/${service.slug}` }])} />
        </>
      )}
      {isPreview && admin && (
        <div className="fixed inset-x-0 bottom-0 z-50 flex items-center justify-center gap-2 bg-inverse px-4 py-3 text-[13px] text-white">
          <Eye className="h-4 w-4" /> Preview — this service is <strong>{SERVICE_STATUS[service.status].label}</strong>. {SERVICE_STATUS[service.status].hint}.
          <Link href={`/admin/services/${service.id}`} className="ml-2 underline underline-offset-2">
            Back to editor
          </Link>
        </div>
      )}

      <section className="container-x pt-24 pb-16 md:pt-32 md:pb-20">
        <div className="grid gap-12 md:grid-cols-[1.05fr_1fr] md:items-center md:gap-16">
          <div className="animate-fade-up">
            <Link href="/services" className="text-[14px] text-muted hover:text-ink">
              ← All sessions
            </Link>
            <h1 className="display mt-8 text-[clamp(3.25rem,7vw,6rem)]">{service.name}</h1>
            {service.tagline && <p className="mt-3 text-xl text-ink-2">{service.tagline}</p>}
            {service.description && <p className="mt-6 max-w-xl text-lg leading-relaxed text-muted">{service.description}</p>}
            {service.fromPrice != null && (
              <p className="mt-6 text-[15px]">
                Packages from <span className="font-semibold">{fmt(service.fromPrice)}</span>
              </p>
            )}
            {occasions.length > 0 && (
              <div className="mt-6 flex flex-wrap gap-x-6 gap-y-2 text-[15px]">
                {occasions.map((o) => (
                  <Link key={o.id} href={o.path} className="link-arrow">{o.label} in Tallahassee</Link>
                ))}
              </div>
            )}
          </div>
          <div className="tile relative aspect-[4/3] bg-mist md:aspect-[5/4]">
            {service.coverImage && <Image src={service.coverImage} alt={service.name} fill preload fetchPriority="high" sizes="(min-width:768px) 50vw, 100vw" className="object-cover object-[50%_30%]" />}
          </div>
        </div>
      </section>

      {service.packages.length > 0 && (
        <section className="bg-mist">
          <div className="container-x py-20 md:py-28">
            <h2 className="display text-4xl md:text-5xl">Packages</h2>
            {needsApproval && <p className="mt-3 text-[15px] text-muted">Bookings for this session are confirmed personally — you&apos;ll send a request, and pay the deposit once it&apos;s approved.</p>}
            <div className="mt-10 grid gap-6 lg:grid-cols-3">
              {service.packages.map((p, i) => (
                <Reveal key={p.id} delay={i * 100}>
                  <article id={p.slug} className="tile flex h-full scroll-mt-28 flex-col bg-surface">
                    {p.coverImage && (
                      <div className="relative aspect-[4/3] overflow-hidden">
                        <Image src={p.coverImage} alt={p.name} fill sizes="(min-width:1024px) 33vw, 100vw" className="object-cover object-[50%_30%]" />
                      </div>
                    )}
                    <div className="flex flex-1 flex-col p-7 md:p-8">
                      <h3 className="display text-4xl">{p.name}</h3>
                      {p.subtitle && <p className="mt-1 text-[15px] text-muted">{p.subtitle}</p>}
                      <PriceTag price={p.price} salePrice={p.salePrice} saleLabel={p.saleLabel} currency={settings.currency} className="mt-6" />
                      {p.saleEndsAt && <p className="mt-1 text-[13px] text-gold">Offer ends {formatDate(new Date(new Date(p.saleEndsAt).getTime() - 1), settings.timezone, "medium")}</p>}
                      <p className="mt-1 text-[14px] text-muted">
                        {p.duration} · {depositLabel(p, fmt)} to book
                        {p.depositType === "PERCENT" ? ` (${fmt(computeDeposit(p, p.salePrice ?? p.price))})` : ""}
                      </p>
                      {p.description && <p className="mt-5 text-[15px] leading-relaxed text-ink-2">{p.description}</p>}
                      {p.highlights.length > 0 && (
                        <ul className="mt-6 space-y-2.5 border-t border-hairline pt-6 text-[15px] text-ink-2">
                          {p.highlights.map((line) => (
                            <li key={line} className="flex gap-3">
                              <span className="mt-[11px] h-px w-3 shrink-0 bg-gold" />
                              {line}
                            </li>
                          ))}
                        </ul>
                      )}
                      <div className="mt-auto pt-8">
                        {bookable ? (
                          <Link href={`/book?package=${p.slug}`} className="btn btn-primary w-full">
                            {p.bookingMode === "APPROVAL" ? "Request this package" : "Book this package"}
                          </Link>
                        ) : (
                          <span className="btn btn-outline w-full cursor-default opacity-60">Booking opens when published</span>
                        )}
                      </div>
                    </div>
                  </article>
                </Reveal>
              ))}
            </div>
          </div>
        </section>
      )}

      {service.requests.length > 0 && (
        <section className="container-x py-20 md:py-24">
          <div className="grid gap-8 rounded-[28px] bg-inverse p-8 text-white md:grid-cols-[1.4fr_1fr] md:items-center md:p-12">
            <div>
              <h2 className="display text-4xl md:text-5xl">{cta.title}</h2>
              <p className="mt-3 text-white/65">{cta.body}</p>
            </div>
            <div className="flex flex-col gap-3 md:items-end">
              {service.requests.map((r) => (
                <Link key={r.type} href={`/request?type=${r.type}&service=${service.slug}`} className="btn btn-lg btn-light">
                  {r.label}
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {addOns.length > 0 && (
        <section className="container-x pb-24">
          <div className="max-w-2xl">
            <p className="eyebrow">Available add-ons</p>
            <ul className="mt-6 divide-y divide-hairline border-y border-hairline text-[15px]">
              {addOns.map((a) => (
                <li key={a.id} className="flex justify-between gap-4 py-4">
                  <span>
                    <span className="font-medium">{a.name}</span>
                    {a.description && <span className="mt-0.5 block text-[14px] text-muted">{a.description}</span>}
                  </span>
                  <span className="shrink-0 text-muted">
                    {fmt(a.price)}
                    {a.unitLabel ? ` ${a.unitLabel}` : ""}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}
    </>
  );
}
