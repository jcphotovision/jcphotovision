import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { JsonLd } from "@/components/json-ld";
import { Reveal } from "@/components/reveal";
import { formatMoney } from "@/lib/money";
import { type OccasionId, currentSections, occasion, occasionPhotos } from "@/lib/occasions";
import { type PublicService, loadServices } from "@/lib/public-catalog";
import { breadcrumbJsonLd, faqJsonLd } from "@/lib/seo";
import { type Settings, getSettings } from "@/lib/settings";

async function occasionServices(id: OccasionId, settings: Settings) {
  const { services: slugs } = occasion(id);
  const services = await loadServices(settings, { slug: { in: slugs } });
  return services.sort((a, b) => slugs.indexOf(a.slug) - slugs.indexOf(b.slug));
}

function lowestPrice(services: PublicService[], settings: Settings) {
  const prices = services.flatMap((s) => s.fromPrice ?? []);
  return prices.length ? formatMoney(Math.min(...prices), settings.currency) : null;
}

export async function occasionMetadata(id: OccasionId): Promise<Metadata> {
  const settings = await getSettings();
  const o = occasion(id);
  return { title: o.title, description: o.description(lowestPrice(await occasionServices(id, settings), settings)) };
}

/** A page for one of the studio's main lines of work: what it is, photos, prices and answers. */
export async function OccasionPage({ id }: { id: OccasionId }) {
  const o = occasion(id);
  const settings = await getSettings();
  const [services, photos] = await Promise.all([occasionServices(id, settings), occasionPhotos(o.photos)]);
  const fmt = (c: number) => formatMoney(c, settings.currency);
  const from = lowestPrice(services, settings);
  const [lead, ...gallery] = photos;

  const priced = services.filter((s) => s.fromPrice != null);
  const faq = [
    ...(priced.length
      ? [
          {
            q: `How much do ${o.label.toLowerCase()} cost in Tallahassee?`,
            a: `At ${settings.businessName}, ${priced.map((s) => `${s.name} start at ${fmt(s.fromPrice!)}`).join(" and ")}. You pay a deposit to reserve the date, and the balance on or before the day of the session.`,
          },
        ]
      : []),
    ...o.faq,
  ];

  return (
    <>
      <JsonLd data={faqJsonLd(faq)} />
      <JsonLd data={breadcrumbJsonLd([{ name: settings.businessName, path: "/" }, { name: o.label, path: o.path }])} />

      <section className="container-x pt-28 pb-20 md:pt-40 md:pb-28">
        {/* The first thing visitors see: no <Reveal> here, it would hide the heading and photo until the scripts have loaded. */}
        <div className="grid items-center gap-12 md:grid-cols-2 md:gap-20">
          <div className="animate-fade-up">
            {/* The small line is part of the heading: it carries the words people search for. */}
            <h1>
              <span className="eyebrow block">{o.keyword}</span>{" "}
              <span className="display mt-4 block text-[clamp(3rem,6.4vw,5.75rem)] text-balance">
                {o.heading[0]}
                <em>{o.heading[1]}</em>
                {o.heading[2]}
              </span>
            </h1>
            <p className="mt-8 text-xl leading-relaxed text-ink-2">{o.lead}</p>
            {from && (
              <p className="mt-4 text-[15px] text-muted">
                Sessions from <span className="font-semibold text-ink">{from}</span>
              </p>
            )}
            <div className="mt-10 flex flex-wrap items-center gap-5">
              <Link href="#packages" className="btn btn-primary btn-lg">See packages</Link>
              <Link href="/contact" className="link-arrow text-[15px]">Ask a question</Link>
            </div>
          </div>
          {lead && (
            <div className="tile relative aspect-[4/5] bg-mist">
              <Image src={lead.url} alt={lead.alt ?? o.label} fill preload fetchPriority="high" sizes="(min-width:768px) 50vw, 100vw" className="object-cover object-[50%_25%]" />
            </div>
          )}
        </div>
      </section>

      <section className="bg-mist">
        <div className="container-x grid gap-x-16 gap-y-12 py-20 md:grid-cols-3 md:py-28">
          {currentSections(o, settings.timezone).map((s, i) => (
            <Reveal key={s.title} delay={i * 100}>
              <h2 className="display text-3xl md:text-4xl">{s.title}</h2>
              <p className="mt-4 leading-relaxed text-muted">{s.body}</p>
            </Reveal>
          ))}
        </div>
      </section>

      {gallery.length > 0 && (
        <section className="container-x py-20 md:py-28">
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-5">
            {gallery.map((p) => (
              <div key={p.url} className="relative aspect-[4/5] overflow-hidden rounded-2xl bg-mist">
                <Image src={p.url} alt={p.alt ?? o.label} fill sizes="(min-width:768px) 25vw, 50vw" className="object-cover object-[50%_25%]" />
              </div>
            ))}
          </div>
          <Link href={`/portfolio/${o.collection}`} className="link-arrow mt-10 text-[15px]">See more in the portfolio</Link>
        </section>
      )}

      {services.length > 0 && (
        <section id="packages" className="scroll-mt-24 bg-mist">
          <div className="container-x py-20 md:py-28">
            <h2 className="display text-5xl md:text-6xl">Packages and prices</h2>
            <div className="mt-12 grid gap-6 lg:grid-cols-2">
              {services.map((s) => (
                <div key={s.id} className="tile bg-surface p-7 md:p-9">
                  <h3 className="display text-3xl md:text-4xl">{s.name}</h3>
                  {s.description && <p className="mt-3 text-[15px] leading-relaxed text-muted">{s.description}</p>}
                  <ul className="mt-6 divide-y divide-hairline border-y border-hairline text-[15px]">
                    {s.packages.map((p) => (
                      <li key={p.id} className="flex items-center justify-between gap-4 py-4">
                        <span>
                          <span className="font-medium">{p.name}</span>
                          <span className="mt-0.5 block text-[14px] text-muted">{p.duration}</span>
                        </span>
                        <span className="flex items-center gap-5">
                          <span className="font-semibold">{fmt(p.salePrice ?? p.price)}</span>
                          <Link href={`/book?package=${p.slug}`} className="link-arrow" aria-label={`Book ${s.name}, ${p.name}`}>Book</Link>
                        </span>
                      </li>
                    ))}
                  </ul>
                  <Link href={`/services/${s.slug}`} className="link-arrow mt-6 text-[15px]">Session details</Link>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      <section className="container-x py-24 md:py-32">
        <div className="grid gap-10 md:grid-cols-[1fr_1.6fr] md:gap-20">
          <div>
            <p className="eyebrow">FAQ</p>
            <h2 className="display mt-3 text-5xl md:text-6xl">Good to know.</h2>
          </div>
          {/* Shown in full rather than folded away: short, direct answers are what visitors and AI search look for. */}
          <dl className="divide-y divide-hairline border-y border-hairline">
            {faq.map((f) => (
              <div key={f.q} className="py-6">
                <dt className="text-lg font-medium">{f.q}</dt>
                <dd className="mt-2 max-w-2xl leading-relaxed text-muted">{f.a}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>
    </>
  );
}
