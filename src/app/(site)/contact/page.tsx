import type { Metadata } from "next";
import Link from "next/link";
import { JsonLd } from "@/components/json-ld";
import { Reveal } from "@/components/reveal";
import { prisma } from "@/lib/db";
import { businessJsonLd } from "@/lib/seo";
import { getSettings } from "@/lib/settings";
import { ContactForm } from "./contact-form";

export const metadata: Metadata = {
  title: "Contact a Tallahassee Photographer",
  description: "Email, call or send a message to Jcphotovision, a portrait photographer in Tallahassee, Florida. Ask a question or plan a custom session.",
};

export default async function ContactPage() {
  const [settings, categories] = await Promise.all([
    getSettings(),
    prisma.serviceCategory.findMany({ where: { status: "PUBLISHED" }, orderBy: { sortOrder: "asc" }, select: { name: true } }),
  ]);

  return (
    <section className="container-x pt-32 pb-28 md:pt-44 md:pb-40">
      <JsonLd data={await businessJsonLd(settings)} />
      <div className="grid gap-16 md:grid-cols-[1fr_1.4fr] md:gap-24">
        <Reveal>
          <p className="eyebrow">Contact</p>
          <h1 className="display mt-4 text-[clamp(3rem,7vw,6rem)]">
            Let&apos;s <em>talk</em>.
          </h1>
          <p className="mt-6 text-lg text-muted">
            Have a question or a custom project in mind? Send a note — or, if you already know what you&apos;d like,{" "}
            <Link href="/book" className="text-ink underline underline-offset-4">book online</Link>.
          </p>
          <dl className="mt-12 space-y-6 text-[15px]">
            <div>
              <dt className="eyebrow mb-1.5">Email</dt>
              <dd><a href={`mailto:${settings.email}`} className="hover:underline">{settings.email}</a></dd>
            </div>
            {settings.phone && (
              <div>
                <dt className="eyebrow mb-1.5">Phone</dt>
                <dd>{settings.phone}</dd>
              </div>
            )}
            {settings.location && (
              <div>
                <dt className="eyebrow mb-1.5">Studio</dt>
                <dd>{settings.location} · by appointment</dd>
              </div>
            )}
            {settings.instagram && (
              <div>
                <dt className="eyebrow mb-1.5">Instagram</dt>
                <dd>
                  <a href={`https://instagram.com/${settings.instagram}`} target="_blank" rel="noreferrer" className="hover:underline">
                    @{settings.instagram}
                  </a>
                </dd>
              </div>
            )}
          </dl>
        </Reveal>
        <Reveal delay={150}>
          <ContactForm services={categories.map((c) => c.name)} />
        </Reveal>
      </div>
    </section>
  );
}
