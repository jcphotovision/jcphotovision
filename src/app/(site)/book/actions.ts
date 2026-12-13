"use server";

import { z } from "zod";
import { isSlotAvailable } from "@/lib/availability";
import { defaultContractTemplate, loadBookablePackage, persistBooking, startCheckout } from "@/lib/booking-create";
import { type Answers, type QuestionnaireForm, effectivePrice, missingAnswer } from "@/lib/catalog";
import { prisma } from "@/lib/db";
import { checkDiscountCode } from "@/lib/discounts";
import { notifyBookingConfirmed, notifyBookingRequested } from "@/lib/email/notifications";
import { getPaymentProvider, providerByName } from "@/lib/payments";
import { computeQuote } from "@/lib/pricing";
import { clientIp, consumeRateLimit } from "@/lib/rate-limit";
import { getSettings } from "@/lib/settings";

const clientSchema = z.object({
  name: z.string().trim().min(2).max(120),
  email: z.email().max(200),
  phone: z.string().trim().max(40).optional(),
});
const agreementSchema = z.object({
  agreed: z.literal(true),
  signedName: z.string().trim().min(2).max(120),
  signatureData: z.string().startsWith("data:image/png;base64,").max(600_000),
});
const answersSchema = z.record(z.string(), z.record(z.string(), z.string().max(2000))).default({});

const bookingSchema = z.object({
  packageId: z.string().min(1),
  addOns: z.array(z.object({ id: z.string(), quantity: z.number().int().min(1).max(100) })).max(30),
  startAt: z.iso.datetime(),
  client: clientSchema,
  location: z.string().trim().max(200).optional(),
  notes: z.string().trim().max(2000).optional(),
  discountCode: z.string().trim().max(40).optional(),
  answers: answersSchema,
  agreement: agreementSchema,
});

const offerBookingSchema = z.object({
  token: z.string().min(10).max(100),
  startAt: z.iso.datetime(),
  client: clientSchema,
  location: z.string().trim().max(200).optional(),
  notes: z.string().trim().max(2000).optional(),
  agreement: agreementSchema,
});

export type BookingInput = z.input<typeof bookingSchema>;
export type OfferBookingInput = z.input<typeof offerBookingSchema>;
export type BookingResult = { ok: true; url: string } | { ok: false; error: string; code?: "SLOT_TAKEN" | "INVALID" | "DISCOUNT" };

const SLOT_TAKEN = "Sorry — that time was just booked. Please choose another time.";

/** Answers in the shape stored on the booking: one entry per questionnaire, label + answer. */
function collectResponses(forms: QuestionnaireForm[], answers: Answers) {
  return forms.map((f) => ({
    questionnaireId: f.id,
    title: f.name,
    answers: f.questions.map((q) => ({ label: q.label, answer: answers[f.id]?.[q.id]?.trim() ?? "" })),
  }));
}

/** After the booking exists: send the client to payment, or straight to the confirmation page. */
async function finish(booking: { id: string; reference: string; status: string; payments: { id: string }[] }): Promise<BookingResult> {
  const confirmation = `/book/confirmation/${booking.reference}`;
  if (booking.status === "REQUESTED") {
    await notifyBookingRequested(booking.id);
    return { ok: true, url: confirmation };
  }
  if (booking.status === "CONFIRMED") {
    await notifyBookingConfirmed(booking.id);
    return { ok: true, url: confirmation };
  }
  try {
    return { ok: true, url: await startCheckout(booking.payments[0].id) };
  } catch (err) {
    console.error("[booking] checkout failed", err);
    return { ok: false, error: "We couldn't start the payment just now. Your time is held for a few minutes — please try again." };
  }
}

/** Check a discount code from the wizard before the client commits. */
export async function previewDiscount(packageId: string, code: string): Promise<{ ok: true; type: "PERCENT" | "FIXED"; value: number; label: string } | { ok: false; error: string }> {
  if (!(await consumeRateLimit(`discount:${await clientIp()}`, 20, 10 * 60 * 1000))) {
    return { ok: false, error: "Too many attempts. Please wait a few minutes." };
  }
  const pkg = await prisma.package.findUnique({ where: { id: packageId }, select: { id: true, categoryId: true } });
  if (!pkg) return { ok: false, error: "This session is no longer available." };
  const settings = await getSettings();
  const res = await checkDiscountCode(code, { serviceId: pkg.categoryId, packageId: pkg.id }, settings.currency);
  return res.ok ? { ok: true, ...res.discount } : res;
}

export async function createBooking(input: BookingInput): Promise<BookingResult> {
  const parsed = bookingSchema.safeParse(input);
  if (!parsed.success) return { ok: false, code: "INVALID", error: "Some details are missing or invalid. Please review and try again." };
  const data = parsed.data;
  if (!(await consumeRateLimit(`booking:${await clientIp()}`, 10, 60 * 60 * 1000))) {
    return { ok: false, error: "Too many booking attempts from your connection. Please try again later or contact the studio." };
  }

  const settings = await getSettings();
  const loaded = await loadBookablePackage(data.packageId, settings);
  if (!loaded) return { ok: false, code: "INVALID", error: "This session is no longer available." };
  const { pkg, service, addOns, questionnaires, template, deposit, bookingMode } = loaded;

  const missing = missingAnswer(questionnaires, data.answers);
  if (missing) return { ok: false, code: "INVALID", error: `Please answer “${missing.question}”.` };

  let discount = null;
  let discountCodeId: string | null = null;
  if (data.discountCode) {
    const check = await checkDiscountCode(data.discountCode, { serviceId: service.id, packageId: pkg.id }, settings.currency);
    if (!check.ok) return { ok: false, code: "DISCOUNT", error: check.error };
    discount = check.discount;
    discountCodeId = check.id;
  }

  const startAt = new Date(data.startAt);
  if (!(await isSlotAvailable(startAt, pkg.durationMinutes, { serviceId: service.id }))) {
    return { ok: false, code: "SLOT_TAKEN", error: SLOT_TAKEN };
  }

  const quote = computeQuote({ price: effectivePrice(pkg), ...deposit }, addOns, data.addOns, discount);
  const status = bookingMode === "APPROVAL" ? "REQUESTED" : quote.deposit > 0 ? "PENDING_PAYMENT" : "CONFIRMED";

  const booking = await persistBooking({
    settings,
    client: data.client,
    service: { id: service.id, name: service.name },
    packageId: pkg.id,
    title: `${service.name} — ${pkg.name}`,
    durationMinutes: pkg.durationMinutes,
    durationLabel: pkg.durationLabel,
    startAt,
    location: data.location,
    notes: data.notes,
    quote,
    discountCodeId,
    status,
    template,
    agreement: data.agreement,
    responses: collectResponses(questionnaires, data.answers),
  });
  return finish(booking);
}

/** Book a custom offer (quote, collaboration…) at the price the studio set. */
export async function createOfferBooking(input: OfferBookingInput): Promise<BookingResult> {
  const parsed = offerBookingSchema.safeParse(input);
  if (!parsed.success) return { ok: false, code: "INVALID", error: "Some details are missing or invalid. Please review and try again." };
  const data = parsed.data;
  if (!(await consumeRateLimit(`booking:${await clientIp()}`, 10, 60 * 60 * 1000))) {
    return { ok: false, error: "Too many booking attempts from your connection. Please try again later or contact the studio." };
  }

  const offer = await prisma.customOffer.findUnique({
    where: { token: data.token },
    include: { service: { include: { contractTemplate: true } } },
  });
  if (!offer || offer.status !== "SENT" || offer.bookingId) return { ok: false, code: "INVALID", error: "This offer is no longer available." };
  if (offer.expiresAt && offer.expiresAt <= new Date()) return { ok: false, code: "INVALID", error: "This offer has expired. Please contact the studio." };

  const settings = await getSettings();
  const startAt = new Date(data.startAt);
  if (!(await isSlotAvailable(startAt, offer.durationMinutes, { serviceId: offer.serviceId }))) {
    return { ok: false, code: "SLOT_TAKEN", error: SLOT_TAKEN };
  }

  const quote = computeQuote({ price: offer.price, depositType: offer.depositType, depositValue: offer.depositValue }, [], []);
  const booking = await persistBooking({
    settings,
    client: data.client,
    service: offer.service ? { id: offer.service.id, name: offer.service.name } : null,
    packageId: null,
    title: offer.title,
    durationMinutes: offer.durationMinutes,
    durationLabel: offer.durationLabel,
    startAt,
    location: data.location,
    notes: data.notes,
    quote,
    status: quote.deposit > 0 ? "PENDING_PAYMENT" : "CONFIRMED",
    template: offer.service?.contractTemplate ?? (await defaultContractTemplate()),
    agreement: data.agreement,
    responses: [],
    offerId: offer.id,
  });
  return finish(booking);
}

/** Start a fresh checkout for a pending booking (after a cancelled or abandoned payment, or once a request is approved). */
export async function retryDepositPayment(reference: string): Promise<BookingResult> {
  const booking = await prisma.booking.findUnique({
    where: { reference },
    include: { payments: { where: { status: "PENDING" } } },
  });
  if (!booking || booking.status !== "PENDING_PAYMENT") return { ok: false, error: "This booking can no longer be paid online." };

  const settings = await getSettings();
  const now = Date.now();
  const holdValid = booking.holdExpiresAt && booking.holdExpiresAt.getTime() > now;
  const minutes = Math.round((booking.endAt.getTime() - booking.startAt.getTime()) / 60_000);
  if (!holdValid && !(await isSlotAvailable(booking.startAt, minutes, { serviceId: booking.serviceId, excludeBookingId: booking.id }))) {
    return { ok: false, code: "SLOT_TAKEN", error: "Sorry — this time has since been booked by someone else. Please choose a new time." };
  }

  // Invalidate any open checkouts so a deposit can't be paid twice.
  for (const p of booking.payments) {
    const provider = providerByName(p.provider);
    if (provider && p.providerRef) {
      try {
        if (await provider.isPaid(p.providerRef)) {
          return { ok: true, url: `/book/confirmation/${reference}` };
        }
        await provider.expire(p.providerRef);
      } catch (err) {
        console.error("[booking] could not expire checkout", err);
        return { ok: false, error: "We couldn't restart the payment. Please contact the studio." };
      }
    }
    await prisma.payment.update({ where: { id: p.id }, data: { status: "FAILED" } });
  }

  // Keep a longer hold (e.g. after the studio approved a request) instead of shortening it.
  const checkoutHold = now + settings.holdMinutes * 60_000;
  const holdUntil = new Date(Math.max(checkoutHold, booking.holdExpiresAt?.getTime() ?? 0));
  const payment = await prisma.$transaction(async (tx) => {
    await tx.booking.update({ where: { id: booking.id }, data: { holdExpiresAt: holdUntil } });
    return tx.payment.create({
      data: {
        bookingId: booking.id,
        clientId: booking.clientId,
        amount: booking.depositAmount - booking.amountPaid > 0 ? booking.depositAmount - booking.amountPaid : booking.depositAmount,
        currency: booking.currency,
        type: "DEPOSIT",
        method: "CARD",
        provider: getPaymentProvider().name,
        status: "PENDING",
      },
    });
  });

  try {
    return { ok: true, url: await startCheckout(payment.id) };
  } catch (err) {
    console.error("[booking] retry checkout failed", err);
    return { ok: false, error: "We couldn't start the payment just now. Please try again." };
  }
}
