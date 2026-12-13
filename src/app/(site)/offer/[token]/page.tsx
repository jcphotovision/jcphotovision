import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BookingWizard } from "@/app/(site)/book/booking-wizard";
import { durationText } from "@/lib/catalog";
import { prisma } from "@/lib/db";
import { getSettings } from "@/lib/settings";
import { todayKey, tzShortName } from "@/lib/time";

export const metadata: Metadata = { title: "Your offer", robots: { index: false, follow: false } };

function Notice({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="container-x pt-32 pb-28 md:pt-44 md:pb-40">
      <div className="mx-auto max-w-xl text-center">
        <p className="eyebrow">Custom offer</p>
        <h1 className="display mt-4 text-[clamp(2.5rem,5vw,4rem)]">{title}</h1>
        <div className="mt-6 text-lg text-muted">{children}</div>
        <Link href="/contact" className="btn btn-primary btn-lg mt-10">
          Contact the studio
        </Link>
      </div>
    </section>
  );
}

/** The private link a client receives with a custom quote or collaboration offer. */
export default async function OfferPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const offer = await prisma.customOffer.findUnique({
    where: { token },
    include: { service: { include: { contractTemplate: true } }, booking: { select: { reference: true } } },
  });
  if (!offer) notFound();

  if (offer.status === "ACCEPTED" || offer.booking) {
    return (
      <Notice title="Already booked.">
        <p>This offer has been booked{offer.booking ? <> — your reference is <strong className="text-ink">{offer.booking.reference}</strong></> : null}. Check your email for the confirmation.</p>
        {offer.booking && (
          <p className="mt-4">
            <Link href={`/book/confirmation/${offer.booking.reference}`} className="underline underline-offset-4">
              View your booking
            </Link>
          </p>
        )}
      </Notice>
    );
  }
  if (offer.status === "WITHDRAWN") return <Notice title="Offer withdrawn.">This offer is no longer available. Get in touch and we&apos;ll gladly help.</Notice>;
  if (offer.expiresAt && offer.expiresAt <= new Date()) return <Notice title="This offer has expired.">Offers are held for a limited time. Contact the studio and we&apos;ll send you a fresh one.</Notice>;

  const settings = await getSettings();
  const contract = offer.service?.contractTemplate ?? (await prisma.contractTemplate.findFirst({ where: { isDefault: true } }));

  return (
    <>
      {offer.description && (
        <section className="container-x pt-32 md:pt-40">
          <div className="mx-auto max-w-3xl rounded-3xl bg-mist p-6 md:p-8">
            <p className="eyebrow">A note from {settings.businessName}</p>
            <p className="mt-3 text-[15px] leading-relaxed whitespace-pre-line text-ink-2">{offer.description}</p>
          </div>
        </section>
      )}
      <BookingWizard
        offer={{
          token: offer.token,
          title: offer.title,
          serviceName: offer.service?.name ?? null,
          price: offer.price,
          durationMinutes: offer.durationMinutes,
          duration: durationText(offer),
          durationLabel: offer.durationLabel,
          depositType: offer.depositType,
          depositValue: offer.depositValue,
          coverImage: offer.service?.coverImage ?? null,
          clientName: offer.clientName,
          clientEmail: offer.clientEmail,
          contractBody: contract?.body ?? null,
        }}
        addOns={[]}
        questionnaires={[]}
        businessName={settings.businessName}
        currency={settings.currency}
        timezone={settings.timezone}
        tzLabel={tzShortName(settings.timezone)}
        today={todayKey(settings.timezone)}
        paymentMode={process.env.PAYMENT_PROVIDER === "stripe" ? "stripe" : "mock"}
      />
    </>
  );
}
