import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Reveal } from "@/components/reveal";
import { prisma } from "@/lib/db";
import { serviceRequests } from "@/lib/public-catalog";
import { REQUEST_COPY, isRequestType } from "@/lib/request-forms";
import { RequestForm } from "./request-form";

// A form with many variations (?type, ?service): people reach it from the service pages, not from search.
export const metadata: Metadata = { title: "Request", robots: { index: false, follow: true } };

export default async function RequestPage({ searchParams }: { searchParams: Promise<{ type?: string; service?: string }> }) {
  const sp = await searchParams;
  const type = sp.type ?? "quote";
  if (!isRequestType(type)) notFound();

  // Services that take this kind of request; a Hidden one only when the link names it.
  const rows = await prisma.serviceCategory.findMany({
    where: { OR: [{ status: "PUBLISHED" }, ...(sp.service ? [{ status: "HIDDEN" as const, slug: sp.service }] : [])] },
    orderBy: { sortOrder: "asc" },
  });
  const services = rows.filter((s) => serviceRequests(s).some((r) => r.type === type));
  if (!services.length) notFound();
  const selected = services.find((s) => s.slug === sp.service) ?? (services.length === 1 ? services[0] : null);
  const copy = REQUEST_COPY[type];

  return (
    <section className="container-x pt-32 pb-28 md:pt-44 md:pb-40">
      <div className="grid gap-16 md:grid-cols-[1fr_1.4fr] md:gap-24">
        <Reveal>
          <p className="eyebrow">{copy.eyebrow}</p>
          <h1 className="display mt-4 text-[clamp(3rem,6.5vw,5.5rem)]">{copy.title}</h1>
          <p className="mt-6 text-lg text-muted">{copy.lead}</p>
          {selected && (
            <Link href={`/services/${selected.slug}`} className="group mt-10 flex items-center gap-4 rounded-2xl bg-mist p-3 pr-5">
              <span className="relative h-16 w-20 shrink-0 overflow-hidden rounded-xl bg-surface">
                {selected.coverImage && <Image src={selected.coverImage} alt="" fill sizes="80px" className="object-cover" />}
              </span>
              <span>
                <span className="block text-[13px] text-muted">About</span>
                <span className="block font-medium group-hover:underline">{selected.name}</span>
              </span>
            </Link>
          )}
        </Reveal>
        <Reveal delay={120}>
          <RequestForm type={type} services={services.map((s) => ({ id: s.id, name: s.name }))} serviceId={selected?.id ?? null} />
        </Reveal>
      </div>
    </section>
  );
}
