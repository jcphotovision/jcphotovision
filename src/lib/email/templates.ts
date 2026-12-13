/** The emails the studio sends. Pure functions: data in, { subject, html, text } out. */
import { formatMoney } from "../money";
import { formatDate, formatDuration, formatTime, tzShortName } from "../time";
import { appUrl } from "../utils";
import { type Brand, button, esc, escMultiline, h2, layout, p, panel, rows, signOff, textEmail } from "./layout";

export type Rendered = { subject: string; html: string; text: string };
export type Ctx = { brand: Brand; timezone: string };

export type InquiryData = {
  kind?: "GENERAL" | "QUOTE" | "CONSULTATION" | "COLLABORATION";
  details?: { label: string; value: string }[] | null;
  name: string;
  email: string;
  phone: string | null;
  service: string | null;
  eventDate: string | null;
  message: string;
  createdAt: Date;
  id?: string;
};

export type BookingData = {
  reference: string;
  packageName: string;
  packagePrice: number;
  durationMinutes: number;
  /** e.g. "Half day" — shown instead of the minutes */
  durationLabel?: string | null;
  discountLabel?: string | null;
  discountAmount?: number;
  addOns: { name: string; quantity: number; total: number }[];
  total: number;
  depositAmount: number;
  amountPaid: number;
  currency: string;
  startAt: Date;
  endAt: Date;
  location: string | null;
  notes: string | null;
  client: { name: string; email: string; phone: string | null };
};

export type PaymentData = {
  id: string;
  amount: number;
  method: string;
  provider: string;
  type: string;
  paidAt: Date | null;
};

const METHOD: Record<string, string> = { CARD: "Card", CASH: "Cash", BANK_TRANSFER: "Bank transfer", OTHER: "Other" };

const dur = (b: { durationMinutes: number; durationLabel?: string | null }) => b.durationLabel?.trim() || formatDuration(b.durationMinutes);
const KIND_LABEL = { GENERAL: "Message", QUOTE: "Quote request", CONSULTATION: "Consultation request", COLLABORATION: "Collaboration request" } as const;
const firstName = (name: string) => name.trim().split(/\s+/)[0] || name;
export const receiptNumber = (paymentId: string) => `R-${paymentId.slice(-8).toUpperCase()}`;
const methodLabel = (pay: PaymentData) => (pay.provider === "stripe" || pay.provider === "mock" ? "Card (online)" : (METHOD[pay.method] ?? pay.method));

function when(b: BookingData, tz: string) {
  return {
    date: formatDate(b.startAt, tz),
    time: `${formatTime(b.startAt, tz)} – ${formatTime(b.endAt, tz)} ${tzShortName(tz, b.startAt)}`,
  };
}

/** Package + add-ons + total, shared by confirmation and receipts. */
function charges(b: BookingData) {
  const money = (c: number) => esc(formatMoney(c, b.currency));
  return rows(
    [
      [b.packageName, money(b.packagePrice)],
      ...b.addOns.map((a): [string, string] => [a.quantity > 1 ? `${a.name} × ${a.quantity}` : a.name, money(a.total)]),
      b.discountAmount ? [`Discount${b.discountLabel ? ` · ${b.discountLabel}` : ""}`, `−${money(b.discountAmount)}`] : null,
      ["Total", `<strong>${money(b.total)}</strong>`],
    ],
    {},
  );
}

function chargesText(b: BookingData): (string | null)[] {
  const money = (c: number) => formatMoney(c, b.currency);
  return [
    `${b.packageName}: ${money(b.packagePrice)}`,
    ...b.addOns.map((a) => `${a.quantity > 1 ? `${a.name} × ${a.quantity}` : a.name}: ${money(a.total)}`),
    b.discountAmount ? `Discount${b.discountLabel ? ` (${b.discountLabel})` : ""}: −${money(b.discountAmount)}` : null,
    `Total: ${money(b.total)}`,
  ];
}

// ─── Inquiries ────────────────────────────────────────────────────────

export function inquiryReceivedEmail(inq: InquiryData, { brand }: Ctx): Rendered {
  const name = firstName(inq.name);
  const echo = [
    inq.service ? `<strong>Session:</strong> ${esc(inq.service)}<br>` : "",
    inq.eventDate ? `<strong>Preferred date:</strong> ${esc(inq.eventDate)}<br>` : "",
    ...(inq.details ?? []).map((d) => `<strong>${esc(d.label)}:</strong> ${esc(d.value)}<br>`),
    inq.service || inq.eventDate || inq.details?.length ? "<br>" : "",
    escMultiline(inq.message),
  ].join("");

  const html = layout({
    brand,
    preheader: "Your message arrived safely — I'll be in touch soon.",
    eyebrow: inq.kind && inq.kind !== "GENERAL" ? `${KIND_LABEL[inq.kind]} received` : "Message received",
    heading: `Thank you, ${name}.`,
    body: [
      p("Your message has arrived safely. I read every note personally and will get back to you soon — usually within a couple of days."),
      p("For your reference, here is what you sent:"),
      panel(echo),
      p("In the meantime, you're welcome to look through the sessions and what each one includes.", { muted: false }),
      button(appUrl("/services"), "View sessions & pricing"),
      signOff(brand),
    ].join(""),
    footerNote: "You're receiving this because you contacted us through our website.",
  });

  const text = textEmail(
    [
      `Thank you, ${name}.`,
      "",
      "Your message has arrived safely. I read every note personally and will get back to you soon — usually within a couple of days.",
      "",
      "Here is what you sent:",
      inq.service && `Session: ${inq.service}`,
      inq.eventDate && `Preferred date: ${inq.eventDate}`,
      ...(inq.details ?? []).map((d) => `${d.label}: ${d.value}`),
      inq.message,
      "",
      `Sessions & pricing: ${appUrl("/services")}`,
      "",
      "Warmly,",
    ],
    brand,
  );
  return { subject: `Thank you for reaching out, ${name}`, html, text };
}

export function inquiryNotificationEmail(inq: InquiryData, { brand, timezone }: Ctx): Rendered {
  const html = layout({
    brand,
    preheader: `${inq.name}: ${inq.message.slice(0, 90)}`,
    eyebrow: inq.kind && inq.kind !== "GENERAL" ? `New ${KIND_LABEL[inq.kind].toLowerCase()}` : "New inquiry",
    heading: inq.name,
    body: [
      rows([
        ["Email", `<a href="mailto:${esc(inq.email)}" style="color:#1d1d1f;">${esc(inq.email)}</a>`],
        inq.phone ? ["Phone", esc(inq.phone)] : null,
        inq.service ? ["Session", esc(inq.service)] : null,
        inq.eventDate ? ["Preferred date", esc(inq.eventDate)] : null,
        ...(inq.details ?? []).map((d): [string, string] => [d.label, esc(d.value)]),
        ["Received", esc(`${formatDate(inq.createdAt, timezone, "medium")}, ${formatTime(inq.createdAt, timezone)}`)],
      ]),
      h2("Message"),
      panel(escMultiline(inq.message)),
      button(appUrl(inq.id ? `/admin/inquiries/${inq.id}` : "/admin/inquiries"), "Open in dashboard"),
      p(`Reply to this email to answer ${esc(firstName(inq.name))} directly.`, { muted: true, small: true }),
    ].join(""),
  });
  const text = textEmail(
    [
      `New inquiry from ${inq.name}`,
      `Email: ${inq.email}`,
      inq.phone && `Phone: ${inq.phone}`,
      inq.service && `Session: ${inq.service}`,
      inq.eventDate && `Preferred date: ${inq.eventDate}`,
      ...(inq.details ?? []).map((d) => `${d.label}: ${d.value}`),
      "",
      inq.message,
      "",
      `Dashboard: ${appUrl(inq.id ? `/admin/inquiries/${inq.id}` : "/admin/inquiries")}`,
    ],
    brand,
  );
  const what = inq.kind && inq.kind !== "GENERAL" ? KIND_LABEL[inq.kind] : "New inquiry";
  return { subject: `${what} from ${inq.name}${inq.service ? ` — ${inq.service}` : ""}`, html, text };
}

// ─── Bookings & payments ──────────────────────────────────────────────

export function bookingConfirmedEmail(b: BookingData, payment: PaymentData | null, { brand, timezone }: Ctx): Rendered {
  const name = firstName(b.client.name);
  const { date, time } = when(b, timezone);
  const money = (c: number) => formatMoney(c, b.currency);
  const balance = Math.max(0, b.total - b.amountPaid);
  const link = appUrl(`/book/confirmation/${b.reference}`);

  const receipt = payment
    ? [
        h2("Receipt"),
        rows([
          ["Receipt no.", esc(receiptNumber(payment.id))],
          ["Date paid", esc(formatDate(payment.paidAt ?? new Date(), timezone, "medium"))],
          ["Payment method", esc(methodLabel(payment))],
        ]),
        `<div style="height:14px;line-height:14px;">&nbsp;</div>`,
        charges(b),
        `<div style="height:6px;line-height:6px;">&nbsp;</div>`,
        rows(
          [
            [payment.type === "DEPOSIT" ? "Deposit paid" : "Amount paid", esc(money(payment.amount))],
            b.amountPaid !== payment.amount ? ["Paid to date", esc(money(b.amountPaid))] : null,
            ["Balance due", esc(balance > 0 ? money(balance) : "Paid in full")],
          ],
          { strongLast: true },
        ),
      ].join("")
    : [h2("Summary"), charges(b), rows([["Balance due", esc(balance > 0 ? money(balance) : "Paid in full")]], { strongLast: true })].join("");

  const html = layout({
    brand,
    preheader: `${b.packageName} · ${date} · ${time}`,
    eyebrow: "Booking confirmed",
    heading: `You're booked, ${name}.`,
    body: [
      p("Thank you — your session is confirmed and the date is reserved just for you. A calendar invitation is attached so it's easy to keep."),
      h2("Your session"),
      rows([
        ["Booking reference", `<strong>${esc(b.reference)}</strong>`],
        ["Session", esc(`${b.packageName} · ${dur(b)}`)],
        ["Date", esc(date)],
        ["Time", esc(time)],
        ["Location", esc(b.location || "We'll decide together")],
      ]),
      receipt,
      button(link, "View your booking"),
      p("I'll be in touch before your session to plan the details together — outfits, light and location. If anything comes up in the meantime, simply reply to this email.", {
        muted: true,
        small: true,
      }),
      signOff(brand),
    ].join(""),
    footerNote: "Please keep this email as your receipt.",
  });

  const text = textEmail(
    [
      `You're booked, ${name}.`,
      "",
      "Your session is confirmed. A calendar invitation is attached.",
      "",
      `Booking reference: ${b.reference}`,
      `Session: ${b.packageName} (${dur(b)})`,
      `Date: ${date}`,
      `Time: ${time}`,
      `Location: ${b.location || "We'll decide together"}`,
      "",
      payment ? `RECEIPT ${receiptNumber(payment.id)} — paid ${formatDate(payment.paidAt ?? new Date(), timezone, "medium")} by ${methodLabel(payment)}` : "SUMMARY",
      ...chargesText(b),
      payment && `${payment.type === "DEPOSIT" ? "Deposit paid" : "Amount paid"}: ${money(payment.amount)}`,
      `Balance due: ${balance > 0 ? money(balance) : "Paid in full"}`,
      "",
      `View your booking: ${link}`,
      "",
      "Warmly,",
    ],
    brand,
  );
  return { subject: `You're booked — ${b.packageName} on ${formatDate(b.startAt, timezone, "medium")}`, html, text };
}

export function paymentReceiptEmail(b: BookingData, payment: PaymentData, { brand, timezone }: Ctx): Rendered {
  const name = firstName(b.client.name);
  const money = (c: number) => formatMoney(c, b.currency);
  const balance = Math.max(0, b.total - b.amountPaid);
  const sessionDate = formatDate(b.startAt, timezone);

  const html = layout({
    brand,
    preheader: `Receipt ${receiptNumber(payment.id)} · ${money(payment.amount)}`,
    eyebrow: "Payment received",
    heading: `Thank you, ${name}.`,
    body: [
      p(`This confirms your payment of <strong>${esc(money(payment.amount))}</strong> for your ${esc(b.packageName)} session on ${esc(sessionDate)}.`),
      balance === 0 ? p("Your session is now paid in full — all that's left is to enjoy it.") : "",
      h2("Receipt"),
      rows([
        ["Receipt no.", esc(receiptNumber(payment.id))],
        ["Booking reference", esc(b.reference)],
        ["Date paid", esc(formatDate(payment.paidAt ?? new Date(), timezone, "medium"))],
        ["Payment method", esc(methodLabel(payment))],
      ]),
      `<div style="height:14px;line-height:14px;">&nbsp;</div>`,
      charges(b),
      `<div style="height:6px;line-height:6px;">&nbsp;</div>`,
      rows(
        [
          ["This payment", esc(money(payment.amount))],
          ["Paid to date", esc(money(b.amountPaid))],
          ["Balance due", esc(balance > 0 ? money(balance) : "Paid in full")],
        ],
        { strongLast: true },
      ),
      button(appUrl(`/book/confirmation/${b.reference}`), "View your booking"),
      signOff(brand),
    ].join(""),
    footerNote: "Please keep this email as your receipt.",
  });

  const text = textEmail(
    [
      `Thank you, ${name}.`,
      "",
      `This confirms your payment of ${money(payment.amount)} for your ${b.packageName} session on ${sessionDate}.`,
      "",
      `RECEIPT ${receiptNumber(payment.id)}`,
      `Booking reference: ${b.reference}`,
      `Date paid: ${formatDate(payment.paidAt ?? new Date(), timezone, "medium")}`,
      `Payment method: ${methodLabel(payment)}`,
      ...chargesText(b),
      `This payment: ${money(payment.amount)}`,
      `Paid to date: ${money(b.amountPaid)}`,
      `Balance due: ${balance > 0 ? money(balance) : "Paid in full"}`,
      "",
      "Warmly,",
    ],
    brand,
  );
  return { subject: `Receipt ${receiptNumber(payment.id)} — ${brand.businessName}`, html, text };
}

export function bookingNotificationEmail(b: BookingData, payment: PaymentData | null, { brand, timezone }: Ctx): Rendered {
  const { date, time } = when(b, timezone);
  const money = (c: number) => formatMoney(c, b.currency);
  const balance = Math.max(0, b.total - b.amountPaid);
  const html = layout({
    brand,
    preheader: `${b.client.name} · ${b.packageName} · ${date}`,
    eyebrow: "New booking",
    heading: b.client.name,
    body: [
      rows([
        ["Session", esc(b.packageName)],
        ["Date", esc(date)],
        ["Time", esc(time)],
        ["Location", esc(b.location || "To be agreed")],
        ["Email", `<a href="mailto:${esc(b.client.email)}" style="color:#1d1d1f;">${esc(b.client.email)}</a>`],
        b.client.phone ? ["Phone", esc(b.client.phone)] : null,
        ["Reference", esc(b.reference)],
      ]),
      h2("Payment"),
      rows(
        [
          ["Total", esc(money(b.total))],
          payment ? [`Paid (${methodLabel(payment)})`, esc(money(payment.amount))] : ["Paid", esc(money(b.amountPaid))],
          ["Balance due", esc(balance > 0 ? money(balance) : "Paid in full")],
        ],
        { strongLast: true },
      ),
      b.notes ? h2("Client notes") + panel(escMultiline(b.notes)) : "",
      button(appUrl("/admin/bookings"), "Open bookings"),
    ].join(""),
  });
  const text = textEmail(
    [
      `New booking: ${b.client.name}`,
      `${b.packageName} — ${date}, ${time}`,
      `Location: ${b.location || "To be agreed"}`,
      `Email: ${b.client.email}`,
      b.client.phone && `Phone: ${b.client.phone}`,
      `Total ${money(b.total)} · Paid ${money(b.amountPaid)} · Balance ${money(balance)}`,
      b.notes && `Notes: ${b.notes}`,
      "",
      appUrl("/admin/bookings"),
    ],
    brand,
  );
  return { subject: `New booking: ${b.client.name} — ${formatDate(b.startAt, timezone, "medium")}`, html, text };
}

// ─── Requests that need the studio's approval ─────────────────────────

export function bookingRequestedEmail(b: BookingData, { brand, timezone }: Ctx): Rendered {
  const name = firstName(b.client.name);
  const { date, time } = when(b, timezone);
  const link = appUrl(`/book/confirmation/${b.reference}`);
  const html = layout({
    brand,
    preheader: `${b.packageName} · ${date} · awaiting confirmation`,
    eyebrow: "Request received",
    heading: `Thank you, ${name}.`,
    body: [
      p("Your booking request has arrived. This session is confirmed personally, so I'll review the details and get back to you shortly. Your time is held while I do."),
      h2("Your request"),
      rows([
        ["Reference", `<strong>${esc(b.reference)}</strong>`],
        ["Session", esc(`${b.packageName} · ${dur(b)}`)],
        ["Date", esc(date)],
        ["Time", esc(time)],
        ["Location", esc(b.location || "We'll decide together")],
      ]),
      charges(b),
      p("Nothing is charged yet. Once your request is approved you'll receive a link to pay the deposit and confirm your session.", { muted: true, small: true }),
      button(link, "View your request"),
      signOff(brand),
    ].join(""),
  });
  const text = textEmail(
    [
      `Thank you, ${name}.`,
      "",
      "Your booking request has arrived. I'll review it and get back to you shortly — nothing is charged yet.",
      "",
      `Reference: ${b.reference}`,
      `Session: ${b.packageName} (${dur(b)})`,
      `Date: ${date}`,
      `Time: ${time}`,
      ...chargesText(b),
      "",
      `View your request: ${link}`,
      "",
      "Warmly,",
    ],
    brand,
  );
  return { subject: `Booking request received — ${b.packageName}`, html, text };
}

export function bookingRequestNotificationEmail(b: BookingData, { brand, timezone }: Ctx, adminLink: string): Rendered {
  const { date, time } = when(b, timezone);
  const money = (c: number) => formatMoney(c, b.currency);
  const html = layout({
    brand,
    preheader: `${b.client.name} · ${b.packageName} · ${date}`,
    eyebrow: "Booking request — needs your approval",
    heading: b.client.name,
    body: [
      rows([
        ["Session", esc(b.packageName)],
        ["Date", esc(date)],
        ["Time", esc(time)],
        ["Location", esc(b.location || "To be agreed")],
        ["Email", `<a href="mailto:${esc(b.client.email)}" style="color:#1d1d1f;">${esc(b.client.email)}</a>`],
        b.client.phone ? ["Phone", esc(b.client.phone)] : null,
        ["Total", esc(money(b.total))],
        ["Deposit on approval", esc(money(b.depositAmount))],
      ]),
      b.notes ? h2("Client notes") + panel(escMultiline(b.notes)) : "",
      p("The time is held until you approve or decline the request.", { muted: true, small: true }),
      button(adminLink, "Review request"),
    ].join(""),
  });
  const text = textEmail(
    [
      `Booking request from ${b.client.name} — needs your approval`,
      `${b.packageName} — ${date}, ${time}`,
      `Email: ${b.client.email}`,
      b.client.phone && `Phone: ${b.client.phone}`,
      `Total ${money(b.total)} · Deposit ${money(b.depositAmount)}`,
      b.notes && `Notes: ${b.notes}`,
      "",
      adminLink,
    ],
    brand,
  );
  return { subject: `Booking request: ${b.client.name} — ${formatDate(b.startAt, timezone, "medium")}`, html, text };
}

export function bookingApprovedEmail(b: BookingData, payBy: Date | null, { brand, timezone }: Ctx): Rendered {
  const name = firstName(b.client.name);
  const { date, time } = when(b, timezone);
  const money = (c: number) => formatMoney(c, b.currency);
  const link = appUrl(`/book/confirmation/${b.reference}`);
  const deadline = payBy ? `${formatDate(payBy, timezone, "medium")}, ${formatTime(payBy, timezone)}` : null;
  const html = layout({
    brand,
    preheader: `Approved — pay the ${money(b.depositAmount)} deposit to confirm`,
    eyebrow: "Request approved",
    heading: `Good news, ${name}.`,
    body: [
      p(`Your request for <strong>${esc(b.packageName)}</strong> on ${esc(date)} at ${esc(time)} has been approved.`),
      p(
        deadline
          ? `To confirm your session, please pay the <strong>${esc(money(b.depositAmount))}</strong> deposit by <strong>${esc(deadline)}</strong>. After that the time may be released.`
          : `To confirm your session, please pay the <strong>${esc(money(b.depositAmount))}</strong> deposit.`,
      ),
      charges(b),
      button(link, `Pay ${money(b.depositAmount)} deposit`),
      signOff(brand),
    ].join(""),
  });
  const text = textEmail(
    [
      `Good news, ${name}.`,
      "",
      `Your request for ${b.packageName} on ${date} at ${time} has been approved.`,
      deadline ? `Please pay the ${money(b.depositAmount)} deposit by ${deadline} to confirm.` : `Please pay the ${money(b.depositAmount)} deposit to confirm.`,
      "",
      ...chargesText(b),
      "",
      `Pay your deposit: ${link}`,
      "",
      "Warmly,",
    ],
    brand,
  );
  return { subject: `Approved — confirm your ${b.packageName} session`, html, text };
}

export function bookingDeclinedEmail(b: BookingData, reason: string | null, { brand, timezone }: Ctx): Rendered {
  const name = firstName(b.client.name);
  const { date } = when(b, timezone);
  const html = layout({
    brand,
    preheader: "An update on your booking request",
    eyebrow: "Booking request",
    heading: `Hi ${name},`,
    body: [
      p(`Thank you for your request for <strong>${esc(b.packageName)}</strong> on ${esc(date)}. Unfortunately I'm not able to take it on as requested.`),
      reason ? panel(escMultiline(reason)) : "",
      p("No payment was taken. If you'd like to find another time or talk through other options, simply reply to this email."),
      button(appUrl("/book"), "See other dates"),
      signOff(brand),
    ].join(""),
  });
  const text = textEmail(
    [
      `Hi ${name},`,
      "",
      `Thank you for your request for ${b.packageName} on ${date}. Unfortunately I'm not able to take it on as requested.`,
      reason,
      "",
      "No payment was taken. Reply to this email if you'd like to find another time.",
      "",
      "Warmly,",
    ],
    brand,
  );
  return { subject: `About your booking request — ${b.packageName}`, html, text };
}

// ─── Custom offers & request replies ──────────────────────────────────

export type OfferData = {
  token: string;
  clientName: string;
  title: string;
  description: string | null;
  price: number;
  durationMinutes: number;
  durationLabel: string | null;
  deposit: number;
  currency: string;
  expiresAt: Date | null;
  serviceName: string | null;
};

export function customOfferEmail(o: OfferData, { brand, timezone }: Ctx): Rendered {
  const name = firstName(o.clientName);
  const money = (c: number) => formatMoney(c, o.currency);
  const link = appUrl(`/offer/${o.token}`);
  const html = layout({
    brand,
    preheader: `${o.title} · ${money(o.price)}`,
    eyebrow: "Your custom offer",
    heading: `Hi ${name},`,
    body: [
      p("Thank you for your patience — here is the offer we discussed. You can choose a date, sign the agreement and confirm online whenever you're ready."),
      rows([
        ["Session", esc(o.title)],
        o.serviceName ? ["Service", esc(o.serviceName)] : null,
        ["Length", esc(dur(o))],
        ["Price", `<strong>${esc(money(o.price))}</strong>`],
        ["Due to confirm", esc(o.deposit > 0 ? money(o.deposit) : "Nothing")],
        o.expiresAt ? ["Offer valid until", esc(formatDate(o.expiresAt, timezone, "medium"))] : null,
      ]),
      o.description ? panel(escMultiline(o.description)) : "",
      button(link, "View & book"),
      signOff(brand),
    ].join(""),
  });
  const text = textEmail(
    [
      `Hi ${name},`,
      "",
      "Here is the offer we discussed:",
      `Session: ${o.title}`,
      `Length: ${dur(o)}`,
      `Price: ${money(o.price)}`,
      `Due to confirm: ${o.deposit > 0 ? money(o.deposit) : "Nothing"}`,
      o.expiresAt && `Valid until: ${formatDate(o.expiresAt, timezone, "medium")}`,
      o.description,
      "",
      `View & book: ${link}`,
      "",
      "Warmly,",
    ],
    brand,
  );
  return { subject: `Your offer from ${brand.businessName} — ${o.title}`, html, text };
}

export function requestDeclinedEmail(inq: InquiryData, message: string | null, { brand }: Ctx): Rendered {
  const name = firstName(inq.name);
  const what = inq.kind && inq.kind !== "GENERAL" ? KIND_LABEL[inq.kind].toLowerCase() : "message";
  const html = layout({
    brand,
    preheader: `An update on your ${what}`,
    eyebrow: inq.kind && inq.kind !== "GENERAL" ? KIND_LABEL[inq.kind] : "Your message",
    heading: `Hi ${name},`,
    body: [
      p(`Thank you so much for your ${esc(what)}${inq.service ? ` for <strong>${esc(inq.service)}</strong>` : ""}. Unfortunately I'm not able to take it on this time.`),
      message ? panel(escMultiline(message)) : "",
      p("I really appreciate you thinking of me, and I hope our paths cross again."),
      signOff(brand),
    ].join(""),
  });
  const text = textEmail(
    [`Hi ${name},`, "", `Thank you for your ${what}. Unfortunately I'm not able to take it on this time.`, message, "", "Warmly,"],
    brand,
  );
  return { subject: `About your ${what}`, html, text };
}
