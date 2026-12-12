/** The emails the studio sends. Pure functions: data in, { subject, html, text } out. */
import { formatMoney } from "../money";
import { formatDate, formatDuration, formatTime, tzShortName } from "../time";
import { appUrl } from "../utils";
import { type Brand, button, esc, escMultiline, h2, layout, p, panel, rows, signOff, textEmail } from "./layout";

export type Rendered = { subject: string; html: string; text: string };
export type Ctx = { brand: Brand; timezone: string };

export type InquiryData = {
  name: string;
  email: string;
  phone: string | null;
  service: string | null;
  eventDate: string | null;
  message: string;
  createdAt: Date;
};

export type BookingData = {
  reference: string;
  packageName: string;
  packagePrice: number;
  durationMinutes: number;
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
      ["Total", `<strong>${money(b.total)}</strong>`],
    ],
    {},
  );
}

function chargesText(b: BookingData) {
  const money = (c: number) => formatMoney(c, b.currency);
  return [
    `${b.packageName}: ${money(b.packagePrice)}`,
    ...b.addOns.map((a) => `${a.quantity > 1 ? `${a.name} × ${a.quantity}` : a.name}: ${money(a.total)}`),
    `Total: ${money(b.total)}`,
  ];
}

// ─── Inquiries ────────────────────────────────────────────────────────

export function inquiryReceivedEmail(inq: InquiryData, { brand }: Ctx): Rendered {
  const name = firstName(inq.name);
  const echo = [
    inq.service ? `<strong>Session:</strong> ${esc(inq.service)}<br>` : "",
    inq.eventDate ? `<strong>Preferred date:</strong> ${esc(inq.eventDate)}<br>` : "",
    inq.service || inq.eventDate ? "<br>" : "",
    escMultiline(inq.message),
  ].join("");

  const html = layout({
    brand,
    preheader: "Your message arrived safely — I'll be in touch soon.",
    eyebrow: "Message received",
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
    eyebrow: "New inquiry",
    heading: inq.name,
    body: [
      rows([
        ["Email", `<a href="mailto:${esc(inq.email)}" style="color:#1d1d1f;">${esc(inq.email)}</a>`],
        inq.phone ? ["Phone", esc(inq.phone)] : null,
        inq.service ? ["Session", esc(inq.service)] : null,
        inq.eventDate ? ["Preferred date", esc(inq.eventDate)] : null,
        ["Received", esc(`${formatDate(inq.createdAt, timezone, "medium")}, ${formatTime(inq.createdAt, timezone)}`)],
      ]),
      h2("Message"),
      panel(escMultiline(inq.message)),
      button(appUrl("/admin/inquiries"), "Open inquiries"),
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
      "",
      inq.message,
      "",
      `Dashboard: ${appUrl("/admin/inquiries")}`,
    ],
    brand,
  );
  return { subject: `New inquiry from ${inq.name}`, html, text };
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
        ["Session", esc(`${b.packageName} · ${formatDuration(b.durationMinutes)}`)],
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
      `Session: ${b.packageName} (${formatDuration(b.durationMinutes)})`,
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
