import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Reveal } from "@/components/reveal";
import { PageIntro } from "@/components/site/page-intro";
import { prisma } from "@/lib/db";
import { formatMoney } from "@/lib/money";
import { depositLabel } from "@/lib/pricing";
import { getSettings } from "@/lib/settings";
import { formatDuration } from "@/lib/time";
import { splitLines } from "@/lib/utils";

export const metadata: Metadata = { title: "Sessions & Pricing" };

const FAQ = [
  {
    q: "How does booking work?",
    a: "Choose a session, add any extras, pick an available date and time, sign the session agreement online and pay a deposit to secure your spot. You'll receive a confirmation right away.",
  },
  {
    q: "When is the remaining balance due?",
    a: "The balance is due on or before your session date. You can pay by card, bank transfer or in person.",
  },
  {
    q: "Can I reschedule?",
    a: "Yes — you can reschedule once at no cost with at least 72 hours' notice, subject to availability. Outdoor sessions are rescheduled free of charge in case of bad weather.",
  },
  {
    q: "What should I wear?",
    a: "After booking you'll receive a style guide, and Signature and Editorial clients get a personal wardrobe consultation. Simple, textured fabrics and solid tones always photograph beautifully.",
  },
  {
    q: "How will I receive my photos?",
    a: "Your retouched portraits are delivered to a private online gallery where you can mark favourites, download in full resolution and order prints.",
  },
];

export default async function ServicesPage() {
  const [settings, categories, addOns] = await Promise.all([
    getSettings(),
    prisma.serviceCategory.findMany({
      where: { isActive: true },
      orderBy: { sortOrder: "asc" },
      include: { packages: { where: { isActive: true }, orderBy: { sortOrder: "asc" } } },
    }),
    prisma.addOn.findMany({ where: { isActive: true }, orderBy: { sortOrder: "asc" } }),
  ]);
  const fmt = (c: number) => formatMoney(c, settings.currency);

  return (
    <>
      <PageIntro
        eyebrow="Sessions & pricing"
        title={
          <>
            Find your <em>session</em>.
          </>
        }
        lead="Transparent pricing, thoughtfully curated sessions and a booking process that takes just a few minutes."
      />

      <div className="sticky top-14 z-30 border-y border-hairline glass md:top-16">
        <nav className="container-x no-scrollbar flex gap-7 overflow-x-auto py-3.5 text-[14px]" aria-label="Session categories">
          {categories.map((c) => (
            <a key={c.slug} href={`#${c.slug}`} className="shrink-0 text-ink-2 hover:text-ink">
              {c.name}
            </a>
          ))}
          <a href="#add-ons" className="shrink-0 text-ink-2 hover:text-ink">Add-ons</a>
          <a href="#faq" className="shrink-0 text-ink-2 hover:text-ink">FAQ</a>
        </nav>
      </div>

      {categories.map((cat, ci) => (
        <section key={cat.id} id={cat.slug} className={ci % 2 ? "scroll-mt-28 bg-mist" : "scroll-mt-28"}>
          <div className="container-x py-24 md:py-32">
            <Reveal className="mb-14 grid gap-6 md:grid-cols-2 md:items-end">
              <div>
                <p className="eyebrow">{String(ci + 1).padStart(2, "0")} — Sessions</p>
                <h2 className="display mt-3 text-5xl md:text-6xl">{cat.name}</h2>
              </div>
              <p className="text-lg text-muted md:pb-2">{cat.description}</p>
            </Reveal>

            <div className="grid gap-6 lg:grid-cols-3">
              {cat.packages.map((p, i) => (
                <Reveal key={p.id} delay={i * 100}>
                  <article className={`tile group flex h-full flex-col ${ci % 2 ? "bg-white" : "bg-mist"}`}>
                    <Link href={`/services/${p.slug}`} className="img-zoom relative block aspect-[4/3] overflow-hidden">
                      {p.coverImage && (
                        <Image src={p.coverImage} alt={p.name} fill sizes="(min-width:1024px) 33vw, 100vw" className="object-cover object-[50%_30%]" />
                      )}
                      {p.isFeatured && (
                        <span className="absolute top-4 left-4 rounded-full bg-white/90 px-3 py-1 text-[12px] font-medium backdrop-blur">
                          Most loved
                        </span>
                      )}
                    </Link>
                    <div className="flex flex-1 flex-col p-7 md:p-8">
                      <h3 className="display text-4xl">{p.name}</h3>
                      <p className="mt-1 text-[15px] text-muted">{p.subtitle}</p>
                      <p className="mt-6 flex items-baseline gap-2">
                        <span className="text-3xl font-semibold tracking-tight">{fmt(p.price)}</span>
                      </p>
                      <p className="mt-1 text-[13px] text-muted">
                        {formatDuration(p.durationMinutes)} · {depositLabel(p, fmt)} to book
                      </p>
                      <ul className="mt-6 flex-1 space-y-2.5 border-t border-black/[0.08] pt-6 text-[15px] text-ink-2">
                        {splitLines(p.inclusions).map((line) => (
                          <li key={line} className="flex gap-3">
                            <span className="mt-[11px] h-px w-3 shrink-0 bg-gold" />
                            {line}
                          </li>
                        ))}
                      </ul>
                      <div className="mt-8 flex items-center gap-5">
                        <Link href={`/book?package=${p.slug}`} className="btn btn-primary">Book now</Link>
                        <Link href={`/services/${p.slug}`} className="link-arrow text-[15px]">Details</Link>
                      </div>
                    </div>
                  </article>
                </Reveal>
              ))}
            </div>
          </div>
        </section>
      ))}

      <section id="add-ons" className="scroll-mt-28 bg-ink text-white">
        <div className="container-x py-24 md:py-32">
          <Reveal className="mb-14 max-w-2xl">
            <p className="eyebrow text-white/50">Add-ons</p>
            <h2 className="display mt-3 text-5xl md:text-6xl">
              Make it <em>yours</em>.
            </h2>
            <p className="mt-5 text-lg text-white/65">Tailor any session with extras — choose them when you book.</p>
          </Reveal>
          <div className="grid gap-x-12 md:grid-cols-2">
            {addOns.map((a) => (
              <div key={a.id} className="flex items-baseline justify-between gap-6 border-t border-white/15 py-6">
                <div>
                  <p className="text-lg font-medium">{a.name}</p>
                  <p className="mt-1 text-[15px] text-white/55">{a.description}</p>
                </div>
                <p className="shrink-0 text-right text-[15px]">
                  {fmt(a.price)}
                  {a.unitLabel && <span className="block text-[12px] text-white/50">{a.unitLabel}</span>}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="faq" className="container-x scroll-mt-28 py-24 md:py-32">
        <div className="grid gap-12 md:grid-cols-[1fr_1.6fr]">
          <Reveal>
            <p className="eyebrow">FAQ</p>
            <h2 className="display mt-3 text-5xl md:text-6xl">Good to know.</h2>
            <p className="mt-5 text-muted">
              Still wondering about something? <Link href="/contact" className="text-ink underline underline-offset-4">Send a message</Link>.
            </p>
          </Reveal>
          <div className="divide-y divide-hairline border-y border-hairline">
            {FAQ.map((f) => (
              <details key={f.q} className="group py-6">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-6 text-lg font-medium [&::-webkit-details-marker]:hidden">
                  {f.q}
                  <span className="text-2xl font-light text-muted transition-transform duration-300 group-open:rotate-45">+</span>
                </summary>
                <p className="mt-4 max-w-2xl leading-relaxed text-muted">{f.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
