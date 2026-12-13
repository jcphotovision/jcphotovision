/* eslint-disable @next/next/no-img-element */
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ActionForm, ConfirmSubmitButton, SubmitButton } from "@/components/admin/action-form";
import { Badge, BookingStatusBadge, Card, EmailStatusBadge, Field, PageHeader } from "@/components/admin/ui";
import { ContractBody } from "@/components/contract-body";
import { prisma } from "@/lib/db";
import { centsToInput, formatMoney } from "@/lib/money";
import { getSettings } from "@/lib/settings";
import { durationText } from "@/lib/catalog";
import { formatDate, formatTime, tzShortName } from "@/lib/time";
import { approveBooking, declineBooking, recordPayment, saveInternalNotes, setBookingStatus, voidPayment } from "../actions";

export const metadata: Metadata = { title: "Booking" };

const METHOD: Record<string, string> = { CARD: "Card", CASH: "Cash", BANK_TRANSFER: "Bank transfer", OTHER: "Other" };

export default async function BookingDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const booking = await prisma.booking.findUnique({
    where: { id },
    include: {
      client: { include: { _count: { select: { bookings: true } } } },
      package: { select: { durationLabel: true, slug: true } },
      offer: { select: { durationLabel: true, inquiryId: true } },
      responses: { orderBy: { createdAt: "asc" } },
      addOns: true,
      payments: { orderBy: { createdAt: "asc" } },
      contract: true,
    },
  });
  if (!booking) notFound();
  const [settings, emails] = await Promise.all([
    getSettings(),
    prisma.emailLog.findMany({
      where: { bookingId: id, kind: { in: ["booking_confirmed", "payment_receipt", "booking_requested", "booking_approved", "booking_declined"] } },
      orderBy: { createdAt: "desc" },
      select: { id: true, subject: true, status: true, createdAt: true },
    }),
  ]);
  const tz = settings.timezone;
  const fmt = (c: number) => formatMoney(c, booking.currency);
  const balance = booking.total - booking.amountPaid;
  const expired = booking.status === "PENDING_PAYMENT" && !!booking.holdExpiresAt && booking.holdExpiresAt < new Date();
  const isPast = booking.startAt < new Date();

  const duration = durationText({
    durationMinutes: Math.round((booking.endAt.getTime() - booking.startAt.getTime()) / 60_000),
    durationLabel: booking.package?.durationLabel ?? booking.offer?.durationLabel,
  });
  const statusAction = (status: "CONFIRMED" | "COMPLETED" | "CANCELLED") => setBookingStatus.bind(null, booking.id, status);

  return (
    <>
      <PageHeader
        back={{ href: "/admin/bookings", label: "Bookings" }}
        title={booking.client.name}
        description={
          <span className="flex flex-wrap items-center gap-2">
            <span>{booking.reference}</span>·<span>{booking.packageName}</span>
            <BookingStatusBadge status={booking.status} expired={expired} />
          </span>
        }
        actions={
          <>
            {booking.status === "REQUESTED" && (
              <form action={approveBooking.bind(null, booking.id)}>
                <button className="btn btn-primary btn-sm">{booking.depositAmount > 0 ? "Approve & request deposit" : "Approve & confirm"}</button>
              </form>
            )}
            {booking.status === "PENDING_PAYMENT" && (
              <form action={statusAction("CONFIRMED")}>
                <button className="btn btn-outline btn-sm">Confirm without deposit</button>
              </form>
            )}
            {booking.status === "CONFIRMED" && isPast && (
              <form action={statusAction("COMPLETED")}>
                <button className="btn btn-primary btn-sm">Mark completed</button>
              </form>
            )}
            {(booking.status === "CONFIRMED" || booking.status === "PENDING_PAYMENT") && (
              <form action={statusAction("CANCELLED")}>
                <button className="btn btn-outline btn-sm text-danger">Cancel booking</button>
              </form>
            )}
            {booking.status === "CANCELLED" && (
              <form action={statusAction("CONFIRMED")}>
                <button className="btn btn-outline btn-sm">Restore booking</button>
              </form>
            )}
          </>
        }
      />

      {booking.status === "REQUESTED" && (
        <div className="mb-6 rounded-2xl bg-gold-soft/60 p-5 text-[14px] ring-1 ring-gold/20">
          <p className="font-medium">This client is waiting for your approval.</p>
          <p className="mt-1 text-ink-2">
            The time is held until you decide.{" "}
            {booking.depositAmount > 0
              ? `Approving emails them a link to pay the ${fmt(booking.depositAmount)} deposit within ${settings.approvalPaymentHours} hours.`
              : "No deposit is due, so approving confirms the session straight away."}
          </p>
          <details className="mt-4">
            <summary className="cursor-pointer text-[14px] font-medium text-danger select-none">Decline this request…</summary>
            <ActionForm action={declineBooking} className="mt-3 max-w-xl">
              <input type="hidden" name="bookingId" value={booking.id} />
              <Field label="Message to the client (optional)">
                <textarea name="reason" className="field" rows={3} placeholder="e.g. I'm fully booked that weekend — would the following Saturday work?" />
              </Field>
              <label className="mt-3 flex items-center gap-2.5 text-[14px] text-ink-2">
                <input type="checkbox" name="notify" defaultChecked className="h-4 w-4 accent-[#1d1d1f]" />
                Email {booking.client.email}
              </label>
              <ConfirmSubmitButton className="btn btn-outline btn-sm mt-3 text-danger" pendingLabel="Declining…" message="Decline this request? The time becomes available again.">
                Decline request
              </ConfirmSubmitButton>
            </ActionForm>
          </details>
        </div>
      )}
      {booking.status === "DECLINED" && booking.declineReason && (
        <div className="mb-6 rounded-2xl bg-mist p-5 text-[14px]">
          <p className="font-medium">Declined</p>
          <p className="mt-1 whitespace-pre-line text-ink-2">{booking.declineReason}</p>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <div className="space-y-6">
          <Card title="Session">
            <dl className="grid gap-x-8 gap-y-5 text-[14px] sm:grid-cols-2">
              <div>
                <dt className="text-muted">Date</dt>
                <dd className="mt-0.5 font-medium">{formatDate(booking.startAt, tz)}</dd>
              </div>
              <div>
                <dt className="text-muted">Time</dt>
                <dd className="mt-0.5 font-medium">
                  {formatTime(booking.startAt, tz)} – {formatTime(booking.endAt, tz)} {tzShortName(tz, booking.startAt)}
                </dd>
              </div>
              <div>
                <dt className="text-muted">Package</dt>
                <dd className="mt-0.5 font-medium">
                  {booking.packageName} · {duration}
                </dd>
              </div>
              <div>
                <dt className="text-muted">Location</dt>
                <dd className="mt-0.5 font-medium">{booking.location ?? "To be agreed"}</dd>
              </div>
              {booking.notes && (
                <div className="sm:col-span-2">
                  <dt className="text-muted">Client notes</dt>
                  <dd className="mt-1 rounded-xl bg-mist px-4 py-3 whitespace-pre-line">{booking.notes}</dd>
                </div>
              )}
            </dl>
          </Card>

          <Card title="Charges & payments">
            <div className="space-y-2 text-[14px]">
              <div className="flex justify-between">
                <span className="text-ink-2">{booking.packageName}</span>
                <span className="tabular-nums">{fmt(booking.packagePrice)}</span>
              </div>
              {booking.addOns.map((a) => (
                <div key={a.id} className="flex justify-between">
                  <span className="text-ink-2">
                    {a.name}
                    {a.quantity > 1 ? ` × ${a.quantity}` : ""}
                  </span>
                  <span className="tabular-nums">{fmt(a.total)}</span>
                </div>
              ))}
              {booking.discountAmount > 0 && (
                <div className="flex justify-between text-gold">
                  <span>Discount{booking.discountLabel ? ` · ${booking.discountLabel}` : ""}</span>
                  <span className="tabular-nums">−{fmt(booking.discountAmount)}</span>
                </div>
              )}
              <div className="flex justify-between border-t border-hairline pt-3 font-semibold">
                <span>Total</span>
                <span className="tabular-nums">{fmt(booking.total)}</span>
              </div>
              <div className="flex justify-between text-muted">
                <span>Deposit required</span>
                <span className="tabular-nums">{fmt(booking.depositAmount)}</span>
              </div>
            </div>

            <div className="mt-6">
              <p className="mb-2 text-[12px] font-medium tracking-wide text-muted uppercase">Payments</p>
              {booking.payments.length === 0 ? (
                <p className="text-[14px] text-muted">No payments yet.</p>
              ) : (
                <ul className="divide-y divide-hairline rounded-xl ring-1 ring-hairline">
                  {booking.payments.map((p) => (
                    <li key={p.id} className="flex items-center justify-between gap-3 px-4 py-3 text-[14px]">
                      <div>
                        <p className="font-medium">
                          {p.type === "DEPOSIT" ? "Deposit" : p.type === "BALANCE" ? "Balance" : "Payment"} · {METHOD[p.method]}
                          <span className="ml-1.5 text-[12px] font-normal text-faint">via {p.provider}</span>
                        </p>
                        <p className="text-[12px] text-muted">
                          {p.paidAt ? formatDate(p.paidAt, tz, "short") : formatDate(p.createdAt, tz, "short")}
                          {p.note ? ` · ${p.note}` : ""}
                        </p>
                      </div>
                      <div className="flex items-center gap-3">
                        {p.status !== "SUCCEEDED" && (
                          <Badge tone={p.status === "PENDING" ? "warning" : "neutral"}>{p.status.toLowerCase()}</Badge>
                        )}
                        <span className={p.status === "SUCCEEDED" ? "font-medium tabular-nums" : "text-faint tabular-nums line-through"}>{fmt(p.amount)}</span>
                        {p.provider === "manual" && p.status === "SUCCEEDED" && (
                          <ActionForm action={voidPayment}>
                            <input type="hidden" name="paymentId" value={p.id} />
                            <ConfirmSubmitButton
                              className="rounded-full px-2 py-1 text-[12px] text-muted hover:bg-danger-soft hover:text-danger"
                              message={`Void this ${fmt(p.amount)} payment? It stays in the history, struck through, and the balance goes back up.`}
                              pendingLabel="Voiding…"
                            >
                              Void
                            </ConfirmSubmitButton>
                          </ActionForm>
                        )}
                      </div>
                    </li>
                  ))}
                </ul>
              )}
              {booking.payments.some((p) => p.provider === "manual" && p.status === "SUCCEEDED") && (
                <p className="mt-2 text-[12px] text-faint">Entered a payment by mistake? Void it, then record the correct amount. Card payments are refunded in Stripe.</p>
              )}
              <div className="mt-4 flex items-center justify-between rounded-xl bg-mist px-4 py-3 text-[14px]">
                <span>Paid {fmt(booking.amountPaid)}</span>
                <span className="font-semibold">{balance > 0 ? `${fmt(balance)} outstanding` : "Paid in full"}</span>
              </div>
            </div>

            {booking.status !== "CANCELLED" && balance > 0 && (
              <details className="mt-6 rounded-xl ring-1 ring-hairline">
                <summary className="cursor-pointer px-4 py-3 text-[14px] font-medium select-none">Record a payment</summary>
                <ActionForm action={recordPayment} className="@container border-t border-hairline p-4">
                  <input type="hidden" name="bookingId" value={booking.id} />
                  <div className="grid gap-4 @md:grid-cols-3">
                    <Field label="Amount">
                      <input name="amount" className="field" inputMode="decimal" defaultValue={centsToInput(balance)} />
                    </Field>
                    <Field label="Method">
                      <select name="method" className="field" defaultValue="BANK_TRANSFER">
                        <option value="BANK_TRANSFER">Bank transfer</option>
                        <option value="CASH">Cash</option>
                        <option value="CARD">Card (in person)</option>
                        <option value="OTHER">Other</option>
                      </select>
                    </Field>
                    <Field label="Type">
                      <select name="type" className="field" defaultValue={booking.amountPaid === 0 ? "DEPOSIT" : "BALANCE"}>
                        <option value="DEPOSIT">Deposit</option>
                        <option value="BALANCE">Balance</option>
                        <option value="OTHER">Other</option>
                      </select>
                    </Field>
                    <Field label="Note (optional)" className="@md:col-span-3">
                      <input name="note" className="field" placeholder="e.g. Zelle transfer ref 4821" />
                    </Field>
                  </div>
                  <label className="mt-4 flex items-center gap-2.5 text-[14px] text-ink-2">
                    <input type="checkbox" name="sendReceipt" defaultChecked className="h-4 w-4 accent-[#1d1d1f]" />
                    Email a receipt to {booking.client.email}
                  </label>
                  <SubmitButton className="mt-4">Record payment</SubmitButton>
                </ActionForm>
              </details>
            )}
          </Card>

          {booking.responses.map((r) => (
            <Card key={r.id} title={r.title}>
              <dl className="space-y-4 text-[14px]">
                {(Array.isArray(r.answers) ? (r.answers as { label: string; answer: string }[]) : []).map((a, i) => (
                  <div key={i}>
                    <dt className="text-muted">{a.label}</dt>
                    <dd className="mt-0.5 whitespace-pre-line">{a.answer || <span className="text-faint">—</span>}</dd>
                  </div>
                ))}
              </dl>
            </Card>
          ))}

          {booking.contract && (
            <Card title="Signed agreement" action={<Badge tone={booking.contract.status === "SIGNED" ? "success" : "neutral"}>{booking.contract.status.toLowerCase()}</Badge>}>
              <details>
                <summary className="cursor-pointer text-[14px] text-muted select-none hover:text-ink">Show full agreement</summary>
                <div className="mt-4 max-h-[60vh] overflow-y-auto rounded-xl bg-paper p-6 ring-1 ring-hairline">
                  <ContractBody text={booking.contract.body} />
                </div>
              </details>
              <div className="mt-6 grid gap-6 sm:grid-cols-[1fr_1.2fr]">
                <div>
                  {booking.contract.signatureData ? (
                    <img src={booking.contract.signatureData} alt="Client signature" className="h-24 w-full rounded-xl bg-mist object-contain p-2" />
                  ) : (
                    <div className="flex h-24 items-center justify-center rounded-xl bg-mist font-serif text-2xl italic">{booking.contract.signedName}</div>
                  )}
                  <p className="mt-2 text-[13px]">Signed by <span className="font-medium">{booking.contract.signedName}</span></p>
                </div>
                <dl className="space-y-2 text-[12px]">
                  <div>
                    <dt className="text-muted">Signed at</dt>
                    <dd>{booking.contract.signedAt ? `${formatDate(booking.contract.signedAt, tz, "short")} ${formatTime(booking.contract.signedAt, tz)}` : "—"}</dd>
                  </div>
                  <div>
                    <dt className="text-muted">IP address</dt>
                    <dd>{booking.contract.signerIp ?? "—"}</dd>
                  </div>
                  <div>
                    <dt className="text-muted">Document SHA-256</dt>
                    <dd className="font-mono break-all text-faint">{booking.contract.bodyHash}</dd>
                  </div>
                </dl>
              </div>
            </Card>
          )}
        </div>

        <div className="space-y-6">
          <Card title="Client" action={<Link href={`/admin/clients/${booking.clientId}`} className="text-[13px] text-muted hover:text-ink">Profile</Link>}>
            <p className="font-medium">{booking.client.name}</p>
            <a href={`mailto:${booking.client.email}`} className="mt-1 block text-[14px] text-ink-2 hover:underline">{booking.client.email}</a>
            {booking.client.phone && <a href={`tel:${booking.client.phone}`} className="block text-[14px] text-ink-2 hover:underline">{booking.client.phone}</a>}
            <p className="mt-3 text-[13px] text-muted">
              {booking.client._count.bookings} booking{booking.client._count.bookings === 1 ? "" : "s"} with you
            </p>
          </Card>

          <Card title="Emails to client" action={<Link href="/admin/emails" className="text-[13px] text-muted hover:text-ink">All emails</Link>}>
            {emails.length === 0 ? (
              <p className="text-[14px] text-muted">No emails sent for this booking yet.</p>
            ) : (
              <ul className="space-y-3">
                {emails.map((e) => (
                  <li key={e.id}>
                    <Link href={`/admin/emails/${e.id}`} className="group block">
                      <p className="truncate text-[14px] font-medium group-hover:underline">{e.subject}</p>
                      <p className="mt-1 flex items-center gap-2 text-[12px] text-muted">
                        {formatDate(e.createdAt, tz, "short")} {formatTime(e.createdAt, tz)} <EmailStatusBadge status={e.status} />
                      </p>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <Card title="Private notes">
            <ActionForm action={saveInternalNotes}>
              <input type="hidden" name="bookingId" value={booking.id} />
              <textarea name="internalNotes" className="field text-[14px]" rows={6} defaultValue={booking.internalNotes ?? ""} placeholder="Wardrobe ideas, location details, reminders… (only you can see this)" />
              <SubmitButton className="btn-sm mt-3">Save notes</SubmitButton>
            </ActionForm>
          </Card>

          <Card title="Timeline">
            <ol className="space-y-3 text-[13px]">
              <li className="flex justify-between gap-3">
                <span className="text-muted">{booking.requestedAt ? "Requested" : "Booked"}</span>
                <span>{formatDate(booking.createdAt, tz, "short")}</span>
              </li>
              {booking.approvedAt && (
                <li className="flex justify-between gap-3">
                  <span className="text-muted">Approved</span>
                  <span>{formatDate(booking.approvedAt, tz, "short")}</span>
                </li>
              )}
              {booking.declinedAt && (
                <li className="flex justify-between gap-3">
                  <span className="text-muted">Declined</span>
                  <span>{formatDate(booking.declinedAt, tz, "short")}</span>
                </li>
              )}
              {booking.confirmedAt && (
                <li className="flex justify-between gap-3">
                  <span className="text-muted">Confirmed</span>
                  <span>{formatDate(booking.confirmedAt, tz, "short")}</span>
                </li>
              )}
              {booking.cancelledAt && (
                <li className="flex justify-between gap-3">
                  <span className="text-muted">Cancelled</span>
                  <span>{formatDate(booking.cancelledAt, tz, "short")}</span>
                </li>
              )}
              <li className="flex justify-between gap-3">
                <span className="text-muted">Session</span>
                <span>{formatDate(booking.startAt, tz, "short")}</span>
              </li>
            </ol>
          </Card>
        </div>
      </div>
    </>
  );
}
