import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { JsonLd } from "@/components/json-ld";
import { Reveal } from "@/components/reveal";
import { PageIntro } from "@/components/site/page-intro";
import { prisma } from "@/lib/db";
import { formatMoney } from "@/lib/money";
import { loadServices } from "@/lib/public-catalog";
import { faqJsonLd } from "@/lib/seo";
import { getSettings } from "@/lib/settings";
import { DELIVERY_HOURS, NEARBY_TOWNS, PARKS, STUDIO_ADDRESS_LINE } from "@/lib/studio";

export const metadata: Metadata = {
  title: "Photography Sessions & Prices in Tallahassee",
  description:
    "Compare packages and prices for studio, outdoor, graduation, headshot, event and proposal photography in Tallahassee, Florida. Pick a date and book online.",
};

// Answers confirmed by the photographer (docs/STUDIO-FACTS.md).
const FAQ = [
  {
    q: "How does booking work?",
    a: "Choose a session and package, add any extras, pick an available date and time, sign the session agreement online and pay a deposit to secure your spot. Some sessions are confirmed personally — for those you send a request first and pay the deposit once it's approved.",
  },
  {
    q: "How soon can I book?",
    a: "Often for the same day. The booking calendar shows every time that's still open, so you can pick one and reserve it right away.",
  },
  {
    q: "When will I get my photos, and how?",
    a: `Edited photos are usually ready within ${DELIVERY_HOURS} hours. You can view and download them in an online gallery or receive them by email, and prints are available too.`,
  },
  {
    q: "Where do sessions take place?",
    a: `In the studio at ${STUDIO_ADDRESS_LINE}, or outdoors at a spot you choose, such as the FSU campus, ${PARKS.join(" or ")}.`,
  },
  {
    q: "Do you travel outside Tallahassee, and is there a travel fee?",
    a: `Yes, sessions also take place in ${NEARBY_TOWNS.join(", ")} and other towns nearby. There's no travel fee for those three towns.`,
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
    q: "What happens if I cancel?",
    a: "The deposit isn't refunded if you cancel. If your plans change, you can move the session instead: once at no cost with at least 72 hours' notice, subject to availability.",
  },
  {
    q: "Don't see exactly what you need?",
    a: "Get in touch — weddings, events and creative projects can be quoted individually, and you're always welcome to ask a question before booking.",
  },
];

export default async function ServicesPage() {
  const settings = await getSettings();
  const [services, addOns] = await Promise.all([
    loadServices(settings, {}),
    prisma.addOn.findMany({ where: { isActive: true, services: { some: { status: "PUBLISHED" } } }, orderBy: { sortOrder: "asc" } }),
  ]);
  const fmt = (c: number) => formatMoney(c, settings.currency);

  return (
    <>
      <JsonLd data={faqJsonLd(FAQ)} />
      <PageIntro
        eyebrow="Sessions & pricing"
        title={
          <>
            Find your <em>session</em>.
          </>
        }
        lead="Choose a session to see its Bronze, Silver and Golden packages — then book online in just a few minutes."
      />

      <section className="container-x pb-24 md:pb-32">
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {services.map((s, i) => (
            <Reveal key={s.id} eager={i < 3} delay={(i % 3) * 100}>
              <Link href={`/services/${s.slug}`} className="tile group flex h-full flex-col bg-mist">
                <div className="img-zoom relative aspect-[4/3] overflow-hidden">
                  {s.coverImage && <Image src={s.coverImage} alt={s.name} fill loading={i === 0 ? "eager" : "lazy"} fetchPriority={i === 0 ? "high" : "auto"} sizes="(min-width:1024px) 33vw, (min-width:640px) 50vw, 100vw" className="object-cover object-[50%_30%]" />}
                </div>
                <div className="flex flex-1 flex-col p-7">
                  <h2 className="display text-[2.1rem] leading-tight">{s.name}</h2>
                  {s.description && <p className="mt-3 text-[15px] leading-relaxed text-muted">{s.description}</p>}
                  <div className="mt-auto flex items-center justify-between gap-4 pt-6">
                    <span className="text-[15px]">
                      {s.fromPrice != null ? (
                        <>
                          From <span className="font-semibold">{fmt(s.fromPrice)}</span>
                        </>
                      ) : (
                        <span className="text-muted">Custom pricing</span>
                      )}
                    </span>
                    <span className="link-arrow text-[14px]">{s.packages.length ? "View packages" : "Learn more"}</span>
                  </div>
                </div>
              </Link>
            </Reveal>
          ))}
        </div>
      </section>

      {addOns.length > 0 && (
        <section id="add-ons" className="scroll-mt-28 bg-inverse text-white">
          <div className="container-x py-24 md:py-32">
            <Reveal className="mb-14 max-w-2xl">
              <p className="eyebrow text-white/50">Add-ons</p>
              <h2 className="display mt-3 text-5xl md:text-6xl">
                Make it <em>yours</em>.
              </h2>
              <p className="mt-5 text-lg text-white/65">Tailor your session with extras — choose them when you book.</p>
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
      )}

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
