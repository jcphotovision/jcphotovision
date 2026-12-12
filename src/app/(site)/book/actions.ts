"use server";

import { createHash } from "crypto";
import { headers } from "next/headers";
import { z } from "zod";
import { isSlotAvailable } from "@/lib/availability";
import { buildContractVars, renderContract } from "@/lib/contract";
import { prisma } from "@/lib/db";
import { getPaymentProvider, providerByName } from "@/lib/payments";
import { computeQuote } from "@/lib/pricing";
import { clientIp, consumeRateLimit } from "@/lib/rate-limit";
import { generateReference } from "@/lib/reference";
import { getSettings } from "@/lib/settings";
import { appUrl } from "@/lib/utils";

const bookingSchema = z.object({
  packageId: z.string().min(1),
  addOns: z.array(z.object({ id: z.string(), quantity: z.number().int().min(1).max(100) })).max(30),
  startAt: z.iso.datetime(),
  client: z.object({
    name: z.string().trim().min(2).max(120),
    email: z.email().max(200),
    phone: z.string().trim().max(40).optional(),
  }),
  location: z.string().trim().max(200).optional(),
  notes: z.string().trim().max(2000).optional(),
  agreement: z.object({
    agreed: z.literal(true),
    signedName: z.string().trim().min(2).max(120),
    signatureData: z.string().startsWith("data:image/png;base64,").max(600_000),
  }),
});

export type BookingInput = z.input<typeof bookingSchema>;
export type BookingResult = { ok: true; url: string } | { ok: false; error: string; code?: "SLOT_TAKEN" | "INVALID" };

async function uniqueReference() {
  for (let i = 0; i < 5; i++) {
    const ref = generateReference();
    if (!(await prisma.booking.findUnique({ where: { reference: ref }, select: { id: true } }))) return ref;
  }
  throw new Error("Could not allocate a booking reference");
}

async function requestMeta() {
  const h = await headers();
  return {
    ip: h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || null,
    userAgent: h.get("user-agent")?.slice(0, 400) || null,
  };
}

async function startCheckout(paymentId: string) {
  const payment = await prisma.payment.findUniqueOrThrow({
    where: { id: paymentId },
    include: { booking: { include: { client: true } } },
  });
  const booking = payment.booking!;
  const settings = await getSettings();
  const provider = getPaymentProvider();
  const checkout = await provider.createCheckout({
    paymentId: payment.id,
    amount: payment.amount,
    currency: payment.currency,
    description: `${booking.packageName} — deposit (${booking.reference})`,
    customerEmail: booking.client.email,
    successUrl: appUrl(`/book/confirmation/${booking.reference}?session_id={CHECKOUT_SESSION_ID}`),
    cancelUrl: appUrl(`/book/confirmation/${booking.reference}?cancelled=1`),
    expiresInMinutes: settings.holdMinutes,
    metadata: { bookingId: booking.id, reference: booking.reference },
  });
  await prisma.payment.update({ where: { id: payment.id }, data: { providerRef: checkout.providerRef, provider: provider.name } });
  return checkout.url;
}

export async function createBooking(input: BookingInput): Promise<BookingResult> {
  const parsed = bookingSchema.safeParse(input);
  if (!parsed.success) return { ok: false, code: "INVALID", error: "Some details are missing or invalid. Please review and try again." };
  const data = parsed.data;
  if (!(await consumeRateLimit(`booking:${await clientIp()}`, 10, 60 * 60 * 1000))) {
    return { ok: false, error: "Too many booking attempts from your connection. Please try again later or contact the studio." };
  }

  const settings = await getSettings();
  const pkg = await prisma.package.findFirst({
    where: { id: data.packageId, isActive: true },
    include: { addOns: { where: { isActive: true } } },
  });
  if (!pkg) return { ok: false, code: "INVALID", error: "This session is no longer available." };

  const startAt = new Date(data.startAt);
  if (!(await isSlotAvailable(startAt, pkg.durationMinutes))) {
    return { ok: false, code: "SLOT_TAKEN", error: "Sorry — that time was just booked. Please choose another time." };
  }

  const quote = computeQuote(pkg, pkg.addOns, data.addOns);
  const template =
    (await prisma.contractTemplate.findFirst({ where: { isDefault: true } })) ??
    (await prisma.contractTemplate.findFirst({ orderBy: { createdAt: "asc" } }));
  const email = data.client.email.toLowerCase();
  const signedOn = new Date();
  const body = template
    ? renderContract(
        template.body,
        buildContractVars({
          businessName: settings.businessName,
          clientName: data.client.name,
          clientEmail: email,
          packageName: pkg.name,
          durationMinutes: pkg.durationMinutes,
          startAt,
          timezone: settings.timezone,
          currency: settings.currency,
          location: data.location,
          lines: quote.lines,
          total: quote.total,
          deposit: quote.deposit,
          signedOn,
        }),
      )
    : "";
  const meta = await requestMeta();
  const reference = await uniqueReference();
  const provider = getPaymentProvider();

  const booking = await prisma.$transaction(async (tx) => {
    const client = await tx.client.upsert({
      where: { email },
      update: {},
      create: { email, name: data.client.name, phone: data.client.phone || null },
    });
    return tx.booking.create({
      data: {
        reference,
        clientId: client.id,
        packageId: pkg.id,
        status: "PENDING_PAYMENT",
        startAt,
        endAt: new Date(startAt.getTime() + pkg.durationMinutes * 60_000),
        location: data.location || null,
        notes: data.notes || null,
        packageName: pkg.name,
        packagePrice: quote.packagePrice,
        addOnsTotal: quote.addOnsTotal,
        total: quote.total,
        depositAmount: quote.deposit,
        currency: settings.currency,
        holdExpiresAt: new Date(Date.now() + settings.holdMinutes * 60_000),
        addOns: {
          create: quote.lines.map((l) => ({ addOnId: l.addOnId, name: l.name, unitPrice: l.unitPrice, quantity: l.quantity, total: l.total })),
        },
        contract: {
          create: {
            templateId: template?.id,
            title: template?.name ?? "Session Agreement",
            body,
            bodyHash: createHash("sha256").update(body).digest("hex"),
            status: "SIGNED",
            signedName: data.agreement.signedName,
            signatureData: data.agreement.signatureData,
            signedAt: signedOn,
            signerIp: meta.ip,
            signerUserAgent: meta.userAgent,
          },
        },
        payments: {
          create: {
            amount: quote.deposit,
            currency: settings.currency,
            type: "DEPOSIT",
            method: "CARD",
            provider: provider.name,
            clientId: client.id,
            status: "PENDING",
          },
        },
      },
      include: { payments: true },
    });
  });

  try {
    const url = await startCheckout(booking.payments[0].id);
    return { ok: true, url };
  } catch (err) {
    console.error("[booking] checkout failed", err);
    return { ok: false, error: "We couldn't start the payment just now. Your time is held for a few minutes — please try again." };
  }
}

/** Start a fresh checkout for a pending booking (after a cancelled or abandoned payment). */
export async function retryDepositPayment(reference: string): Promise<BookingResult> {
  const booking = await prisma.booking.findUnique({
    where: { reference },
    include: { payments: { where: { status: "PENDING" } }, package: true },
  });
  if (!booking || booking.status !== "PENDING_PAYMENT") return { ok: false, error: "This booking can no longer be paid online." };

  const settings = await getSettings();
  const holdValid = booking.holdExpiresAt && booking.holdExpiresAt > new Date();
  if (!holdValid && !(await isSlotAvailable(booking.startAt, booking.package.durationMinutes, booking.id))) {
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

  const payment = await prisma.$transaction(async (tx) => {
    await tx.booking.update({
      where: { id: booking.id },
      data: { holdExpiresAt: new Date(Date.now() + settings.holdMinutes * 60_000) },
    });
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
