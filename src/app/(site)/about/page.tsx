import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { JsonLd } from "@/components/json-ld";
import { Reveal } from "@/components/reveal";
import { prisma } from "@/lib/db";
import { photographerJsonLd } from "@/lib/seo";
import { getSettings } from "@/lib/settings";
import { DELIVERY_HOURS, NEARBY_TOWNS, PHOTOGRAPHER, SINCE_YEAR } from "@/lib/studio";

export const metadata: Metadata = {
  title: `Meet ${PHOTOGRAPHER}, Tallahassee Photographer`,
  description: `${PHOTOGRAPHER} is the photographer behind Jcphotovision in Tallahassee, Florida: graduation, family and holiday portraits in the studio and on location since ${SINCE_YEAR}.`,
};

const PILLARS = [
  { title: "Unhurried", body: "Sessions are never rushed. We take the time to talk, laugh and settle in — the best portraits happen once you forget the camera." },
  { title: "Honest", body: "Retouching that refines, never replaces. You'll look like yourself on your very best day." },
  { title: "Considered", body: "Every detail — light, location, wardrobe, mood — is planned with you before we ever pick up a camera." },
];

export default async function AboutPage() {
  const [settings, strip] = await Promise.all([
    getSettings(),
    prisma.portfolioImage.findMany({ where: { collection: { isPublished: true } }, orderBy: { sortOrder: "asc" }, take: 6, distinct: ["collectionId"] }),
  ]);

  return (
    <>
      <JsonLd data={photographerJsonLd(settings)} />
      <section className="container-x pt-28 pb-24 md:pt-40 md:pb-32">
        <div className="grid items-center gap-12 md:grid-cols-2 md:gap-20">
          <Reveal>
            <div className="tile relative aspect-[4/5] bg-mist">
              {settings.aboutImage && <Image src={settings.aboutImage} alt="Inside the studio" fill priority sizes="(min-width:768px) 50vw, 100vw" className="object-cover" />}
            </div>
          </Reveal>
          <Reveal delay={150}>
            <p className="eyebrow">About {PHOTOGRAPHER}</p>
            <h1 className="display mt-4 text-[clamp(3rem,7vw,6rem)]">
              Behind the <em>lens</em>.
            </h1>
            <p className="mt-8 text-xl leading-relaxed text-ink-2">
              I&apos;m {PHOTOGRAPHER}, the photographer behind {settings.businessName}. I&apos;ve photographed people professionally since {SINCE_YEAR}:
              graduates, families, holidays, birthdays and everything in between.
            </p>
            {settings.aboutText && <p className="mt-6 leading-relaxed text-muted">{settings.aboutText}</p>}
            <p className="mt-6 leading-relaxed text-muted">
              Based in {settings.location ?? "the city"}, I photograph in the studio and on location around town, and in {NEARBY_TOWNS.join(", ")}{" "}
              and other towns nearby. You can often book for the same day, and your edited photos are usually ready within {DELIVERY_HOURS} hours.
            </p>
            <div className="mt-10 flex flex-wrap items-center gap-5">
              <Link href="/book" className="btn btn-primary btn-lg">Book a session</Link>
              <Link href="/contact" className="link-arrow text-[15px]">Say hello</Link>
            </div>
          </Reveal>
        </div>
      </section>

      <section className="bg-mist">
        <div className="container-x py-24 md:py-32">
          <Reveal className="max-w-2xl">
            <p className="eyebrow">Philosophy</p>
            <h2 className="display mt-3 text-5xl md:text-6xl">How I work.</h2>
          </Reveal>
          <div className="mt-14 grid gap-6 md:grid-cols-3">
            {PILLARS.map((p, i) => (
              <Reveal key={p.title} delay={i * 120}>
                <div className="tile h-full bg-surface p-9">
                  <p className="display text-4xl">{p.title}</p>
                  <p className="mt-4 leading-relaxed text-muted">{p.body}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section className="py-24 md:py-32">
        <div className="no-scrollbar flex gap-4 overflow-x-auto px-5 md:px-10">
          {strip.map((img) => (
            <div key={img.id} className="relative aspect-[3/4] w-[60vw] shrink-0 overflow-hidden rounded-2xl bg-mist sm:w-[32vw] lg:w-[22vw]">
              <Image src={img.url} alt={img.alt ?? ""} fill sizes="(min-width:1024px) 22vw, 60vw" className="object-cover" />
            </div>
          ))}
        </div>
      </section>
    </>
  );
}
