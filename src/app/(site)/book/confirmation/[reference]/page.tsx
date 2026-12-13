import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Check, Clock } from "lucide-react";
import { prisma } from "@/lib/db";
import { formatMoney } from "@/lib/money";
import { syncPaymentStatus } from "@/lib/payments";
import { getSettings } from "@/lib/settings";
import { durationText } from "@/lib/catalog";
import { formatDate, formatTime, tzShortName } from "@/lib/time";
import { RetryPaymentButton } from "./retry-button";

export const metadata: Metadata = { title: "Your booking", robots: { index: false } };

type Props = { params: Promise<{ reference: string }>; searchParams: Promise<{ cancelled?: string }> };

async function loadBooking(reference: string) {
  return prisma.booking.findUnique({
    where: { reference },
    include: {
      client: { select: { name: true } },
      package: { select: { coverImage: true, durationLabel: true } },
      service: { select: { coverImage: true } },
      offer: { select: { durationLabel: true } },
      addOns: true,
      payments: { orderBy: { createdAt: "asc" } },
    },
  });
}

export default async function ConfirmationPage({ params, searchParams }: Props) {
  const { reference } = await params;
  const { cancelled } = await searchParams;
  let booking = await loadBooking(reference);
  if (!booking) notFound();

  // If a webhook hasn't arrived yet, ask the payment provider directly.
  if (booking.status === "PENDING_PAYMENT") {
    for (const p of booking.payments.filter((p) => p.status === "PENDING")) await syncPaymentStatus(p.id);
    booking = (await loadBooking(reference))!;
  }

  const settings = await getSettings();
  const tz = settings.timezone;
  const fmt = (c: number) => formatMoney(c, booking.currency);
  const firstName = booking.client.name.split(" ")[0];
  const confirmed = booking.status === "CONFIRMED" || booking.status === "COMPLETED";
  const holdValid = booking.holdExpiresAt && booking.holdExpiresAt > new Date();
  const cover = booking.package?.coverImage ?? booking.service?.coverImage ?? null;
  const duration = durationText({
    durationMinutes: Math.round((booking.endAt.getTime() - booking.startAt.getTime()) / 60_000),
    durationLabel: booking.package?.durationLabel ?? booking.offer?.durationLabel,
  });

  return (
    <section className="container-x pt-28 pb-28 md:pt-40">
      <div className="mx-auto max-w-3xl">
        <div className="text-center">
          {confirmed ? (
            <>
              <span className="animate-fade-up mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-primary text-on-primary">
                <Check className="h-7 w-7" />
              </span>
              <h1 className="display animate-fade-up mt-8 text-[clamp(3rem,7vw,5.5rem)] [animation-delay:120ms]">
                You&apos;re booked, <em>{firstName}</em>.
              </h1>
              <p className="animate-fade-up mx-auto mt-5 max-w-lg text-lg text-muted [animation-delay:240ms]">
                {booking.depositAmount > 0 ? "Your deposit has been received and your session is confirmed." : "Your session is confirmed."} I&apos;ll be in touch
                shortly to start planning.
              </p>
            </>
          ) : booking.status === "REQUESTED" ? (
            <>
              <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-gold-soft text-gold">
                <Clock className="h-7 w-7" />
              </span>
              <h1 className="display mt-8 text-[clamp(3rem,7vw,5rem)]">
                Request sent, <em>{firstName}</em>.
              </h1>
              <p className="mx-auto mt-5 max-w-lg text-lg text-muted">
                This session is confirmed personally. I&apos;ll review your request and email you shortly — your time is held in the meantime and nothing has been charged.
              </p>
            </>
          ) : booking.status === "DECLINED" ? (
            <>
              <h1 className="display text-[clamp(3rem,7vw,5rem)]">This request wasn&apos;t accepted.</h1>
              <p className="mx-auto mt-5 max-w-lg text-lg text-muted">No payment was taken. You&apos;re welcome to choose another time or get in touch.</p>
              <div className="mt-8 flex justify-center">
                <Link href="/book" className="btn btn-primary">See other dates</Link>
              </div>
            </>
          ) : booking.status === "CANCELLED" ? (
            <>
              <h1 className="display text-[clamp(3rem,7vw,5rem)]">This booking was cancelled.</h1>
              <p className="mt-5 text-lg text-muted">If this is unexpected, please get in touch.</p>
            </>
          ) : (
            <>
              <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-gold-soft text-gold">
                <Clock className="h-7 w-7" />
              </span>
              <h1 className="display mt-8 text-[clamp(3rem,7vw,5rem)]">
                {holdValid ? "Almost there." : "Your hold has expired."}
              </h1>
              <p className="mx-auto mt-5 max-w-lg text-lg text-muted">
                {cancelled
                  ? "Payment was cancelled. "
                  : ""}
                {booking.approvedAt && holdValid
                  ? `Your request was approved. Pay the deposit by ${formatDate(booking.holdExpiresAt!, tz, "medium")}, ${formatTime(booking.holdExpiresAt!, tz)} to confirm your session.`
                  : holdValid
                  ? "Complete your deposit to confirm your session — your time is being held for a few more minutes."
                  : "Your time is no longer reserved, but if it's still free you can complete the deposit now."}
              </p>
              <div className="mt-8 flex justify-center">
                <RetryPaymentButton reference={booking.reference} label={`Pay ${fmt(booking.depositAmount)} deposit`} />
              </div>
            </>
          )}
        </div>

        <div className="mt-16 overflow-hidden rounded-3xl bg-mist md:grid md:grid-cols-[240px_1fr]">
          {cover && (
            <div className="relative aspect-[16/10] md:aspect-auto">
              <Image src={cover} alt="" fill sizes="(min-width:768px) 240px, 100vw" className="object-cover" />
            </div>
          )}
          <div className="p-7 md:p-9">
            <p className="eyebrow">Booking {booking.reference}</p>
            <p className="display mt-2 text-4xl">{booking.packageName}</p>
            <p className="mt-3 text-[15px] text-ink-2">
              {formatDate(booking.startAt, tz)}
              <br />
              {formatTime(booking.startAt, tz)} {tzShortName(tz, booking.startAt)} · {duration}
              {booking.location ? ` · ${booking.location}` : ""}
            </p>
            <div className="mt-6 space-y-2 border-t border-line pt-5 text-[14px]">
              <div className="flex justify-between">
                <span className="text-ink-2">{booking.packageName}</span>
                <span>{fmt(booking.packagePrice)}</span>
              </div>
              {booking.addOns.map((a) => (
                <div key={a.id} className="flex justify-between">
                  <span className="text-ink-2">
                    {a.name}
                    {a.quantity > 1 ? ` × ${a.quantity}` : ""}
                  </span>
                  <span>{fmt(a.total)}</span>
                </div>
              ))}
              {booking.discountAmount > 0 && (
                <div className="flex justify-between text-gold">
                  <span>Discount{booking.discountLabel ? ` · ${booking.discountLabel}` : ""}</span>
                  <span>−{fmt(booking.discountAmount)}</span>
                </div>
              )}
              <div className="flex justify-between border-t border-line pt-3 font-medium">
                <span>Total</span>
                <span>{fmt(booking.total)}</span>
              </div>
              <div className="flex justify-between text-ink-2">
                <span>Paid</span>
                <span>{fmt(booking.amountPaid)}</span>
              </div>
              <div className="flex justify-between font-medium">
                <span>Balance due at session</span>
                <span>{fmt(booking.total - booking.amountPaid)}</span>
              </div>
            </div>
          </div>
        </div>

        {confirmed && (
          <div className="mt-10 flex flex-wrap items-center justify-center gap-4">
            <a href={`/api/bookings/${booking.reference}/ics`} className="btn btn-primary">Add to calendar</a>
            <Link href="/" className="btn btn-outline">Back to home</Link>
          </div>
        )}
        <p className="mt-10 text-center text-[13px] text-faint">
          Questions? Email <a href={`mailto:${settings.email}`} className="underline underline-offset-4">{settings.email}</a> and quote your booking reference.
        </p>
      </div>
    </section>
  );
}
