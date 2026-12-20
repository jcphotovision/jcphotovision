import Image from "next/image";
import Link from "next/link";
import { HeroPhoto } from "@/components/hero-photo";
import { JsonLd } from "@/components/json-ld";
import { Reveal } from "@/components/reveal";
import { prisma } from "@/lib/db";
import { formatMoney } from "@/lib/money";
import { getSettings } from "@/lib/settings";
import { allowanceLines, durationText, effectivePrice } from "@/lib/catalog";
import { OCCASIONS, occasionPhotos } from "@/lib/occasions";
import { loadServices } from "@/lib/public-catalog";
import { businessJsonLd } from "@/lib/seo";
import { DELIVERY_HOURS } from "@/lib/studio";
import { splitLines } from "@/lib/utils";

const STEPS = [
  { n: "01", title: "Book online", body: "Choose your session, pick a date that suits you and reserve it with a deposit — all in a few minutes." },
  { n: "02", title: "Plan together", body: "A personal consultation on wardrobe, location and mood so you arrive feeling prepared and confident." },
  { n: "03", title: "The session", body: "Relaxed, gently guided and never stiff. Most clients tell us it felt more like an afternoon with a friend." },
  { n: "04", title: "Your gallery", body: `Retouched portraits in a private online gallery, usually within ${DELIVERY_HOURS} hours — favourite, download and share in full resolution.` },
];

// Real clients' own words only, used with their permission. The section stays hidden while this is empty.
const TESTIMONIALS: { quote: string; name: string; session: string }[] = [];

export default async function HomePage() {
  const [settings, collections, categories, signature] = await Promise.all([
    getSettings(),
    prisma.portfolioCollection.findMany({
      where: { isPublished: true },
      orderBy: [{ isFeatured: "desc" }, { sortOrder: "asc" }],
      take: 7,
    }),
    getSettings().then((s) => loadServices(s, {})),
    prisma.package.findFirst({
      where: { isActive: true, isFeatured: true, category: { status: "PUBLISHED", mode: "BOOKABLE" } },
      include: { category: { select: { name: true, coverImage: true } } },
      orderBy: [{ category: { sortOrder: "asc" } }, { sortOrder: "asc" }],
    }),
  ]);

  const currency = settings.currency;
  const [business, occasionCovers, heroPhoto] = await Promise.all([
    businessJsonLd(settings),
    Promise.all(OCCASIONS.map(async (o) => (await occasionPhotos(o.photos)).at(0))),
    settings.heroImage ? prisma.portfolioImage.findFirst({ where: { url: settings.heroImage }, select: { alt: true } }) : null,
  ]);

  return (
    <>
      <JsonLd data={business} />

      {/* ─── Hero ─────────────────────────────────────────────── */}
      <section className="relative isolate h-[100svh] min-h-[620px] overflow-hidden bg-black text-white">
        {settings.heroImage && (
          <HeroPhoto
            src={settings.heroImage}
            alt={heroPhoto?.alt || `Portrait by ${settings.businessName}`}
            focusX={settings.heroFocusX}
            focusY={settings.heroFocusY}
            filter={settings.heroFilter}
            priority
            // On a portrait screen a landscape hero is cropped to fill the height, so it renders ~1.5× the height wide.
            sizes="(orientation: portrait) 150vh, 100vw"
            className="animate-hero opacity-90"
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-b from-black/45 via-black/5 to-black/70" />
        <div className="container-x relative z-10 flex h-full flex-col items-center justify-end pb-20 text-center md:pb-28">
          {/* The small line is part of the heading: it says what the studio does and where. */}
          <h1>
            <span className="eyebrow animate-fade-up block text-white/75 [animation-delay:200ms]">
              {settings.tagline}
              {settings.location ? ` · ${settings.location.split(",")[0]}` : ""}
            </span>{" "}
            <span className="display animate-fade-up mt-5 block text-[clamp(3.25rem,10vw,9rem)] text-balance [animation-delay:350ms]">
              Portraits that feel <br className="hidden sm:block" />
              like <em>you</em>.
            </span>
          </h1>
          <p className="animate-fade-up mt-6 max-w-xl text-[17px] text-white/80 md:text-xl [animation-delay:500ms]">
            Intimate, editorial and timeless — portrait sessions designed around who you are.
          </p>
          <div className="animate-fade-up mt-10 flex flex-col gap-3 sm:flex-row [animation-delay:650ms]">
            <Link href="/book" className="btn btn-light btn-lg">Book a session</Link>
            <Link href="/portfolio" className="btn btn-ghost-light btn-lg">View portfolio</Link>
          </div>
        </div>
      </section>

      {/* ─── Statement ────────────────────────────────────────── */}
      <section className="container-x py-28 md:py-40">
        <Reveal>
          <p className="display mx-auto max-w-5xl text-center text-[clamp(2rem,4.6vw,4.25rem)] leading-[1.08]">
            Every portrait is a quiet collaboration between <em>light</em>, <em>story</em> and the person in front of the lens.{" "}
            <span className="text-faint">Mine is to make you feel at ease — the camera does the rest.</span>
          </p>
        </Reveal>
      </section>

      {/* ─── Occasions: the studio's main lines of work ──────── */}
      <section className="container-x pb-28 md:pb-40">
        <Reveal className="mb-10">
          <p className="eyebrow">Photography in Tallahassee</p>
          <h2 className="display mt-3 text-5xl md:text-6xl">What are you celebrating?</h2>
        </Reveal>
        <div className="grid gap-x-5 gap-y-10 md:grid-cols-3">
          {OCCASIONS.map((o, i) => {
            const cover = occasionCovers[i];
            return (
              <Reveal key={o.id} delay={i * 100}>
                <Link href={o.path} className="group block">
                  <div className="img-zoom tile relative aspect-[4/5] bg-mist">
                    {cover && <Image src={cover.url} alt={cover.alt ?? o.label} fill sizes="(min-width:768px) 33vw, 100vw" className="object-cover object-[50%_25%]" />}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />
                    <h3 className="display absolute inset-x-0 bottom-0 p-7 text-4xl text-white">{o.label}</h3>
                  </div>
                  <p className="mt-4 text-[15px] leading-relaxed text-muted">{o.lead}</p>
                </Link>
              </Reveal>
            );
          })}
        </div>
      </section>

      {/* ─── Selected work rail ───────────────────────────────── */}
      <section className="pb-28 md:pb-40">
        <div className="container-x mb-10 flex items-end justify-between gap-6">
          <Reveal>
            <p className="eyebrow">Selected work</p>
            <h2 className="display mt-3 text-5xl md:text-6xl">The portfolio</h2>
          </Reveal>
          <Link href="/portfolio" className="link-arrow hidden text-[15px] sm:inline-flex">View all work</Link>
        </div>
        <div className="no-scrollbar flex snap-x snap-mandatory gap-4 overflow-x-auto scroll-px-5 px-5 md:gap-6 md:scroll-px-10 md:px-10 xl:px-[max(2.5rem,calc((100vw-1280px)/2+2.5rem))]">
          {collections.map((c, i) => (
            <Link
              key={c.id}
              href={`/portfolio/${c.slug}`}
              className="group relative w-[78vw] shrink-0 snap-start sm:w-[44vw] lg:w-[29vw]"
            >
              <div className="img-zoom tile relative aspect-[3/4] bg-mist">
                <Image src={c.coverImage} alt={c.title} fill sizes="(min-width:1024px) 30vw, (min-width:640px) 45vw, 80vw" className="object-cover" priority={i < 2} />
                <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-transparent" />
                <div className="absolute inset-x-0 bottom-0 p-6 text-white md:p-7">
                  <p className="eyebrow text-white/70">{c.subtitle}</p>
                  <p className="display mt-1.5 text-3xl md:text-4xl">{c.title}</p>
                </div>
              </div>
            </Link>
          ))}
        </div>
        <div className="container-x mt-8 sm:hidden">
          <Link href="/portfolio" className="link-arrow text-[15px]">View all work</Link>
        </div>
      </section>

      {/* ─── Sessions ─────────────────────────────────────────── */}
      <section className="bg-mist py-28 md:py-36">
        <div className="container-x">
          <Reveal className="mx-auto mb-14 max-w-2xl text-center md:mb-20">
            <p className="eyebrow">Sessions</p>
            <h2 className="display mt-3 text-5xl md:text-7xl">Made for every chapter.</h2>
            <p className="mt-5 text-lg text-muted">
              From graduations, families and holidays to events, proposals and creative shoots — find the session that fits your story.
            </p>
          </Reveal>
          <div className="grid gap-5 md:grid-cols-2">
            {categories.map((c, i) => (
              <Reveal key={c.id} delay={(i % 2) * 120}>
                <div className="tile group flex h-full flex-col bg-surface">
                  <div className="px-8 pt-10 text-center md:px-12 md:pt-12">
                    <h3 className="display text-4xl md:text-5xl">{c.name}</h3>
                    <p className="mt-2 text-lg text-ink-2">{c.tagline}</p>
                    {c.fromPrice != null && (
                      <p className="mt-2 text-[15px] text-muted">From {formatMoney(c.fromPrice, currency)}</p>
                    )}
                    <div className="mt-5 flex items-center justify-center gap-6 text-[15px]">
                      <Link href={`/services/${c.slug}`} className="link-arrow">Learn more</Link>
                      {c.packages.length > 0 ? (
                        <Link href={`/book?service=${c.slug}`} className="link-arrow">Book</Link>
                      ) : (
                        c.requests[0] && <Link href={`/request?type=${c.requests[0].type}&service=${c.slug}`} className="link-arrow">Enquire</Link>
                      )}
                    </div>
                  </div>
                  {c.coverImage && (
                    <div className="img-zoom relative mt-10 aspect-[16/11] overflow-hidden">
                      <Image src={c.coverImage} alt={c.name} fill sizes="(min-width:768px) 50vw, 100vw" className="object-cover object-[50%_25%]" />
                    </div>
                  )}
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ─── Experience ───────────────────────────────────────── */}
      <section className="container-x py-28 md:py-40">
        <Reveal className="max-w-2xl">
          <p className="eyebrow">The experience</p>
          <h2 className="display mt-3 text-5xl md:text-7xl">
            Simple, from the <em>first click</em> to the final frame.
          </h2>
        </Reveal>
        <div className="mt-16 grid gap-x-10 gap-y-14 sm:grid-cols-2 lg:grid-cols-4">
          {STEPS.map((s, i) => (
            <Reveal key={s.n} delay={i * 100}>
              <div className="border-t border-ink pt-6">
                <p className="display text-5xl text-gold">{s.n}</p>
                <h3 className="mt-6 text-xl font-semibold tracking-tight">{s.title}</h3>
                <p className="mt-3 text-[15px] leading-relaxed text-muted">{s.body}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      {/* ─── Signature package ───────────────────────────────── */}
      {signature && (
        <section className="container-x pb-28 md:pb-40">
          <div className="grid items-center gap-12 md:grid-cols-2 md:gap-20">
            <Reveal>
              <div className="img-zoom tile relative aspect-[4/5] bg-mist">
                {(signature.coverImage ?? signature.category.coverImage) && (
                  <Image src={(signature.coverImage ?? signature.category.coverImage)!} alt={signature.name} fill sizes="(min-width:768px) 50vw, 100vw" className="object-cover" />
                )}
              </div>
            </Reveal>
            <Reveal delay={150}>
              <p className="eyebrow text-gold">Most loved · {signature.category.name}</p>
              <h2 className="display mt-3 text-6xl md:text-7xl">{signature.name}</h2>
              {signature.subtitle && <p className="mt-4 text-xl text-ink-2">{signature.subtitle}</p>}
              {signature.description && <p className="mt-6 text-[17px] leading-relaxed text-muted">{signature.description}</p>}
              <div className="mt-8 flex items-baseline gap-3">
                <span className="display text-5xl">{formatMoney(effectivePrice(signature), currency)}</span>
                <span className="text-[15px] text-muted">· {durationText(signature)}</span>
              </div>
              <ul className="mt-8 grid gap-3 border-t border-hairline pt-8 text-[15px] text-ink-2 sm:grid-cols-2">
                {[...allowanceLines(signature), ...splitLines(signature.inclusions)].map((line) => (
                  <li key={line} className="flex gap-3">
                    <span className="mt-[9px] h-px w-3 shrink-0 bg-gold" />
                    {line}
                  </li>
                ))}
              </ul>
              <div className="mt-10 flex flex-wrap items-center gap-6">
                <Link href={`/book?package=${signature.slug}`} className="btn btn-primary btn-lg">
                  Book {signature.category.name}
                </Link>
                <Link href="/services" className="link-arrow text-[15px]">Compare all sessions</Link>
              </div>
            </Reveal>
          </div>
        </section>
      )}

      {/* ─── Testimonials ─────────────────────────────────────── */}
      {TESTIMONIALS.length > 0 && (
        <section className="bg-inverse py-28 text-white md:py-36">
          <div className="container-x">
            <Reveal className="text-center">
              <p className="eyebrow text-white/50">Kind words</p>
            </Reveal>
            <div className="mt-14 grid gap-14 md:grid-cols-3 md:gap-10">
              {TESTIMONIALS.map((t, i) => (
                <Reveal key={t.name} delay={i * 120}>
                  <figure className="text-center">
                    <blockquote className="display text-[1.9rem] leading-[1.2] md:text-[2.1rem]">&ldquo;{t.quote}&rdquo;</blockquote>
                    <figcaption className="mt-8 text-[13px] tracking-wide text-white/55">
                      {t.name} · {t.session}
                    </figcaption>
                  </figure>
                </Reveal>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* ─── Closing CTA ──────────────────────────────────────── */}
      <section className="relative overflow-hidden bg-black text-white">
        {collections[1] && (
          <Image src={collections[1].coverImage} alt="" fill sizes="100vw" className="object-cover object-[50%_35%] opacity-60" />
        )}
        <div className="container-x relative flex min-h-[78vh] flex-col items-center justify-center py-28 text-center">
          <Reveal>
            <h2 className="display text-[clamp(3rem,8vw,7rem)]">
              Your story,
              <br />
              <em>beautifully</em> told.
            </h2>
            <p className="mx-auto mt-6 max-w-md text-lg text-white/80">
              Limited sessions each month. Reserve your date online in minutes.
            </p>
            <Link href="/book" className="btn btn-light btn-lg mt-10">Check availability</Link>
          </Reveal>
        </div>
      </section>
    </>
  );
}
