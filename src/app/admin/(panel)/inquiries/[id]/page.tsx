import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ActionForm, ConfirmSubmitButton, SubmitButton } from "@/components/admin/action-form";
import { Badge, Card, Field, PageHeader } from "@/components/admin/ui";
import { prisma } from "@/lib/db";
import { centsToInput, formatMoney } from "@/lib/money";
import { computeDeposit } from "@/lib/pricing";
import { getSettings } from "@/lib/settings";
import { addDaysToKey, dateKeyInTz, formatDate, formatTime, todayKey } from "@/lib/time";
import { appUrl } from "@/lib/utils";
import { createOffer, declineInquiry, resendOffer, setInquiryStatus, withdrawOffer } from "../actions";
import { KIND, STATUS } from "../labels";

export const metadata: Metadata = { title: "Inquiry" };

const OFFER_TITLE = { GENERAL: "Custom session", QUOTE: "Custom quote", CONSULTATION: "Custom session", COLLABORATION: "Collaboration" } as const;

export default async function InquiryPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [settings, inquiry, services] = await Promise.all([
    getSettings(),
    prisma.inquiry.findUnique({
      where: { id },
      include: {
        linkedService: { select: { id: true, name: true } },
        offers: { orderBy: { createdAt: "desc" }, include: { booking: { select: { id: true, reference: true, status: true } } } },
      },
    }),
    prisma.serviceCategory.findMany({ where: { status: { not: "ARCHIVED" } }, orderBy: { sortOrder: "asc" }, select: { id: true, name: true } }),
  ]);
  if (!inquiry) notFound();
  const tz = settings.timezone;
  const fmt = (c: number) => formatMoney(c, settings.currency);
  const details = Array.isArray(inquiry.details) ? (inquiry.details as { label: string; value: string }[]) : [];
  const now = new Date();

  return (
    <>
      <PageHeader
        back={{ href: "/admin/inquiries", label: "Inquiries" }}
        title={inquiry.name}
        description={
          <span className="flex flex-wrap items-center gap-2">
            <Badge tone={KIND[inquiry.kind].tone}>{KIND[inquiry.kind].label}</Badge>
            {inquiry.service && <span>{inquiry.service}</span>}
            <span>· {STATUS[inquiry.status]}</span>
          </span>
        }
        actions={
          <>
            {inquiry.status === "NEW" && (
              <form action={setInquiryStatus.bind(null, inquiry.id, "REPLIED")}>
                <button className="btn btn-outline btn-sm">Mark replied</button>
              </form>
            )}
            {inquiry.status !== "ARCHIVED" ? (
              <form action={setInquiryStatus.bind(null, inquiry.id, "ARCHIVED")}>
                <button className="btn btn-outline btn-sm">Archive</button>
              </form>
            ) : (
              <form action={setInquiryStatus.bind(null, inquiry.id, "NEW")}>
                <button className="btn btn-outline btn-sm">Move to inbox</button>
              </form>
            )}
          </>
        }
      />

      <div className="grid gap-6 lg:grid-cols-[1fr_1.15fr]">
        <div className="space-y-6">
          <Card title="Request">
            <dl className="grid gap-4 text-[14px] sm:grid-cols-2">
              <div>
                <dt className="text-muted">Email</dt>
                <dd className="mt-0.5">
                  <a href={`mailto:${inquiry.email}?subject=${encodeURIComponent(`Re: your enquiry to ${settings.businessName}`)}`} className="hover:underline">
                    {inquiry.email}
                  </a>
                </dd>
              </div>
              {inquiry.phone && (
                <div>
                  <dt className="text-muted">Phone</dt>
                  <dd className="mt-0.5">{inquiry.phone}</dd>
                </div>
              )}
              {inquiry.eventDate && (
                <div>
                  <dt className="text-muted">Date</dt>
                  <dd className="mt-0.5">{inquiry.eventDate}</dd>
                </div>
              )}
              {details.map((d) => (
                <div key={d.label}>
                  <dt className="text-muted">{d.label}</dt>
                  <dd className="mt-0.5 break-words">{d.value}</dd>
                </div>
              ))}
              <div>
                <dt className="text-muted">Received</dt>
                <dd className="mt-0.5">
                  {formatDate(inquiry.createdAt, tz, "medium")}, {formatTime(inquiry.createdAt, tz)}
                </dd>
              </div>
            </dl>
            <p className="mt-6 rounded-xl bg-mist px-4 py-3 text-[15px] leading-relaxed whitespace-pre-line">{inquiry.message}</p>
          </Card>

          {inquiry.status !== "DECLINED" && (
            <Card title={inquiry.kind === "COLLABORATION" ? "Not a fit?" : "Decline"}>
              <ActionForm action={declineInquiry}>
                <input type="hidden" name="inquiryId" value={inquiry.id} />
                <Field label="Message to include (optional)">
                  <textarea name="message" className="field" rows={3} placeholder="A kind note — it's added to a polite decline email." />
                </Field>
                <label className="mt-3 flex items-center gap-2.5 text-[14px] text-ink-2">
                  <input type="checkbox" name="notify" defaultChecked className="h-4 w-4 accent-[#1d1d1f]" />
                  Email {inquiry.email}
                </label>
                <ConfirmSubmitButton className="btn btn-outline btn-sm mt-4 text-danger" pendingLabel="Declining…" message="Decline this request?">
                  Decline
                </ConfirmSubmitButton>
              </ActionForm>
            </Card>
          )}
        </div>

        <div className="space-y-6">
          {inquiry.offers.length > 0 && (
            <Card title="Offers" padded={false}>
              <ul className="divide-y divide-hairline">
                {inquiry.offers.map((o) => {
                  const expired = o.status === "SENT" && o.expiresAt && o.expiresAt <= now;
                  return (
                    <li key={o.id} className="px-6 py-4 text-[14px]">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="font-medium">
                          {o.title} · {fmt(o.price)}
                        </p>
                        {o.status === "ACCEPTED" ? (
                          <Badge tone="success">Booked</Badge>
                        ) : o.status === "WITHDRAWN" ? (
                          <Badge>Withdrawn</Badge>
                        ) : expired ? (
                          <Badge>Expired</Badge>
                        ) : (
                          <Badge tone="warning">Waiting for client</Badge>
                        )}
                      </div>
                      <p className="mt-1 text-[13px] text-muted">
                        {o.durationLabel || `${o.durationMinutes} min`} · {computeDeposit(o, o.price) > 0 ? `${fmt(computeDeposit(o, o.price))} to confirm` : "No deposit"}
                        {o.expiresAt && ` · valid until ${formatDate(new Date(o.expiresAt.getTime() - 1), tz, "medium")}`}
                      </p>
                      {o.booking ? (
                        <Link href={`/admin/bookings/${o.booking.id}`} className="mt-2 inline-block text-[13px] underline underline-offset-2">
                          View booking {o.booking.reference}
                        </Link>
                      ) : (
                        o.status === "SENT" && (
                          <>
                            <input readOnly value={appUrl(`/offer/${o.token}`)} className="field mt-3 py-2 font-mono text-[12px]" aria-label="Offer link" />
                            <div className="mt-2 flex gap-2">
                              <form action={resendOffer.bind(null, o.id)}>
                                <button className="btn btn-outline btn-sm">Email again</button>
                              </form>
                              <form action={withdrawOffer.bind(null, o.id)}>
                                <button className="btn btn-outline btn-sm text-danger">Withdraw</button>
                              </form>
                            </div>
                          </>
                        )
                      )}
                    </li>
                  );
                })}
              </ul>
            </Card>
          )}

          <Card title={inquiry.kind === "COLLABORATION" ? "Approve with collaboration pricing" : "Send a custom offer"}>
            <p className="mb-5 text-[13px] text-muted">
              The client gets a private link to choose a date, sign the agreement and pay — like a normal booking, at the price you set here.
              {inquiry.kind === "COLLABORATION" && " Use a price of 0 for an unpaid collaboration."}
            </p>
            <ActionForm action={createOffer} className="@container">
              <input type="hidden" name="inquiryId" value={inquiry.id} />
              <div className="grid gap-4 @md:grid-cols-2">
                <Field label="Title" className="@md:col-span-2">
                  <input name="title" className="field" defaultValue={inquiry.service ? `${inquiry.service} — ${OFFER_TITLE[inquiry.kind]}` : OFFER_TITLE[inquiry.kind]} />
                </Field>
                <Field label="Service">
                  <select name="serviceId" className="field" defaultValue={inquiry.linkedService?.id ?? ""}>
                    <option value="">None</option>
                    {services.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                </Field>
                <Field label={`Price (${settings.currency})`}>
                  <input name="price" className="field" inputMode="decimal" required />
                </Field>
                <Field label="Length (minutes)">
                  <input name="durationMinutes" type="number" min={10} step={5} className="field" defaultValue={120} />
                </Field>
                <Field label="Shown as" hint='Optional, e.g. "Full day"'>
                  <input name="durationLabel" className="field" />
                </Field>
                <Field label="Deposit type">
                  <select name="depositType" className="field" defaultValue={settings.defaultDepositType}>
                    <option value="FIXED">Fixed amount</option>
                    <option value="PERCENT">Percentage</option>
                  </select>
                </Field>
                <Field label="Deposit" hint="Capped at the price">
                  <input
                    name="depositValue"
                    className="field"
                    inputMode="decimal"
                    defaultValue={settings.defaultDepositType === "FIXED" ? centsToInput(settings.defaultDepositValue) : settings.defaultDepositValue}
                  />
                </Field>
                <Field label="Offer valid until" hint="Optional — last day">
                  <input name="expiresAt" type="date" className="field" defaultValue={addDaysToKey(todayKey(tz), 14)} min={dateKeyInTz(now, tz)} />
                </Field>
                <Field label="Client name">
                  <input name="clientName" className="field" defaultValue={inquiry.name} />
                </Field>
                <Field label="Client email" className="@md:col-span-2">
                  <input name="clientEmail" type="email" className="field" defaultValue={inquiry.email} />
                </Field>
                <Field label="Details for the client" hint="Optional — what's included, notes" className="@md:col-span-2">
                  <textarea name="description" className="field" rows={4} />
                </Field>
              </div>
              <label className="mt-4 flex items-center gap-2.5 text-[14px] text-ink-2">
                <input type="checkbox" name="notify" defaultChecked className="h-4 w-4 accent-[#1d1d1f]" />
                Email the offer to the client
              </label>
              <SubmitButton className="mt-4" pendingLabel="Sending…">
                {inquiry.kind === "COLLABORATION" ? "Approve & send offer" : "Send offer"}
              </SubmitButton>
            </ActionForm>
          </Card>
        </div>
      </div>
    </>
  );
}
