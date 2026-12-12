"use client";

import Image from "next/image";
import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { Check, ChevronLeft, ChevronRight, Lock, Minus, Plus } from "lucide-react";
import { ContractBody } from "@/components/contract-body";
import { buildContractVars, renderContract } from "@/lib/contract";
import { formatMoney } from "@/lib/money";
import { computeQuote, depositLabel } from "@/lib/pricing";
import { daysInMonth, formatDateKey, formatDuration, formatHhmm, pad, weekdayOfKey } from "@/lib/time";
import { cn } from "@/lib/utils";
import { createBooking } from "./actions";
import { SignaturePad } from "./signature-pad";

export type WizardPackage = {
  id: string;
  slug: string;
  name: string;
  subtitle: string | null;
  price: number;
  durationMinutes: number;
  depositType: "PERCENT" | "FIXED";
  depositValue: number;
  coverImage: string | null;
  addOnIds: string[];
};
export type WizardCategory = { id: string; slug: string; name: string; tagline: string | null; packages: WizardPackage[] };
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

type Props = {
  categories: WizardCategory[];
  addOns: WizardAddOn[];
  businessName: string;
  currency: string;
  timezone: string;
  tzLabel: string;
  today: string;
  contractBody: string | null;
  paymentMode: "mock" | "stripe";
  initialPackageId: string | null;
};

const STEPS = ["Session", "Add-ons", "Date & time", "Details", "Agreement", "Pay deposit"] as const;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function BookingWizard(props: Props) {
  const { categories, addOns, currency, timezone, tzLabel, today } = props;
  const fmt = (c: number) => formatMoney(c, currency);
  const packages = useMemo(() => categories.flatMap((c) => c.packages), [categories]);
  const topRef = useRef<HTMLDivElement>(null);

  const [step, setStep] = useState(props.initialPackageId ? 1 : 0);
  const [packageId, setPackageId] = useState<string | null>(props.initialPackageId);
  const pkg = packages.find((p) => p.id === packageId) ?? null;
  const pkgAddOns = useMemo(() => (pkg ? addOns.filter((a) => pkg.addOnIds.includes(a.id)) : []), [pkg, addOns]);

  const [qty, setQty] = useState<Record<string, number>>({});
  const selections = Object.entries(qty)
    .filter(([id]) => pkgAddOns.some((a) => a.id === id))
    .map(([id, quantity]) => ({ id, quantity }));
  const quote = pkg ? computeQuote(pkg, pkgAddOns, selections) : null;

  const [month, setMonth] = useState(today.slice(0, 7));
  const [avail, setAvail] = useState<Availability | null>(null);
  const [loadingAvail, setLoadingAvail] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const [date, setDate] = useState<string | null>(null);
  const [slot, setSlot] = useState<Slot | null>(null);

  const [details, setDetails] = useState({ name: "", email: "", phone: "", location: "", notes: "" });
  const [touched, setTouched] = useState(false);
  const [agreed, setAgreed] = useState(false);
  const [signedName, setSignedName] = useState("");
  const [signature, setSignature] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [submitting, startSubmit] = useTransition();

  const onDateStep = step >= 2;
  useEffect(() => {
    if (!pkg || !onDateStep) return;
    let cancelled = false;
    setLoadingAvail(true);
    fetch(`/api/availability?packageId=${pkg.id}&month=${month}`, { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : Promise.reject(r)))
      .then((d: Availability) => !cancelled && setAvail(d))
      .catch(() => !cancelled && setAvail({ days: {}, firstKey: today, lastKey: today, timezone }))
      .finally(() => !cancelled && setLoadingAvail(false));
    return () => {
      cancelled = true;
    };
  }, [pkg, month, onDateStep, reloadKey, today, timezone]);

  const goTo = (n: number) => {
    setError(null);
    setStep(n);
    requestAnimationFrame(() => topRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
  };

  const choosePackage = (id: string) => {
    if (id !== packageId) {
      setPackageId(id);
      setSlot(null);
      setDate(null);
      setAvail(null);
    }
    goTo(1);
  };

  const detailsValid = details.name.trim().length >= 2 && EMAIL_RE.test(details.email.trim());
  const canContinue = [!!pkg, true, !!slot, detailsValid, agreed && signedName.trim().length >= 2 && !!signature, true][step];

  const contractText = useMemo(() => {
    if (!props.contractBody || !pkg || !slot || !quote) return "";
    return renderContract(
      props.contractBody,
      buildContractVars({
        businessName: props.businessName,
        clientName: details.name.trim() || "—",
        clientEmail: details.email.trim().toLowerCase() || "—",
        packageName: pkg.name,
        durationMinutes: pkg.durationMinutes,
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
  }, [props.contractBody, pkg, slot, quote?.total, quote?.deposit, details, step]);

  const submit = () => {
    if (!pkg || !slot || !signature) return;
    setError(null);
    startSubmit(async () => {
      const res = await createBooking({
        packageId: pkg.id,
        addOns: selections,
        startAt: slot.startAt,
        client: { name: details.name.trim(), email: details.email.trim(), phone: details.phone.trim() || undefined },
        location: details.location.trim() || undefined,
        notes: details.notes.trim() || undefined,
        agreement: { agreed: true, signedName: signedName.trim(), signatureData: signature },
      });
      if (res.ok) {
        window.location.assign(res.url);
        return;
      }
      setError(res.error);
      if (res.code === "SLOT_TAKEN") {
        setSlot(null);
        setReloadKey((k) => k + 1);
        setStep(2);
      }
    });
  };

  const next = () => {
    if (step === 3) setTouched(true);
    if (!canContinue) return;
    if (step === 5) submit();
    else goTo(step + 1);
  };

  return (
    <div ref={topRef} className="container-x scroll-mt-20 pt-24 pb-36 md:pt-32 lg:pb-28">
      {/* Progress */}
      <div className="mb-10 md:mb-14">
        <p className="eyebrow">Book a session</p>
        <div className="mt-5 hidden gap-2 md:grid md:grid-cols-6">
          {STEPS.map((label, i) => (
            <button
              key={label}
              type="button"
              disabled={i > step || submitting}
              onClick={() => goTo(i)}
              className="group text-left disabled:cursor-default"
            >
              <span className={cn("block h-[3px] rounded-full transition-colors duration-500", i <= step ? "bg-ink" : "bg-hairline")} />
              <span className={cn("mt-2.5 block text-[13px] transition-colors", i === step ? "font-medium text-ink" : i < step ? "text-ink-2 group-hover:text-ink" : "text-faint")}>
                {label}
              </span>
            </button>
          ))}
        </div>
        <div className="mt-4 md:hidden">
          <p className="text-[13px] text-muted">
            Step {step + 1} of {STEPS.length} · <span className="text-ink">{STEPS[step]}</span>
          </p>
          <div className="mt-2 h-[3px] rounded-full bg-hairline">
            <div className="h-full rounded-full bg-ink transition-all duration-500" style={{ width: `${((step + 1) / STEPS.length) * 100}%` }} />
          </div>
        </div>
      </div>

      <div className="grid gap-12 lg:grid-cols-[minmax(0,1fr)_360px] lg:gap-16">
        <div key={step} className="animate-fade-up min-w-0">
          {error && (
            <div role="alert" className="mb-8 rounded-2xl bg-danger-soft px-5 py-4 text-[15px] text-danger">
              {error}
            </div>
          )}

          {/* ── Step 1: Session ── */}
          {step === 0 && (
            <>
              <StepTitle title="Choose your session." lead="Every session includes guidance, professional retouching and a private online gallery." />
              <div className="space-y-14">
                {categories.map((cat) => (
                  <section key={cat.id} id={`cat-${cat.slug}`} className="scroll-mt-28">
                    <div className="mb-5 flex items-baseline justify-between gap-4 border-b border-hairline pb-3">
                      <h3 className="display text-3xl">{cat.name}</h3>
                      <p className="hidden text-[14px] text-muted sm:block">{cat.tagline}</p>
                    </div>
                    <div className="grid gap-4 sm:grid-cols-2">
                      {cat.packages.map((p) => {
                        const selected = p.id === packageId;
                        return (
                          <button
                            key={p.id}
                            type="button"
                            onClick={() => choosePackage(p.id)}
                            className={cn(
                              "group overflow-hidden rounded-3xl border bg-white text-left transition-all duration-300",
                              selected ? "border-ink ring-1 ring-ink" : "border-hairline hover:border-line hover:shadow-[0_12px_40px_-12px_rgba(0,0,0,0.15)]",
                            )}
                          >
                            <div className="img-zoom relative aspect-[16/10] overflow-hidden bg-mist">
                              {p.coverImage && <Image src={p.coverImage} alt="" fill sizes="(min-width:640px) 30vw, 100vw" className="object-cover object-[50%_30%]" />}
                              {selected && (
                                <span className="absolute top-3 right-3 flex h-8 w-8 items-center justify-center rounded-full bg-ink text-white">
                                  <Check className="h-4 w-4" />
                                </span>
                              )}
                            </div>
                            <div className="p-5">
                              <div className="flex items-baseline justify-between gap-3">
                                <span className="display text-[1.75rem] leading-tight">{p.name}</span>
                                <span className="font-semibold">{fmt(p.price)}</span>
                              </div>
                              <p className="mt-1 text-[14px] text-muted">
                                {p.subtitle} · {formatDuration(p.durationMinutes)}
                              </p>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </section>
                ))}
              </div>
            </>
          )}

          {/* ── Step 2: Add-ons ── */}
          {step === 1 && pkg && (
            <>
              <StepTitle title="Make it yours." lead={`Optional extras for ${pkg.name}. You can always add more later.`} />
              {pkgAddOns.length === 0 ? (
                <p className="rounded-2xl bg-mist p-6 text-muted">There are no add-ons for this session — continue to choose your date.</p>
              ) : (
                <ul className="divide-y divide-hairline border-y border-hairline">
                  {pkgAddOns.map((a) => {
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
                              className="flex h-8 w-8 items-center justify-center rounded-full hover:bg-white"
                            >
                              <Minus className="h-3.5 w-3.5" />
                            </button>
                            <span className="w-6 text-center text-[15px] tabular-nums">{q}</span>
                            <button
                              type="button"
                              aria-label={`More ${a.name}`}
                              disabled={q >= a.maxQuantity}
                              onClick={() => setQty((s) => ({ ...s, [a.id]: Math.min(a.maxQuantity, s[a.id] + 1) }))}
                              className="flex h-8 w-8 items-center justify-center rounded-full hover:bg-white disabled:opacity-30"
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

          {/* ── Step 3: Date & time ── */}
          {step === 2 && pkg && (
            <>
              <StepTitle title="Pick a date & time." lead={`${formatDuration(pkg.durationMinutes)} session · times shown in ${tzLabel}.`} />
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
                              slot?.startAt === s.startAt ? "border-ink bg-ink text-white" : "border-line hover:border-ink",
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

          {/* ── Step 4: Details ── */}
          {step === 3 && (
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
                  <input
                    className="field"
                    placeholder="Studio, beach, your home…"
                    value={details.location}
                    onChange={(e) => setDetails({ ...details, location: e.target.value })}
                  />
                </Field>
                <div className="sm:col-span-2">
                  <Field label="Anything we should know?" optional>
                    <textarea
                      className="field"
                      rows={4}
                      placeholder="The occasion, the mood you're after, who's coming…"
                      value={details.notes}
                      onChange={(e) => setDetails({ ...details, notes: e.target.value })}
                    />
                  </Field>
                </div>
              </div>
            </>
          )}

          {/* ── Step 5: Agreement ── */}
          {step === 4 && (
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
                <input type="checkbox" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} className="mt-1 h-4 w-4 accent-ink" />
                <span>I have read and agree to the session agreement, including the non-refundable deposit and cancellation terms.</span>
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

          {/* ── Step 6: Review & pay ── */}
          {step === 5 && pkg && quote && slot && (
            <>
              <StepTitle title="Confirm & pay deposit." lead="Your date is held while you complete payment." />
              <dl className="divide-y divide-hairline rounded-3xl border border-hairline">
                <Row label="Session" value={`${pkg.name} · ${formatDuration(pkg.durationMinutes)}`} onEdit={() => goTo(0)} />
                <Row label="Date & time" value={`${formatDateKey(date!)} · ${formatHhmm(slot.time)} ${tzLabel}`} onEdit={() => goTo(2)} />
                <Row label="Add-ons" value={quote.lines.length ? quote.lines.map((l) => (l.quantity > 1 ? `${l.name} × ${l.quantity}` : l.name)).join(", ") : "None"} onEdit={() => goTo(1)} />
                <Row label="Your details" value={`${details.name} · ${details.email}${details.phone ? ` · ${details.phone}` : ""}`} onEdit={() => goTo(3)} />
                <Row label="Agreement" value={`Signed by ${signedName}`} onEdit={() => goTo(4)} />
              </dl>
              <div className="mt-8 rounded-3xl bg-mist p-6 md:p-8">
                <div className="flex justify-between text-[15px] text-ink-2">
                  <span>Total session price</span>
                  <span>{fmt(quote.total)}</span>
                </div>
                <div className="mt-2 flex justify-between text-[15px] text-ink-2">
                  <span>Balance due at session</span>
                  <span>{fmt(quote.balance)}</span>
                </div>
                <div className="mt-5 flex items-baseline justify-between border-t border-line pt-5">
                  <span className="font-medium">Deposit due today</span>
                  <span className="text-3xl font-semibold tracking-tight">{fmt(quote.deposit)}</span>
                </div>
              </div>
              <p className="mt-5 flex items-center gap-2 text-[13px] text-muted">
                <Lock className="h-3.5 w-3.5" />
                {props.paymentMode === "stripe"
                  ? "You'll be redirected to Stripe's secure checkout."
                  : "Test mode — you'll be taken to a simulated checkout. No real payment is made."}
              </p>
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
            {step > 0 && (
              <button type="button" onClick={next} disabled={!canContinue || submitting} className="btn btn-primary btn-lg min-w-48">
                {step === 5 ? (submitting ? "Redirecting to payment…" : `Pay ${quote ? fmt(quote.deposit) : ""} deposit`) : "Continue"}
              </button>
            )}
          </div>
        </div>

        {/* Summary */}
        <aside className="hidden lg:block">
          <div className="sticky top-28">
            <Summary pkg={pkg} quote={quote} date={date} slot={slot} fmt={fmt} tzLabel={tzLabel} />
          </div>
        </aside>
      </div>

      {/* Mobile bottom bar */}
      {(step > 0 || pkg) && (
        <div className="glass fixed inset-x-0 bottom-0 z-40 border-t border-black/[0.06] px-5 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] lg:hidden">
          <div className="flex items-center gap-4">
            {step > 0 && (
              <button type="button" onClick={() => goTo(step - 1)} disabled={submitting} className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-line" aria-label="Back">
                <ChevronLeft className="h-5 w-5" />
              </button>
            )}
            <div className="min-w-0 flex-1 text-[13px] leading-tight">
              {quote ? (
                <>
                  <p className="truncate text-muted">{pkg?.name} · {fmt(quote.total)}</p>
                  <p className="font-medium">Deposit {fmt(quote.deposit)}</p>
                </>
              ) : (
                <p className="text-muted">Choose a session</p>
              )}
            </div>
            {step > 0 && (
              <button type="button" onClick={next} disabled={!canContinue || submitting} className="btn btn-primary shrink-0">
                {step === 5 ? (submitting ? "Redirecting…" : "Pay deposit") : "Continue"}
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

function StepTitle({ title, lead }: { title: string; lead?: string }) {
  return (
    <div className="mb-10">
      <h2 className="display text-5xl md:text-6xl">{title}</h2>
      {lead && <p className="mt-3 text-lg text-muted">{lead}</p>}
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

function Row({ label, value, onEdit }: { label: string; value: string; onEdit: () => void }) {
  return (
    <div className="flex items-start gap-4 px-6 py-4">
      <dt className="w-28 shrink-0 text-[14px] text-muted">{label}</dt>
      <dd className="min-w-0 flex-1 text-[15px] break-words">{value}</dd>
      <button type="button" onClick={onEdit} className="shrink-0 text-[14px] text-muted underline-offset-4 hover:text-ink hover:underline">
        Edit
      </button>
    </div>
  );
}

function Summary({
  pkg,
  quote,
  date,
  slot,
  fmt,
  tzLabel,
}: {
  pkg: WizardPackage | null;
  quote: ReturnType<typeof computeQuote> | null;
  date: string | null;
  slot: Slot | null;
  fmt: (c: number) => string;
  tzLabel: string;
}) {
  if (!pkg || !quote) {
    return (
      <div className="rounded-3xl bg-mist p-8 text-center text-[15px] text-muted">
        Your booking summary will appear here.
      </div>
    );
  }
  return (
    <div className="overflow-hidden rounded-3xl bg-mist">
      {pkg.coverImage && (
        <div className="relative aspect-[16/10]">
          <Image src={pkg.coverImage} alt="" fill sizes="360px" className="object-cover object-[50%_30%]" />
        </div>
      )}
      <div className="p-7">
        <p className="display text-3xl">{pkg.name}</p>
        <p className="mt-1 text-[14px] text-muted">{formatDuration(pkg.durationMinutes)}</p>
        {date && (
          <p className="mt-4 text-[14px] text-ink-2">
            {formatDateKey(date, "medium")}
            {slot ? ` · ${formatHhmm(slot.time)} ${tzLabel}` : ""}
          </p>
        )}
        <div className="mt-6 space-y-2.5 border-t border-line pt-5 text-[14px]">
          <div className="flex justify-between">
            <span className="text-ink-2">{pkg.name}</span>
            <span>{fmt(quote.packagePrice)}</span>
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
          <div className="flex justify-between border-t border-line pt-3 font-medium">
            <span>Total</span>
            <span>{fmt(quote.total)}</span>
          </div>
        </div>
        <div className="mt-5 rounded-2xl bg-white p-4">
          <div className="flex items-baseline justify-between">
            <span className="text-[14px]">Due today</span>
            <span className="text-xl font-semibold">{fmt(quote.deposit)}</span>
          </div>
          <p className="mt-1 text-[12px] text-muted">
            {depositLabel(pkg, fmt)} · balance {fmt(quote.balance)} at your session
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
          <span key={i} className="pb-2">{d}</span>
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
                  isSel ? "bg-ink font-semibold text-white" : open ? "font-semibold text-ink hover:bg-mist" : "text-line",
                )}
                aria-label={`${formatDateKey(key)}${open ? "" : " — unavailable"}`}
                aria-pressed={isSel}
              >
                {i + 1}
                {key === today && <span className={cn("absolute bottom-1.5 h-1 w-1 rounded-full", isSel ? "bg-white" : "bg-gold")} />}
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
