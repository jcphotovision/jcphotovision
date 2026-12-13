"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { ArrowLeft, Check, ChevronLeft, ChevronRight, Lock, Minus, Plus, Tag } from "lucide-react";
import { ContractBody } from "@/components/contract-body";
import { PriceTag } from "@/components/price-tag";
import { type Answers, type QuestionnaireForm, missingAnswer } from "@/lib/catalog";
import { buildContractVars, renderContract } from "@/lib/contract";
import { formatMoney } from "@/lib/money";
import { type QuoteDiscount, computeQuote, depositLabel } from "@/lib/pricing";
import { daysInMonth, formatDateKey, formatHhmm, pad, weekdayOfKey } from "@/lib/time";
import { cn } from "@/lib/utils";
import { createBooking, createOfferBooking, previewDiscount } from "./actions";
import { SignaturePad } from "./signature-pad";

export type WizardPackage = {
  id: string;
  slug: string;
  name: string;
  subtitle: string | null;
  description: string | null;
  /** Regular price */
  price: number;
  /** Promotional price when one is live right now */
  salePrice: number | null;
  saleLabel: string | null;
  durationMinutes: number;
  duration: string;
  durationLabel: string | null;
  depositType: "PERCENT" | "FIXED";
  depositValue: number;
  coverImage: string | null;
  highlights: string[];
  addOnIds: string[];
  questionnaireIds: string[];
  bookingMode: "INSTANT" | "APPROVAL";
  contractBody: string | null;
};
export type WizardService = {
  id: string;
  slug: string;
  name: string;
  tagline: string | null;
  description: string | null;
  coverImage: string | null;
  fromPrice: number | null;
  mode: "BOOKABLE" | "CONSULTATION_ONLY" | "QUOTE_ONLY";
  requests: { type: "quote" | "consultation" | "collaboration"; label: string }[];
  packages: WizardPackage[];
};
export type WizardOffer = {
  token: string;
  title: string;
  serviceName: string | null;
  price: number;
  durationMinutes: number;
  duration: string;
  durationLabel: string | null;
  depositType: "PERCENT" | "FIXED";
  depositValue: number;
  coverImage: string | null;
  clientName: string;
  clientEmail: string;
  contractBody: string | null;
};
export type WizardAddOn = {
  id: string;
  name: string;
  description: string | null;
  price: number;
  unitLabel: string | null;
  allowQuantity: boolean;
  maxQuantity: number;
};

type Slot = { time: string; startAt: string };
type Availability = { days: Record<string, Slot[]>; firstKey: string; lastKey: string; timezone: string };
type StepKey = "session" | "addons" | "datetime" | "details" | "agreement" | "pay";
type Applied = QuoteDiscount & { code: string };

type Props = {
  services?: WizardService[];
  offer?: WizardOffer;
  addOns: WizardAddOn[];
  questionnaires: QuestionnaireForm[];
  businessName: string;
  currency: string;
  timezone: string;
  tzLabel: string;
  today: string;
  paymentMode: "mock" | "stripe";
  initialServiceId?: string | null;
  initialPackageId?: string | null;
};

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const STEP_LABEL: Record<StepKey, string> = {
  session: "Session",
  addons: "Add-ons",
  datetime: "Date & time",
  details: "Details",
  agreement: "Agreement",
  pay: "Confirm",
};

/** What the wizard books: a package, or a custom offer shaped like one. */
type Bookable = {
  id: string;
  name: string;
  serviceName: string | null;
  price: number;
  regularPrice: number;
  saleLabel: string | null;
  durationMinutes: number;
  duration: string;
  durationLabel: string | null;
  depositType: "PERCENT" | "FIXED";
  depositValue: number;
  coverImage: string | null;
  addOnIds: string[];
  questionnaireIds: string[];
  bookingMode: "INSTANT" | "APPROVAL";
  contractBody: string | null;
};

export function BookingWizard(props: Props) {
  const { services = [], offer, addOns, currency, timezone, tzLabel, today } = props;
  const isOffer = !!offer;
  const fmt = (c: number) => formatMoney(c, currency);
  const topRef = useRef<HTMLDivElement>(null);
  const steps: StepKey[] = isOffer ? ["datetime", "details", "agreement", "pay"] : ["session", "addons", "datetime", "details", "agreement", "pay"];

  const initialService = services.find((s) => s.id === props.initialServiceId || s.packages.some((p) => p.id === props.initialPackageId)) ?? null;
  const [serviceId, setServiceId] = useState<string | null>(initialService?.id ?? null);
  const [packageId, setPackageId] = useState<string | null>(props.initialPackageId ?? null);
  const [step, setStep] = useState(props.initialPackageId ? 1 : 0);
  const current = steps[step];

  const service = services.find((s) => s.id === serviceId) ?? null;
  const pkg = service?.packages.find((p) => p.id === packageId) ?? null;
  const item: Bookable | null = useMemo(() => {
    if (offer)
      return {
        id: offer.token,
        name: offer.title,
        serviceName: offer.serviceName,
        price: offer.price,
        regularPrice: offer.price,
        saleLabel: null,
        durationMinutes: offer.durationMinutes,
        duration: offer.duration,
        durationLabel: offer.durationLabel,
        depositType: offer.depositType,
        depositValue: offer.depositValue,
        coverImage: offer.coverImage,
        addOnIds: [],
        questionnaireIds: [],
        bookingMode: "INSTANT",
        contractBody: offer.contractBody,
      };
    if (!pkg || !service) return null;
    return {
      ...pkg,
      name: `${service.name} — ${pkg.name}`,
      serviceName: service.name,
      price: pkg.salePrice ?? pkg.price,
      regularPrice: pkg.price,
      coverImage: pkg.coverImage ?? service.coverImage,
    };
  }, [offer, pkg, service]);

  const itemAddOns = useMemo(() => (item ? addOns.filter((a) => item.addOnIds.includes(a.id)) : []), [item, addOns]);
  const forms = useMemo(() => (item ? props.questionnaires.filter((q) => item.questionnaireIds.includes(q.id)) : []), [item, props.questionnaires]);

  const [qty, setQty] = useState<Record<string, number>>({});
  const selections = Object.entries(qty)
    .filter(([id]) => itemAddOns.some((a) => a.id === id))
    .map(([id, quantity]) => ({ id, quantity }));
  const [discount, setDiscount] = useState<Applied | null>(null);
  const quote = item ? computeQuote(item, itemAddOns, selections, discount) : null;

  const [month, setMonth] = useState(today.slice(0, 7));
  const [avail, setAvail] = useState<Availability | null>(null);
  const [loadingAvail, setLoadingAvail] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const [date, setDate] = useState<string | null>(null);
  const [slot, setSlot] = useState<Slot | null>(null);

  const [details, setDetails] = useState({ name: offer?.clientName ?? "", email: offer?.clientEmail ?? "", phone: "", location: "", notes: "" });
  const [answers, setAnswers] = useState<Answers>({});
  const [touched, setTouched] = useState(false);
  const [agreed, setAgreed] = useState(false);
  const [signedName, setSignedName] = useState("");
  const [signature, setSignature] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [submitting, startSubmit] = useTransition();

  const onDateStep = steps.indexOf("datetime") <= step;
  const availQuery = offer ? `offer=${offer.token}` : pkg ? `packageId=${pkg.id}` : null;
  useEffect(() => {
    if (!availQuery || !onDateStep) return;
    let cancelled = false;
    setLoadingAvail(true);
    fetch(`/api/availability?${availQuery}&month=${month}`, { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : Promise.reject(r)))
      .then((d: Availability) => !cancelled && setAvail(d))
      .catch(() => !cancelled && setAvail({ days: {}, firstKey: today, lastKey: today, timezone }))
      .finally(() => !cancelled && setLoadingAvail(false));
    return () => {
      cancelled = true;
    };
  }, [availQuery, month, onDateStep, reloadKey, today, timezone]);

  const goTo = (n: number) => {
    setError(null);
    setStep(n);
    requestAnimationFrame(() => topRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
  };

  const chooseService = (id: string | null) => {
    setServiceId(id);
    requestAnimationFrame(() => topRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
  };

  const choosePackage = (id: string) => {
    if (id !== packageId) {
      setPackageId(id);
      setSlot(null);
      setDate(null);
      setAvail(null);
      setDiscount(null);
      setAnswers({});
    }
    goTo(1);
  };

  const detailsValid = details.name.trim().length >= 2 && EMAIL_RE.test(details.email.trim()) && !missingAnswer(forms, answers);
  const canContinue: Record<StepKey, boolean> = {
    session: !!item,
    addons: true,
    datetime: !!slot,
    details: detailsValid,
    agreement: agreed && signedName.trim().length >= 2 && !!signature,
    pay: true,
  };

  const contractText = useMemo(() => {
    if (!item?.contractBody || !slot || !quote) return "";
    return renderContract(
      item.contractBody,
      buildContractVars({
        businessName: props.businessName,
        clientName: details.name.trim() || "—",
        clientEmail: details.email.trim().toLowerCase() || "—",
        serviceName: item.serviceName,
        packageName: item.name,
        durationMinutes: item.durationMinutes,
        durationLabel: item.durationLabel,
        startAt: new Date(slot.startAt),
        timezone,
        currency,
        location: details.location,
        lines: quote.lines,
        total: quote.total,
        deposit: quote.deposit,
        signedOn: new Date(),
      }),
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [item, slot, quote?.total, quote?.deposit, details, step]);

  const needsApproval = item?.bookingMode === "APPROVAL";
  const finalLabel = needsApproval ? "Send request" : quote && quote.deposit === 0 ? "Confirm booking" : `Pay ${quote ? fmt(quote.deposit) : ""} deposit`;

  const submit = () => {
    if (!item || !slot || !signature) return;
    setError(null);
    startSubmit(async () => {
      const common = {
        startAt: slot.startAt,
        client: { name: details.name.trim(), email: details.email.trim(), phone: details.phone.trim() || undefined },
        location: details.location.trim() || undefined,
        notes: details.notes.trim() || undefined,
        agreement: { agreed: true as const, signedName: signedName.trim(), signatureData: signature },
      };
      const res = offer
        ? await createOfferBooking({ token: offer.token, ...common })
        : await createBooking({ packageId: pkg!.id, addOns: selections, discountCode: discount?.code, answers, ...common });
      if (res.ok) {
        window.location.assign(res.url);
        return;
      }
      setError(res.error);
      if (res.code === "DISCOUNT") setDiscount(null);
      if (res.code === "SLOT_TAKEN") {
        setSlot(null);
        setReloadKey((k) => k + 1);
        setStep(steps.indexOf("datetime"));
      }
    });
  };

  const next = () => {
    if (current === "details") setTouched(true);
    if (!canContinue[current]) return;
    if (current === "pay") submit();
    else goTo(step + 1);
  };

  return (
    <div ref={topRef} className="container-x scroll-mt-20 pt-24 pb-36 md:pt-32 lg:pb-28">
      {/* Progress */}
      <div className="mb-10 md:mb-14">
        <p className="eyebrow">{isOffer ? "Your custom offer" : "Book a session"}</p>
        <div className="mt-5 hidden gap-2 md:grid" style={{ gridTemplateColumns: `repeat(${steps.length}, minmax(0, 1fr))` }}>
          {steps.map((key, i) => (
            <button key={key} type="button" disabled={i > step || submitting} onClick={() => goTo(i)} className="group text-left disabled:cursor-default">
              <span className={cn("block h-[3px] rounded-full transition-colors duration-500", i <= step ? "bg-primary" : "bg-hairline")} />
              <span className={cn("mt-2.5 block text-[13px] transition-colors", i === step ? "font-medium text-ink" : i < step ? "text-ink-2 group-hover:text-ink" : "text-faint")}>
                {key === "pay" ? (needsApproval ? "Send request" : "Confirm & pay") : STEP_LABEL[key]}
              </span>
            </button>
          ))}
        </div>
        <div className="mt-4 md:hidden">
          <p className="text-[13px] text-muted">
            Step {step + 1} of {steps.length} · <span className="text-ink">{STEP_LABEL[current]}</span>
          </p>
          <div className="mt-2 h-[3px] rounded-full bg-hairline">
            <div className="h-full rounded-full bg-primary transition-all duration-500" style={{ width: `${((step + 1) / steps.length) * 100}%` }} />
          </div>
        </div>
      </div>

      <div className="grid gap-12 lg:grid-cols-[minmax(0,1fr)_360px] lg:gap-16">
        <div key={`${current}-${serviceId ?? ""}`} className="animate-fade-up min-w-0">
          {error && (
            <div role="alert" className="mb-8 rounded-2xl bg-danger-soft px-5 py-4 text-[15px] text-danger">
              {error}
            </div>
          )}

          {/* ── Session: services, then that service's packages ── */}
          {current === "session" && !service && (
            <>
              <StepTitle title="Choose your session." lead="Start with the kind of session you have in mind." />
              <div className="grid gap-5 sm:grid-cols-2">
                {services.map((s) => (
                  <ServiceCard key={s.id} service={s} fmt={fmt} onChoose={() => chooseService(s.id)} />
                ))}
              </div>
            </>
          )}

          {current === "session" && service && (
            <>
              <button type="button" onClick={() => chooseService(null)} className="mb-6 flex items-center gap-1.5 text-[14px] text-muted hover:text-ink">
                <ArrowLeft className="h-4 w-4" /> All sessions
              </button>
              <StepTitle title={service.name} lead={service.description ?? service.tagline ?? undefined} />
              <div className="grid gap-4 md:grid-cols-3">
                {service.packages.map((p) => (
                  <PackageCard key={p.id} pkg={p} currency={currency} selected={p.id === packageId} onChoose={() => choosePackage(p.id)} />
                ))}
              </div>
              <RequestLinks service={service} />
            </>
          )}

          {/* ── Add-ons ── */}
          {current === "addons" && item && (
            <>
              <StepTitle title="Make it yours." lead={`Optional extras for your ${pkg?.name ?? "session"}. You can always add more later.`} />
              {itemAddOns.length === 0 ? (
                <p className="rounded-2xl bg-mist p-6 text-muted">There are no add-ons for this session — continue to choose your date.</p>
              ) : (
                <ul className="divide-y divide-hairline border-y border-hairline">
                  {itemAddOns.map((a) => {
                    const q = qty[a.id];
                    const on = q !== undefined;
                    return (
                      <li key={a.id} className="flex items-center gap-5 py-5">
                        <div className="min-w-0 flex-1">
                          <p className="font-medium">{a.name}</p>
                          {a.description && <p className="mt-0.5 text-[14px] text-muted">{a.description}</p>}
                          <p className="mt-1 text-[14px] text-ink-2">
                            {fmt(a.price)}
                            {a.unitLabel ? ` ${a.unitLabel}` : ""}
                          </p>
                        </div>
                        {on && a.allowQuantity && (
                          <div className="flex items-center gap-1 rounded-full bg-mist p-1">
                            <button
                              type="button"
                              aria-label={`Fewer ${a.name}`}
                              onClick={() => setQty((s) => (s[a.id] <= 1 ? omit(s, a.id) : { ...s, [a.id]: s[a.id] - 1 }))}
                              className="flex h-8 w-8 items-center justify-center rounded-full hover:bg-surface"
                            >
                              <Minus className="h-3.5 w-3.5" />
                            </button>
                            <span className="w-6 text-center text-[15px] tabular-nums">{q}</span>
                            <button
                              type="button"
                              aria-label={`More ${a.name}`}
                              disabled={q >= a.maxQuantity}
                              onClick={() => setQty((s) => ({ ...s, [a.id]: Math.min(a.maxQuantity, s[a.id] + 1) }))}
                              className="flex h-8 w-8 items-center justify-center rounded-full hover:bg-surface disabled:opacity-30"
                            >
                              <Plus className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        )}
                        <button
                          type="button"
                          onClick={() => setQty((s) => (on ? omit(s, a.id) : { ...s, [a.id]: 1 }))}
                          className={cn("btn btn-sm min-w-[5.5rem]", on ? "btn-primary" : "btn-outline")}
                          aria-pressed={on}
                        >
                          {on ? (
                            <>
                              <Check className="h-4 w-4" /> Added
                            </>
                          ) : (
                            "Add"
                          )}
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </>
          )}

          {/* ── Date & time ── */}
          {current === "datetime" && item && (
            <>
              <StepTitle title="Pick a date & time." lead={`${item.duration} session · times shown in ${tzLabel}.`} />
              <div className="grid gap-10 md:grid-cols-[minmax(0,1fr)_minmax(0,0.85fr)]">
                <Calendar
                  month={month}
                  today={today}
                  avail={avail}
                  loading={loadingAvail}
                  selected={date}
                  onSelect={(d) => {
                    setDate(d);
                    setSlot(null);
                  }}
                  onMonth={(m) => {
                    setMonth(m);
                    setDate(null);
                    setSlot(null);
                  }}
                />
                <div>
                  {!date ? (
                    <div className="flex h-full min-h-40 items-center justify-center rounded-3xl bg-mist p-8 text-center text-[15px] text-muted">
                      {loadingAvail ? "Checking availability…" : "Select a highlighted date to see available times."}
                    </div>
                  ) : (
                    <>
                      <p className="font-medium">{formatDateKey(date)}</p>
                      <div className="mt-4 grid grid-cols-[repeat(auto-fill,minmax(5.75rem,1fr))] gap-2">
                        {(avail?.days[date] ?? []).map((s) => (
                          <button
                            key={s.startAt}
                            type="button"
                            onClick={() => setSlot(s)}
                            className={cn(
                              "rounded-full border px-2 py-2.5 text-[14px] whitespace-nowrap tabular-nums transition-colors",
                              slot?.startAt === s.startAt ? "border-primary bg-primary text-on-primary" : "border-line hover:border-ink",
                            )}
                          >
                            {formatHhmm(s.time)}
                          </button>
                        ))}
                      </div>
                    </>
                  )}
                </div>
              </div>
            </>
          )}

          {/* ── Details & questionnaires ── */}
          {current === "details" && (
            <>
              <StepTitle title="A little about you." lead="So we can confirm your booking and get in touch to plan your session." />
              <div className="grid gap-5 sm:grid-cols-2">
                <Field label="Full name" error={touched && details.name.trim().length < 2 ? "Please enter your name" : undefined}>
                  <input className="field" autoComplete="name" value={details.name} onChange={(e) => setDetails({ ...details, name: e.target.value })} />
                </Field>
                <Field label="Email" error={touched && !EMAIL_RE.test(details.email.trim()) ? "Please enter a valid email" : undefined}>
                  <input className="field" type="email" autoComplete="email" value={details.email} onChange={(e) => setDetails({ ...details, email: e.target.value })} />
                </Field>
                <Field label="Phone" optional>
                  <input className="field" type="tel" autoComplete="tel" value={details.phone} onChange={(e) => setDetails({ ...details, phone: e.target.value })} />
                </Field>
                <Field label="Preferred location" optional>
                  <input className="field" placeholder="Studio, park, your venue…" value={details.location} onChange={(e) => setDetails({ ...details, location: e.target.value })} />
                </Field>
                <div className="sm:col-span-2">
                  <Field label="Anything else we should know?" optional>
                    <textarea className="field" rows={3} value={details.notes} onChange={(e) => setDetails({ ...details, notes: e.target.value })} />
                  </Field>
                </div>
              </div>

              {forms.map((f) => (
                <section key={f.id} className="mt-12 border-t border-hairline pt-10">
                  <h3 className="display text-3xl">{f.name}</h3>
                  {f.intro && <p className="mt-2 text-[15px] text-muted">{f.intro}</p>}
                  <div className="mt-6 grid gap-5">
                    {f.questions.map((q) => {
                      const value = answers[f.id]?.[q.id] ?? "";
                      const set = (v: string) => setAnswers((a) => ({ ...a, [f.id]: { ...a[f.id], [q.id]: v } }));
                      return (
                        <Field key={q.id} label={q.label} optional={!q.required} error={touched && q.required && !value.trim() ? "Please answer this question" : undefined}>
                          <QuestionInput type={q.type} options={q.options} value={value} onChange={set} />
                        </Field>
                      );
                    })}
                  </div>
                </section>
              ))}
            </>
          )}

          {/* ── Agreement ── */}
          {current === "agreement" && (
            <>
              <StepTitle title="Review & sign." lead="Please read the session agreement below, then sign to continue." />
              {contractText ? (
                <div className="max-h-[52vh] overflow-y-auto rounded-3xl border border-hairline bg-paper p-6 md:p-9">
                  <ContractBody text={contractText} />
                </div>
              ) : (
                <p className="rounded-2xl bg-mist p-6 text-muted">The studio will send the agreement separately.</p>
              )}
              <label className="mt-8 flex cursor-pointer items-start gap-3 text-[15px]">
                <input type="checkbox" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} className="mt-1 h-4 w-4 accent-primary" />
                <span>I have read and agree to the session agreement, including the deposit and cancellation terms.</span>
              </label>
              <div className="mt-8 grid gap-6 md:grid-cols-2">
                <Field label="Type your full legal name">
                  <input className="field font-serif text-xl" value={signedName} onChange={(e) => setSignedName(e.target.value)} placeholder={details.name} />
                </Field>
                <div>
                  <span className="field-label">Draw your signature</span>
                  <SignaturePad value={signature} onChange={setSignature} />
                </div>
              </div>
              <p className="mt-4 text-[12px] text-faint">
                Your signature, the date and time, and your IP address are recorded to create a legally binding electronic record.
              </p>
            </>
          )}

          {/* ── Review & pay / send request ── */}
          {current === "pay" && item && quote && slot && (
            <>
              <StepTitle
                title={needsApproval ? "Review & send request." : quote.deposit === 0 ? "Review & confirm." : "Confirm & pay deposit."}
                lead={
                  needsApproval
                    ? "This session is confirmed personally by the studio. Nothing is charged now — once your request is approved, you'll receive a link to pay the deposit."
                    : quote.deposit === 0
                      ? "No deposit is due — your session is confirmed as soon as you submit."
                      : "Your date is held while you complete payment."
                }
              />
              <dl className="divide-y divide-hairline rounded-3xl border border-hairline">
                <Row label="Session" value={`${item.name} · ${item.duration}`} onEdit={isOffer ? undefined : () => goTo(0)} />
                <Row label="Date & time" value={`${formatDateKey(date!)} · ${formatHhmm(slot.time)} ${tzLabel}`} onEdit={() => goTo(steps.indexOf("datetime"))} />
                {!isOffer && (
                  <Row
                    label="Add-ons"
                    value={quote.lines.length ? quote.lines.map((l) => (l.quantity > 1 ? `${l.name} × ${l.quantity}` : l.name)).join(", ") : "None"}
                    onEdit={() => goTo(1)}
                  />
                )}
                <Row label="Your details" value={`${details.name} · ${details.email}${details.phone ? ` · ${details.phone}` : ""}`} onEdit={() => goTo(steps.indexOf("details"))} />
                <Row label="Agreement" value={`Signed by ${signedName}`} onEdit={() => goTo(steps.indexOf("agreement"))} />
              </dl>

              {!isOffer && pkg && <DiscountField packageId={pkg.id} applied={discount} onApply={setDiscount} />}

              <div className="mt-8 rounded-3xl bg-mist p-6 md:p-8">
                {quote.discount > 0 && (
                  <div className="mb-2 flex justify-between text-[15px] text-ink-2">
                    <span>Discount · {quote.discountLabel}</span>
                    <span>−{fmt(quote.discount)}</span>
                  </div>
                )}
                <div className="flex justify-between text-[15px] text-ink-2">
                  <span>Total session price</span>
                  <span>{fmt(quote.total)}</span>
                </div>
                <div className="mt-2 flex justify-between text-[15px] text-ink-2">
                  <span>Balance due at session</span>
                  <span>{fmt(quote.balance)}</span>
                </div>
                <div className="mt-5 flex items-baseline justify-between border-t border-line pt-5">
                  <span className="font-medium">Due today</span>
                  <span className="text-3xl font-semibold tracking-tight">{fmt(needsApproval ? 0 : quote.deposit)}</span>
                </div>
                {needsApproval && quote.deposit > 0 && (
                  <p className="mt-2 text-right text-[13px] text-muted">Once your request is approved, a {fmt(quote.deposit)} deposit confirms your date.</p>
                )}
              </div>
              {!needsApproval && quote.deposit > 0 && (
                <p className="mt-5 flex items-center gap-2 text-[13px] text-muted">
                  <Lock className="h-3.5 w-3.5" />
                  {props.paymentMode === "stripe"
                    ? "You'll be redirected to Stripe's secure checkout."
                    : "Test mode — you'll be taken to a simulated checkout. No real payment is made."}
                </p>
              )}
            </>
          )}

          {/* Desktop nav */}
          <div className="mt-12 hidden items-center justify-between border-t border-hairline pt-8 lg:flex">
            {step > 0 ? (
              <button type="button" onClick={() => goTo(step - 1)} disabled={submitting} className="flex items-center gap-1 text-[15px] text-muted hover:text-ink">
                <ChevronLeft className="h-4 w-4" /> Back
              </button>
            ) : (
              <span />
            )}
            {(step > 0 || isOffer) && (
              <button type="button" onClick={next} disabled={!canContinue[current] || submitting} className="btn btn-primary btn-lg min-w-48">
                {current === "pay" ? (submitting ? (needsApproval ? "Sending…" : "One moment…") : finalLabel) : "Continue"}
              </button>
            )}
          </div>
        </div>

        {/* Summary */}
        <aside className="hidden lg:block">
          <div className="sticky top-28">
            <Summary item={item} quote={quote} date={date} slot={slot} fmt={fmt} tzLabel={tzLabel} needsApproval={needsApproval} />
          </div>
        </aside>
      </div>

      {/* Mobile bottom bar */}
      {(step > 0 || item) && (
        <div className="glass fixed inset-x-0 bottom-0 z-40 border-t border-hairline px-5 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] lg:hidden">
          <div className="flex items-center gap-4">
            {step > 0 && (
              <button type="button" onClick={() => goTo(step - 1)} disabled={submitting} className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-line" aria-label="Back">
                <ChevronLeft className="h-5 w-5" />
              </button>
            )}
            <div className="min-w-0 flex-1 text-[13px] leading-tight">
              {quote && item ? (
                <>
                  <p className="truncate text-muted">
                    {pkg?.name ?? item.name} · {fmt(quote.total)}
                  </p>
                  <p className="font-medium">{needsApproval ? "Request · no charge yet" : `Due today ${fmt(quote.deposit)}`}</p>
                </>
              ) : (
                <p className="text-muted">Choose a session</p>
              )}
            </div>
            {(step > 0 || isOffer) && (
              <button type="button" onClick={next} disabled={!canContinue[current] || submitting} className="btn btn-primary shrink-0">
                {current === "pay" ? (submitting ? "One moment…" : needsApproval ? "Send request" : quote?.deposit === 0 ? "Confirm" : "Pay deposit") : "Continue"}
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Pieces ──────────────────────────────────────────────────────────

function omit<T extends Record<string, unknown>>(obj: T, key: string): T {
  const copy = { ...obj };
  delete copy[key];
  return copy;
}

function ServiceCard({ service, fmt, onChoose }: { service: WizardService; fmt: (c: number) => string; onChoose: () => void }) {
  const bookable = service.mode === "BOOKABLE" && service.packages.length > 0;
  const request = service.requests[0];
  const inner = (
    <>
      <div className="img-zoom relative aspect-[4/3] overflow-hidden bg-mist">
        {service.coverImage && <Image src={service.coverImage} alt="" fill sizes="(min-width:1024px) 30vw, (min-width:640px) 45vw, 100vw" className="object-cover object-[50%_30%]" />}
      </div>
      <div className="flex flex-1 flex-col p-6">
        <h3 className="display text-[2rem] leading-tight">{service.name}</h3>
        {service.description && <p className="mt-2 line-clamp-3 text-[15px] text-muted">{service.description}</p>}
        <div className="mt-auto flex items-center justify-between gap-3 pt-5">
          <span className="text-[15px]">{bookable && service.fromPrice != null ? <>From <span className="font-semibold">{fmt(service.fromPrice)}</span></> : <span className="text-muted">Custom pricing</span>}</span>
          <span className="link-arrow text-[14px]">{bookable ? "View packages" : (request?.label ?? "Enquire")}</span>
        </div>
      </div>
    </>
  );
  const cls = "group flex flex-col overflow-hidden rounded-3xl border border-hairline bg-surface text-left transition-all duration-300 hover:border-line hover:shadow-[0_12px_40px_-12px_rgba(0,0,0,0.15)]";
  if (bookable)
    return (
      <button type="button" onClick={onChoose} className={cls}>
        {inner}
      </button>
    );
  return (
    <Link href={request ? `/request?type=${request.type}&service=${service.slug}` : "/contact"} className={cls}>
      {inner}
    </Link>
  );
}

function PackageCard({ pkg, currency, selected, onChoose }: { pkg: WizardPackage; currency: string; selected: boolean; onChoose: () => void }) {
  const cover = pkg.coverImage;
  return (
    <button
      type="button"
      onClick={onChoose}
      className={cn(
        "group flex flex-col overflow-hidden rounded-3xl border bg-surface text-left transition-all duration-300",
        selected ? "border-primary ring-1 ring-primary" : "border-hairline hover:border-line hover:shadow-[0_12px_40px_-12px_rgba(0,0,0,0.15)]",
      )}
    >
      {cover && (
        <div className="img-zoom relative aspect-[16/10] overflow-hidden bg-mist">
          <Image src={cover} alt="" fill sizes="(min-width:768px) 22vw, 100vw" className="object-cover object-[50%_30%]" />
        </div>
      )}
      <div className="flex flex-1 flex-col p-6">
        <div className="flex items-start justify-between gap-3">
          <span className="display text-[1.75rem] leading-tight">{pkg.name}</span>
          {selected && (
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary text-on-primary">
              <Check className="h-4 w-4" />
            </span>
          )}
        </div>
        <PriceTag price={pkg.price} salePrice={pkg.salePrice} saleLabel={pkg.saleLabel} currency={currency} className="mt-2" />
        <p className="mt-1 text-[14px] text-muted">{pkg.duration}</p>
        {pkg.subtitle && <p className="mt-3 text-[14px] text-ink-2">{pkg.subtitle}</p>}
        {pkg.highlights.length > 0 && (
          <ul className="mt-4 space-y-1.5 border-t border-hairline pt-4 text-[14px] text-ink-2">
            {pkg.highlights.map((h) => (
              <li key={h} className="flex gap-2.5">
                <span className="mt-[9px] h-px w-2.5 shrink-0 bg-gold" />
                {h}
              </li>
            ))}
          </ul>
        )}
        <div className="mt-auto pt-6">
          <span className={cn("btn btn-sm w-full", selected ? "btn-primary" : "btn-outline")}>{selected ? "Selected" : "Select"}</span>
        </div>
      </div>
    </button>
  );
}

function RequestLinks({ service }: { service: WizardService }) {
  if (!service.requests.length) return null;
  return (
    <div className="mt-10 rounded-3xl bg-mist p-6 md:p-8">
      <p className="font-medium">Looking for something different?</p>
      <div className="mt-3 flex flex-wrap gap-x-6 gap-y-2 text-[15px]">
        {service.requests.map((r) => (
          <Link key={r.type} href={`/request?type=${r.type}&service=${service.slug}`} className="link-arrow">
            {r.label}
          </Link>
        ))}
      </div>
    </div>
  );
}

function DiscountField({ packageId, applied, onApply }: { packageId: string; applied: Applied | null; onApply: (d: Applied | null) => void }) {
  const [code, setCode] = useState("");
  const [open, setOpen] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [pending, start] = useTransition();
  if (applied)
    return (
      <div className="mt-6 flex items-center justify-between gap-4 rounded-2xl border border-hairline px-5 py-3.5 text-[15px]">
        <span className="flex items-center gap-2">
          <Tag className="h-4 w-4 text-gold" /> {applied.label}
        </span>
        <button type="button" onClick={() => onApply(null)} className="text-[14px] text-muted hover:text-ink">
          Remove
        </button>
      </div>
    );
  if (!open)
    return (
      <button type="button" onClick={() => setOpen(true)} className="mt-6 text-[14px] text-muted underline-offset-4 hover:text-ink hover:underline">
        Have a promo code?
      </button>
    );
  const apply = () =>
    start(async () => {
      setMsg(null);
      const res = await previewDiscount(packageId, code);
      if (res.ok) onApply({ type: res.type, value: res.value, label: res.label, code: code.trim().toUpperCase() });
      else setMsg(res.error);
    });
  return (
    <div className="mt-6">
      <div className="flex gap-2">
        <input
          className="field max-w-60 uppercase"
          placeholder="Promo code"
          value={code}
          onChange={(e) => setCode(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && code.trim() && !pending) {
              e.preventDefault();
              apply();
            }
          }}
          aria-label="Promo code"
        />
        <button type="button" className="btn btn-outline" disabled={!code.trim() || pending} onClick={apply}>
          {pending ? "Checking…" : "Apply"}
        </button>
      </div>
      {msg && <p className="mt-2 text-[13px] text-danger">{msg}</p>}
    </div>
  );
}

function QuestionInput({ type, options, value, onChange }: { type: string; options?: string[]; value: string; onChange: (v: string) => void }) {
  if (type === "long") return <textarea className="field" rows={3} value={value} onChange={(e) => onChange(e.target.value)} />;
  if (type === "date") return <input className="field" type="date" value={value} onChange={(e) => onChange(e.target.value)} />;
  if (type === "choice" || type === "yesno") {
    const opts = type === "yesno" ? ["Yes", "No"] : (options ?? []);
    return (
      <span className="mt-1 flex flex-wrap gap-2">
        {opts.map((o) => (
          <button
            key={o}
            type="button"
            onClick={() => onChange(value === o ? "" : o)}
            className={cn("rounded-full border px-4 py-2 text-[14px] transition-colors", value === o ? "border-primary bg-primary text-on-primary" : "border-line hover:border-ink")}
            aria-pressed={value === o}
          >
            {o}
          </button>
        ))}
      </span>
    );
  }
  return <input className="field" value={value} onChange={(e) => onChange(e.target.value)} />;
}

function StepTitle({ title, lead }: { title: string; lead?: string }) {
  return (
    <div className="mb-10">
      <h2 className="display text-5xl md:text-6xl">{title}</h2>
      {lead && <p className="mt-3 max-w-2xl text-lg text-muted">{lead}</p>}
    </div>
  );
}

function Field({ label, optional, error, children }: { label: string; optional?: boolean; error?: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="field-label">
        {label} {optional && <span className="font-normal text-faint">(optional)</span>}
      </span>
      {children}
      {error && <span className="mt-1.5 block text-[13px] text-danger">{error}</span>}
    </label>
  );
}

function Row({ label, value, onEdit }: { label: string; value: string; onEdit?: () => void }) {
  return (
    <div className="flex items-start gap-4 px-6 py-4">
      <dt className="w-28 shrink-0 text-[14px] text-muted">{label}</dt>
      <dd className="min-w-0 flex-1 text-[15px] break-words">{value}</dd>
      {onEdit && (
        <button type="button" onClick={onEdit} className="shrink-0 text-[14px] text-muted underline-offset-4 hover:text-ink hover:underline">
          Edit
        </button>
      )}
    </div>
  );
}

function Summary({
  item,
  quote,
  date,
  slot,
  fmt,
  tzLabel,
  needsApproval,
}: {
  item: Bookable | null;
  quote: ReturnType<typeof computeQuote> | null;
  date: string | null;
  slot: Slot | null;
  fmt: (c: number) => string;
  tzLabel: string;
  needsApproval: boolean;
}) {
  if (!item || !quote) {
    return <div className="rounded-3xl bg-mist p-8 text-center text-[15px] text-muted">Your booking summary will appear here.</div>;
  }
  return (
    <div className="overflow-hidden rounded-3xl bg-mist">
      {item.coverImage && (
        <div className="relative aspect-[16/10]">
          <Image src={item.coverImage} alt="" fill sizes="360px" className="object-cover object-[50%_30%]" />
        </div>
      )}
      <div className="p-7">
        {item.serviceName && <p className="eyebrow">{item.serviceName}</p>}
        <p className="display mt-1 text-3xl">{item.serviceName ? item.name.replace(`${item.serviceName} — `, "") : item.name}</p>
        <p className="mt-1 text-[14px] text-muted">{item.duration}</p>
        {date && (
          <p className="mt-4 text-[14px] text-ink-2">
            {formatDateKey(date, "medium")}
            {slot ? ` · ${formatHhmm(slot.time)} ${tzLabel}` : ""}
          </p>
        )}
        <div className="mt-6 space-y-2.5 border-t border-line pt-5 text-[14px]">
          <div className="flex justify-between gap-3">
            <span className="text-ink-2">Session</span>
            <span>
              {item.price !== item.regularPrice && <span className="mr-2 text-muted line-through">{fmt(item.regularPrice)}</span>}
              {fmt(quote.packagePrice)}
            </span>
          </div>
          {quote.lines.map((l) => (
            <div key={l.addOnId} className="flex justify-between gap-3">
              <span className="text-ink-2">
                {l.name}
                {l.quantity > 1 ? ` × ${l.quantity}` : ""}
              </span>
              <span>{fmt(l.total)}</span>
            </div>
          ))}
          {quote.discount > 0 && (
            <div className="flex justify-between gap-3 text-gold">
              <span>{quote.discountLabel}</span>
              <span>−{fmt(quote.discount)}</span>
            </div>
          )}
          <div className="flex justify-between border-t border-line pt-3 font-medium">
            <span>Total</span>
            <span>{fmt(quote.total)}</span>
          </div>
        </div>
        <div className="mt-5 rounded-2xl bg-surface p-4">
          <div className="flex items-baseline justify-between">
            <span className="text-[14px]">{needsApproval ? "Due once approved" : "Due today"}</span>
            <span className="text-xl font-semibold">{fmt(quote.deposit)}</span>
          </div>
          <p className="mt-1 text-[12px] text-muted">
            {quote.deposit > 0 ? `${depositLabel(item, fmt)} · balance ${fmt(quote.balance)} at your session` : "No deposit required"}
          </p>
        </div>
      </div>
    </div>
  );
}

function Calendar({
  month,
  today,
  avail,
  loading,
  selected,
  onSelect,
  onMonth,
}: {
  month: string;
  today: string;
  avail: Availability | null;
  loading: boolean;
  selected: string | null;
  onSelect: (d: string) => void;
  onMonth: (m: string) => void;
}) {
  const [y, m] = month.split("-").map(Number);
  const first = `${month}-01`;
  const lead = weekdayOfKey(first);
  const count = daysInMonth(y, m);
  const shift = (delta: number) => {
    const d = new Date(Date.UTC(y, m - 1 + delta, 1));
    onMonth(`${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}`);
  };
  const canPrev = month > today.slice(0, 7);
  const canNext = !avail || month < avail.lastKey.slice(0, 7);
  const label = new Intl.DateTimeFormat("en-US", { month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(Date.UTC(y, m - 1, 1)));
  const openDays = avail ? Object.keys(avail.days).length : 0;

  return (
    <div>
      <div className="mb-5 flex items-center justify-between">
        <p className="text-lg font-medium">{label}</p>
        <div className="flex gap-1">
          <button type="button" onClick={() => shift(-1)} disabled={!canPrev} className="flex h-9 w-9 items-center justify-center rounded-full hover:bg-mist disabled:opacity-25" aria-label="Previous month">
            <ChevronLeft className="h-5 w-5" />
          </button>
          <button type="button" onClick={() => shift(1)} disabled={!canNext} className="flex h-9 w-9 items-center justify-center rounded-full hover:bg-mist disabled:opacity-25" aria-label="Next month">
            <ChevronRight className="h-5 w-5" />
          </button>
        </div>
      </div>
      <div className="grid grid-cols-7 text-center text-[12px] font-medium text-faint">
        {["S", "M", "T", "W", "T", "F", "S"].map((d, i) => (
          <span key={i} className="pb-2">
            {d}
          </span>
        ))}
      </div>
      <div className={cn("grid grid-cols-7 gap-y-1 text-center transition-opacity", loading && "opacity-40")}>
        {Array.from({ length: lead }).map((_, i) => (
          <span key={`b${i}`} />
        ))}
        {Array.from({ length: count }).map((_, i) => {
          const key = `${month}-${pad(i + 1)}`;
          const open = !!avail?.days[key];
          const isSel = selected === key;
          return (
            <div key={key} className="flex justify-center">
              <button
                type="button"
                disabled={!open}
                onClick={() => onSelect(key)}
                className={cn(
                  "relative flex aspect-square w-full max-w-11 items-center justify-center rounded-full text-[15px] tabular-nums transition-colors",
                  isSel ? "bg-primary font-semibold text-on-primary" : open ? "font-semibold text-ink hover:bg-mist" : "text-line",
                )}
                aria-label={`${formatDateKey(key)}${open ? "" : " — unavailable"}`}
                aria-pressed={isSel}
              >
                {i + 1}
                {key === today && <span className={cn("absolute bottom-1.5 h-1 w-1 rounded-full", isSel ? "bg-on-primary" : "bg-gold")} />}
              </button>
            </div>
          );
        })}
      </div>
      {!loading && avail && openDays === 0 && (
        <p className="mt-5 text-[14px] text-muted">
          No openings this month.{" "}
          {canNext && (
            <button type="button" onClick={() => shift(1)} className="text-ink underline underline-offset-4">
              See next month
            </button>
          )}
        </p>
      )}
    </div>
  );
}
