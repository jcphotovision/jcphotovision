import type { MetadataRoute } from "next";
import { prisma } from "@/lib/db";
import { OCCASIONS } from "@/lib/occasions";
import { absoluteUrl } from "@/lib/seo";

// Built on request, so services and collections published in the dashboard appear by themselves.
export const dynamic = "force-dynamic";

const PAGES = ["/", "/services", "/portfolio", "/about", "/contact", "/book"];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [services, collections] = await Promise.all([
    prisma.serviceCategory.findMany({
      where: { status: "PUBLISHED" },
      orderBy: { sortOrder: "asc" },
      select: { slug: true, coverImage: true, updatedAt: true, packages: { select: { updatedAt: true } } },
    }),
    prisma.portfolioCollection.findMany({
      where: { isPublished: true },
      orderBy: { sortOrder: "asc" },
      select: { slug: true, updatedAt: true, images: { orderBy: { sortOrder: "asc" }, select: { url: true } } },
    }),
  ]);

  return [
    ...PAGES.map((path) => ({ url: absoluteUrl(path) })),
    ...OCCASIONS.map((o) => ({ url: absoluteUrl(o.path) })),
    ...services.map((s) => ({
      url: absoluteUrl(`/services/${s.slug}`),
      // A price change counts as a change to the service's page.
      lastModified: new Date(Math.max(s.updatedAt.getTime(), ...s.packages.map((p) => p.updatedAt.getTime()))),
      images: s.coverImage ? [absoluteUrl(s.coverImage)] : undefined,
    })),
    ...collections.map((c) => ({
      url: absoluteUrl(`/portfolio/${c.slug}`),
      lastModified: c.updatedAt,
      images: c.images.map((i) => absoluteUrl(i.url)),
    })),
  ];
}
