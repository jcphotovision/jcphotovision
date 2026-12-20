import "server-only";
import { effectivePrice } from "./catalog";
import { prisma } from "./db";
import { formatMoney } from "./money";
import type { PublicService } from "./public-catalog";
import { MIDNIGHT } from "./hours";
import type { Settings } from "./settings";
import { NEARBY_TOWNS, OTHER_PROFILES, PHOTOGRAPHER, STUDIO_ADDRESS } from "./studio";
import { siteOrigin } from "./utils";

// Structured data (schema.org JSON-LD) and search texts, built only from what the studio
// entered in the dashboard and the facts it confirmed (studio.ts). Nothing here may state a fact the pages themselves don't show.

type JsonLd = Record<string, unknown>;

/** A path or photo address as a full URL on the site's own domain. */
export function absoluteUrl(pathOrUrl: string): string {
  return new URL(pathOrUrl, siteOrigin()).toString();
}

/** "Tallahassee, Florida" → its city and state. */
function place(settings: Settings) {
  const [city, region] = (settings.location ?? "").split(",").map((s) => s.trim());
  return { city: city || null, region: region || null };
}

/** The studio's city and the towns around it. */
function areaServed(settings: Settings) {
  const { city, region } = place(settings);
  if (!city) return undefined;
  return [city, ...NEARBY_TOWNS].map((name) => ({ "@type": "City", name: region ? `${name}, ${region}` : name }));
}

const businessId = () => `${siteOrigin()}/#business`;

/** The studio as a reference from other pages; the home and contact pages carry the full record. */
function businessRef(settings: Settings): JsonLd {
  return { "@type": "ProfessionalService", "@id": businessId(), name: settings.businessName, url: siteOrigin() };
}

const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

/** The studio: who, where, how to reach it, when it can be booked and what it costs. */
export async function businessJsonLd(settings: Settings): Promise<JsonLd> {
  const [hours, packages] = await Promise.all([
    prisma.availabilityRule.findMany({ where: { serviceId: null, isActive: true }, orderBy: [{ weekday: "asc" }, { startTime: "asc" }] }),
    prisma.package.findMany({ where: { isActive: true, category: { status: "PUBLISHED", mode: "BOOKABLE" } } }),
  ]);
  const prices = packages.map((p) => effectivePrice(p));
  const fmt = (c: number) => formatMoney(c, settings.currency);

  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        ...businessRef(settings),
        description: [settings.tagline, settings.location].filter(Boolean).join(" in "),
        image: settings.heroImage ? absoluteUrl(settings.heroImage) : undefined,
        logo: absoluteUrl("/apple-icon.png"),
        email: settings.email,
        telephone: settings.phone?.replace(/[^+\d]/g, "") || undefined,
        address: {
          "@type": "PostalAddress",
          streetAddress: STUDIO_ADDRESS.street,
          addressLocality: STUDIO_ADDRESS.city,
          addressRegion: STUDIO_ADDRESS.region,
          postalCode: STUDIO_ADDRESS.postalCode,
          addressCountry: "US",
        },
        areaServed: areaServed(settings),
        priceRange: prices.length ? `${fmt(Math.min(...prices))}–${fmt(Math.max(...prices))}` : undefined,
        openingHoursSpecification: hours.map((h) => ({
          "@type": "OpeningHoursSpecification",
          dayOfWeek: `https://schema.org/${DAYS[h.weekday]}`,
          opens: h.startTime,
          closes: h.endTime === MIDNIGHT ? "00:00" : h.endTime,
        })),
        sameAs: [...(settings.instagram ? [`https://www.instagram.com/${settings.instagram}/`] : []), ...OTHER_PROFILES.map((p) => p.url)],
      },
      {
        "@type": "WebSite",
        "@id": `${siteOrigin()}/#website`,
        name: settings.businessName,
        url: siteOrigin(),
        inLanguage: "en-US",
        publisher: { "@id": businessId() },
      },
    ],
  };
}

/** The About page: who the photographer is and which studio they work for. */
export function photographerJsonLd(settings: Settings): JsonLd {
  return {
    "@context": "https://schema.org",
    "@type": "AboutPage",
    "@id": `${absoluteUrl("/about")}#page`,
    url: absoluteUrl("/about"),
    mainEntity: {
      "@type": "Person",
      "@id": `${absoluteUrl("/about")}#photographer`,
      name: PHOTOGRAPHER,
      jobTitle: "Portrait photographer",
      image: settings.aboutImage ? absoluteUrl(settings.aboutImage) : undefined,
      worksFor: businessRef(settings),
    },
  };
}

/** One service with the price of each package. */
export function serviceJsonLd(service: PublicService, settings: Settings): JsonLd {
  const url = absoluteUrl(`/services/${service.slug}`);
  return {
    "@context": "https://schema.org",
    "@type": "Service",
    "@id": `${url}#service`,
    name: service.name,
    description: service.description ?? service.tagline ?? undefined,
    serviceType: service.tagline ?? service.name,
    url,
    image: service.coverImage ? absoluteUrl(service.coverImage) : undefined,
    provider: businessRef(settings),
    areaServed: areaServed(settings),
    offers: service.packages.map((p) => ({
      "@type": "Offer",
      name: p.name,
      description: p.duration,
      price: ((p.salePrice ?? p.price) / 100).toFixed(2),
      priceCurrency: settings.currency,
      url: `${url}#${p.slug}`,
    })),
  };
}

/** The trail from the home page to this one, e.g. Sessions → Headshot Sessions. */
export function breadcrumbJsonLd(trail: { name: string; path: string }[]): JsonLd {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: trail.map((t, i) => ({ "@type": "ListItem", position: i + 1, name: t.name, item: absoluteUrl(t.path) })),
  };
}

export function faqJsonLd(faq: { q: string; a: string }[]): JsonLd {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faq.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
  };
}

/** A portfolio collection; names the studio as each photo's author and copyright holder. */
export function galleryJsonLd(
  collection: { slug: string; title: string; description: string | null; images: { url: string; alt: string | null; width: number; height: number }[] },
  settings: Settings,
): JsonLd {
  const url = absoluteUrl(`/portfolio/${collection.slug}`);
  const creator = { "@type": "Organization", "@id": businessId(), name: settings.businessName };
  return {
    "@context": "https://schema.org",
    "@type": "ImageGallery",
    "@id": `${url}#gallery`,
    name: collection.title,
    description: collection.description ?? undefined,
    url,
    creator,
    image: collection.images.map((i) => ({
      "@type": "ImageObject",
      contentUrl: absoluteUrl(i.url),
      width: i.width,
      height: i.height,
      caption: i.alt ?? undefined,
      creator,
      creditText: settings.businessName,
      copyrightNotice: `© ${settings.businessName}`,
    })),
  };
}

/**
 * Search result text for a service: what it is, where and from what price, then its description,
 * e.g. "Headshots and professional portraits in Tallahassee, Florida, from $100. Suitable for …"
 */
export function serviceDescription(
  s: { name: string; tagline: string | null; description: string | null; fromPrice: number | null },
  settings: Settings,
): string {
  const lead = (s.tagline || s.name).replace(/[.\s]+$/, "");
  const where = settings.location ? ` in ${settings.location}` : "";
  const price = s.fromPrice != null ? `, from ${formatMoney(s.fromPrice, settings.currency)}` : "";
  return [`${lead}${where}${price}.`, s.description].filter(Boolean).join(" ");
}

/** "Headshot Sessions" → "Headshot Sessions in Tallahassee", with the city from the settings. */
export function withCity(name: string, settings: Settings): string {
  const { city } = place(settings);
  return city ? `${name} in ${city}` : name;
}
