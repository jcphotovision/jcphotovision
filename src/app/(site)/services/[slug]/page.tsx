import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Reveal } from "@/components/reveal";
import { prisma } from "@/lib/db";
import { formatMoney } from "@/lib/money";
import { computeDeposit, depositLabel } from "@/lib/pricing";
import { getSettings } from "@/lib/settings";
import { formatDuration } from "@/lib/time";
import { splitLines } from "@/lib/utils";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const p = await prisma.package.findUnique({ where: { slug }, select: { name: true, description: true } });
  return p ? { title: p.name, description: p.description ?? undefined } : {};
}

export default async function PackagePage({ params }: Props) {
  const { slug } = await params;
  const [settings, pkg] = await Promise.all([
    getSettings(),
    prisma.package.findUnique({
      where: { slug },
      include: {
        category: { include: { packages: { where: { isActive: true }, orderBy: { sortOrder: "asc" } } } },
        addOns: { where: { isActive: true }, orderBy: { sortOrder: "asc" } },
      },
    }),
  ]);
  if (!pkg || !pkg.isActive) notFound();
  const fmt = (c: number) => formatMoney(c, settings.currency);
  const siblings = pkg.category.packages.filter((p) => p.id !== pkg.id);

  return (
    <>
      <section className="container-x pt-24 pb-24 md:pt-32">
        <div className="grid gap-12 md:grid-cols-2 md:gap-16">
          <div className="md:sticky md:top-28 md:self-start">
            <div className="tile relative aspect-[4/5] bg-mist">
              {pkg.coverImage && <Image src={pkg.coverImage} alt={pkg.name} fill priority sizes="(min-width:768px) 50vw, 100vw" className="object-cover" />}
            </div>
          </div>

          <Reveal className="md:pt-10">
            <Link href={`/services#${pkg.category.slug}`} className="text-[14px] text-muted hover:text-ink">
              ← {pkg.category.name}
            </Link>
            <h1 className="display mt-8 text-[clamp(3.25rem,7vw,6rem)]">{pkg.name}</h1>
            <p className="mt-2 text-xl text-ink-2">{pkg.subtitle}</p>

            <div className="mt-8 flex flex-wrap items-baseline gap-x-4 gap-y-1">
              <span className="text-4xl font-semibold tracking-tight">{fmt(pkg.price)}</span>
              <span className="text-[15px] text-muted">{formatDuration(pkg.durationMinutes)}</span>
            </div>
            <p className="mt-2 text-[14px] text-muted">
              Reserve with a {depositLabel(pkg, fmt)} ({fmt(computeDeposit(pkg, pkg.price))}). Balance due on the day.
            </p>

            <p className="mt-8 text-lg leading-relaxed text-ink-2">{pkg.description}</p>

            <div className="mt-10">
              <p className="eyebrow">What&apos;s included</p>
              <ul className="mt-5 space-y-3 text-[16px]">
                {splitLines(pkg.inclusions).map((line) => (
                  <li key={line} className="flex gap-3 border-b border-hairline pb-3">
                    <span className="mt-[12px] h-px w-3 shrink-0 bg-gold" />
                    {line}
                  </li>
                ))}
              </ul>
            </div>

            {pkg.addOns.length > 0 && (
              <div className="mt-12">
                <p className="eyebrow">Available add-ons</p>
                <ul className="mt-5 space-y-3 text-[15px]">
                  {pkg.addOns.map((a) => (
                    <li key={a.id} className="flex justify-between gap-4">
                      <span className="text-ink-2">{a.name}</span>
                      <span className="text-muted">
                        {fmt(a.price)}
                        {a.unitLabel ? ` ${a.unitLabel}` : ""}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className="mt-12 flex flex-wrap items-center gap-5">
              <Link href={`/book?package=${pkg.slug}`} className="btn btn-primary btn-lg">Book this session</Link>
              <Link href="/contact" className="link-arrow text-[15px]">Ask a question</Link>
            </div>
          </Reveal>
        </div>
      </section>

      {siblings.length > 0 && (
        <section className="bg-mist">
          <div className="container-x py-20 md:py-28">
            <h2 className="display text-4xl md:text-5xl">More {pkg.category.name.toLowerCase()} sessions</h2>
            <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {siblings.map((p) => (
                <Link key={p.id} href={`/services/${p.slug}`} className="tile group block bg-white">
                  <div className="img-zoom relative aspect-[4/3] overflow-hidden">
                    {p.coverImage && <Image src={p.coverImage} alt={p.name} fill sizes="(min-width:1024px) 33vw, 50vw" className="object-cover object-[50%_30%]" />}
                  </div>
                  <div className="flex items-baseline justify-between p-6">
                    <span className="display text-3xl">{p.name}</span>
                    <span className="text-[15px] text-muted">{fmt(p.price)}</span>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}
    </>
  );
}
