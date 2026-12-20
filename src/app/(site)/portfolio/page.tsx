import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Reveal } from "@/components/reveal";
import { PageIntro } from "@/components/site/page-intro";
import { prisma } from "@/lib/db";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Portrait Portfolio — Tallahassee Photographer",
  description:
    "Recent portraits by Jcphotovision, a photographer in Tallahassee, Florida: birthdays, graduates, families, maternity and newborn, studio beauty, men's portraits and creative sets.",
};

export default async function PortfolioPage({ searchParams }: { searchParams: Promise<{ category?: string }> }) {
  const { category } = await searchParams;
  const [categories, collections] = await Promise.all([
    prisma.serviceCategory.findMany({
      where: { status: "PUBLISHED", collections: { some: { isPublished: true } } },
      orderBy: { sortOrder: "asc" },
      select: { slug: true, name: true },
    }),
    prisma.portfolioCollection.findMany({
      where: { isPublished: true, ...(category ? { category: { slug: category } } : {}) },
      orderBy: { sortOrder: "asc" },
      include: { _count: { select: { images: true } } },
    }),
  ]);

  return (
    <>
      <PageIntro
        eyebrow="Portfolio"
        title={
          <>
            People, <em>beautifully</em> seen.
          </>
        }
        lead="A selection of recent portrait work — studio and natural light, solo and together."
      />

      <div className="container-x">
        <nav className="no-scrollbar -mx-5 flex gap-2 overflow-x-auto px-5 pb-2" aria-label="Filter by category">
          {[{ slug: "", name: "All work" }, ...categories].map((c) => {
            const active = (category ?? "") === c.slug;
            return (
              <Link
                key={c.slug || "all"}
                href={c.slug ? `/portfolio?category=${c.slug}` : "/portfolio"}
                scroll={false}
                className={cn(
                  "shrink-0 rounded-full px-5 py-2 text-[14px] transition-colors",
                  active ? "bg-primary text-on-primary" : "bg-mist text-ink-2 hover:bg-hairline",
                )}
              >
                {c.name}
              </Link>
            );
          })}
        </nav>
      </div>

      <section className="container-x pt-10 pb-28 md:pb-40">
        <div className="grid gap-x-6 gap-y-14 sm:grid-cols-2 lg:grid-cols-3">
          {collections.map((c, i) => (
            <Reveal key={c.id} eager={i < 3} delay={(i % 3) * 100}>
              <Link href={`/portfolio/${c.slug}`} className="group block">
                <div className="img-zoom tile relative aspect-[4/5] bg-mist">
                  <Image src={c.coverImage} alt={c.title} fill loading={i === 0 ? "eager" : "lazy"} fetchPriority={i === 0 ? "high" : "auto"} sizes="(min-width:1024px) 33vw, (min-width:640px) 50vw, 100vw" className="object-cover" />
                </div>
                <div className="mt-5 flex items-baseline justify-between gap-4">
                  <div>
                    <h2 className="display text-3xl">{c.title}</h2>
                    <p className="mt-1 text-[14px] text-muted">{c.subtitle}</p>
                  </div>
                  <span className="text-[13px] text-faint">{c._count.images} images</span>
                </div>
              </Link>
            </Reveal>
          ))}
        </div>
        {collections.length === 0 && <p className="py-20 text-center text-muted">No collections in this category yet.</p>}
      </section>
    </>
  );
}
