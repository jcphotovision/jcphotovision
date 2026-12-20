import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { JsonLd } from "@/components/json-ld";
import { Reveal } from "@/components/reveal";
import { MasonryGallery } from "@/components/site/masonry-gallery";
import { prisma } from "@/lib/db";
import { breadcrumbJsonLd, galleryJsonLd } from "@/lib/seo";
import { getSettings } from "@/lib/settings";

type Props = { params: Promise<{ slug: string }> };

/** Stock demo collections the first version of the site had; old links land on the portfolio. */
const RETIRED = new Set(["quiet-light", "golden-hour", "together", "family-stories", "the-professionals"]);

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const [settings, c] = await Promise.all([
    getSettings(),
    prisma.portfolioCollection.findUnique({ where: { slug }, select: { title: true, subtitle: true, description: true } }),
  ]);
  if (!c) return {};
  const by = `By ${settings.businessName}, portrait photographer${settings.location ? ` in ${settings.location}` : ""}.`;
  return {
    title: c.subtitle ? `${c.title}: ${c.subtitle}` : c.title,
    description: [c.description, by].filter(Boolean).join(" "),
  };
}

export default async function CollectionPage({ params }: Props) {
  const { slug } = await params;
  const collection = await prisma.portfolioCollection.findUnique({
    where: { slug },
    include: { images: { orderBy: { sortOrder: "asc" } }, category: true },
  });
  if (!collection && RETIRED.has(slug)) redirect("/portfolio");
  if (!collection || !collection.isPublished) notFound();

  const all = await prisma.portfolioCollection.findMany({
    where: { isPublished: true },
    orderBy: { sortOrder: "asc" },
    select: { slug: true, title: true, subtitle: true, coverImage: true },
  });
  const settings = await getSettings();
  const idx = all.findIndex((c) => c.slug === slug);
  const next = all[(idx + 1) % all.length];

  return (
    <>
      <JsonLd data={galleryJsonLd(collection, settings)} />
      <JsonLd data={breadcrumbJsonLd([{ name: "Portfolio", path: "/portfolio" }, { name: collection.title, path: `/portfolio/${slug}` }])} />
      <section className="container-x pt-32 pb-12 md:pt-44 md:pb-16">
        <Reveal className="grid gap-8 md:grid-cols-[1.4fr_1fr] md:items-end">
          <div>
            <Link href="/portfolio" className="text-[14px] text-muted hover:text-ink">← Portfolio</Link>
            <p className="eyebrow mt-8">{collection.subtitle}</p>
            <h1 className="display mt-3 text-[clamp(3.25rem,8vw,7rem)]">{collection.title}</h1>
          </div>
          <div className="md:pb-3">
            <p className="text-lg leading-relaxed text-ink-2">{collection.description}</p>
            <p className="mt-4 text-[14px] text-muted">
              {collection.location}
              {collection.category ? ` · ${collection.category.name}` : ""}
            </p>
          </div>
        </Reveal>
      </section>

      <section className="container-x pb-24">
        <MasonryGallery photos={collection.images} />
      </section>

      <section className="container-x pb-24 text-center">
        <p className="text-muted">Love this style?</p>
        <div className="mt-5 flex flex-wrap justify-center gap-3">
          <Link href={collection.category ? `/book?service=${collection.category.slug}` : "/book"} className="btn btn-primary">
            Book a session
          </Link>
          <Link href="/services" className="btn btn-outline">See pricing</Link>
        </div>
      </section>

      {next && next.slug !== slug && (
        <Link href={`/portfolio/${next.slug}`} className="group relative block overflow-hidden bg-black text-white">
          <Image src={next.coverImage} alt="" fill sizes="100vw" className="object-cover object-[50%_30%] opacity-55 transition-transform duration-[1.6s] ease-[var(--ease-apple)] group-hover:scale-105" />
          <div className="container-x relative flex min-h-[56vh] flex-col items-center justify-center text-center">
            <p className="eyebrow text-white/70">Next collection</p>
            <p className="display mt-3 text-6xl md:text-8xl">{next.title}</p>
            <p className="mt-3 text-white/75">{next.subtitle}</p>
          </div>
        </Link>
      )}
    </>
  );
}
