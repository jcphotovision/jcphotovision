import "server-only";
import { createHash } from "crypto";
import { headers } from "next/headers";
import type { ContractTemplate } from "@prisma/client";
import { BOOKABLE_STATUSES, type QuestionnaireForm, parseQuestions, resolveDeposit } from "./catalog";
import { buildContractVars, renderContract } from "./contract";
import { prisma } from "./db";
import { getPaymentProvider } from "./payments";
import type { Quote } from "./pricing";
import { generateReference } from "./reference";
import { getSettings, type Settings } from "./settings";
import { appUrl } from "./utils";

// Shared by package bookings (/book) and custom offers (/offer/[token]).

export async function uniqueReference() {
  for (let i = 0; i < 5; i++) {
    const ref = generateReference();
    if (!(await prisma.booking.findUnique({ where: { reference: ref }, select: { id: true } }))) return ref;
  }
  throw new Error("Could not allocate a booking reference");
}

export async function requestMeta() {
  const h = await headers();
  return {
    ip: h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || null,
    userAgent: h.get("user-agent")?.slice(0, 400) || null,
  };
}

export async function defaultContractTemplate() {
  return (
    (await prisma.contractTemplate.findFirst({ where: { isDefault: true } })) ??
    (await prisma.contractTemplate.findFirst({ orderBy: { createdAt: "asc" } }))
  );
}

/** Start a hosted checkout for a pending deposit payment and return its URL. */
export async function startCheckout(paymentId: string) {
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

/**
 * A package a client can book right now, with everything the booking needs resolved:
 * add-ons and questionnaires from both the package and its service, the contract
 * (package → service → studio default) and the deposit (package or studio default).
 */
export async function loadBookablePackage(packageId: string, settings: Settings) {
  const pkg = await prisma.package.findFirst({
    where: { id: packageId, isActive: true, category: { status: { in: BOOKABLE_STATUSES }, mode: "BOOKABLE" } },
    include: {
      addOns: { where: { isActive: true } },
      questionnaires: { where: { isActive: true } },
      contractTemplate: true,
      category: {
        include: {
          addOns: { where: { isActive: true } },
          questionnaires: { where: { isActive: true } },
          contractTemplate: true,
        },
      },
    },
  });
  if (!pkg) return null;
  const service = pkg.category;
  const addOns = uniqueById([...service.addOns, ...pkg.addOns]).sort((a, b) => a.sortOrder - b.sortOrder);
  const questionnaires: QuestionnaireForm[] = uniqueById([...service.questionnaires, ...pkg.questionnaires]).map((q) => ({
    id: q.id,
    name: q.name,
    intro: q.intro,
    questions: parseQuestions(q.questions),
  }));
  const template: ContractTemplate | null = pkg.contractTemplate ?? service.contractTemplate ?? (await defaultContractTemplate());
  return {
    pkg,
    service,
    addOns,
    questionnaires: questionnaires.filter((q) => q.questions.length > 0),
    template,
    deposit: resolveDeposit(pkg, settings),
    bookingMode: pkg.bookingMode ?? service.bookingMode,
  };
}

function uniqueById<T extends { id: string }>(items: T[]): T[] {
  const seen = new Set<string>();
  return items.filter((i) => (seen.has(i.id) ? false : (seen.add(i.id), true)));
}

type PersistInput = {
  settings: Settings;
  client: { name: string; email: string; phone?: string };
  service: { id: string; name: string } | null;
  packageId: string | null;
  /** What the client booked, e.g. "Studio Sessions — Silver Package" */
  title: string;
  durationMinutes: number;
  durationLabel: string | null;
  startAt: Date;
  location?: string;
  notes?: string;
  quote: Quote;
  discountCodeId?: string | null;
  status: "REQUESTED" | "PENDING_PAYMENT" | "CONFIRMED";
  template: ContractTemplate | null;
  agreement: { signedName: string; signatureData: string };
  responses: { questionnaireId: string; title: string; answers: { label: string; answer: string }[] }[];
  offerId?: string;
};

/** Create the client (if new), the booking, its signed contract, questionnaire answers and — when a deposit is due now — a pending payment. */
export async function persistBooking(o: PersistInput) {
  const email = o.client.email.toLowerCase();
  const signedOn = new Date();
  const body = o.template
    ? renderContract(
        o.template.body,
        buildContractVars({
          businessName: o.settings.businessName,
          clientName: o.client.name,
          clientEmail: email,
          serviceName: o.service?.name,
          packageName: o.title,
          durationMinutes: o.durationMinutes,
          durationLabel: o.durationLabel,
          startAt: o.startAt,
          timezone: o.settings.timezone,
          currency: o.settings.currency,
          location: o.location,
          lines: o.quote.lines,
          total: o.quote.total,
          deposit: o.quote.deposit,
          signedOn,
        }),
      )
    : "";
  const meta = await requestMeta();
  const reference = await uniqueReference();
  const provider = getPaymentProvider();
  const now = new Date();

  return prisma.$transaction(async (tx) => {
    const client = await tx.client.upsert({
      where: { email },
      update: {},
      create: { email, name: o.client.name, phone: o.client.phone || null },
    });
    const booking = await tx.booking.create({
      data: {
        reference,
        clientId: client.id,
        packageId: o.packageId,
        serviceId: o.service?.id ?? null,
        serviceName: o.service?.name ?? null,
        status: o.status,
        startAt: o.startAt,
        endAt: new Date(o.startAt.getTime() + o.durationMinutes * 60_000),
        location: o.location || null,
        notes: o.notes || null,
        packageName: o.title,
        packagePrice: o.quote.packagePrice,
        addOnsTotal: o.quote.addOnsTotal,
        discountCodeId: o.discountCodeId ?? null,
        discountLabel: o.quote.discountLabel,
        discountAmount: o.quote.discount,
        total: o.quote.total,
        depositAmount: o.quote.deposit,
        currency: o.settings.currency,
        holdExpiresAt: o.status === "PENDING_PAYMENT" ? new Date(now.getTime() + o.settings.holdMinutes * 60_000) : null,
        requestedAt: o.status === "REQUESTED" ? now : null,
        confirmedAt: o.status === "CONFIRMED" ? now : null,
        addOns: {
          create: o.quote.lines.map((l) => ({ addOnId: l.addOnId, name: l.name, unitPrice: l.unitPrice, quantity: l.quantity, total: l.total })),
        },
        responses: {
          create: o.responses.map((r) => ({ questionnaireId: r.questionnaireId, title: r.title, answers: r.answers })),
        },
        contract: {
          create: {
            templateId: o.template?.id,
            title: o.template?.name ?? "Session Agreement",
            body,
            bodyHash: createHash("sha256").update(body).digest("hex"),
            status: "SIGNED",
            signedName: o.agreement.signedName,
            signatureData: o.agreement.signatureData,
            signedAt: signedOn,
            signerIp: meta.ip,
            signerUserAgent: meta.userAgent,
          },
        },
        payments:
          o.status === "PENDING_PAYMENT"
            ? {
                create: {
                  amount: o.quote.deposit,
                  currency: o.settings.currency,
                  type: "DEPOSIT",
                  method: "CARD",
                  provider: provider.name,
                  clientId: client.id,
                  status: "PENDING",
                },
              }
            : undefined,
      },
      include: { payments: true },
    });
    if (o.offerId) {
      await tx.customOffer.update({ where: { id: o.offerId }, data: { status: "ACCEPTED", bookingId: booking.id } });
    }
    return booking;
  });
}
