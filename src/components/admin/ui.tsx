import Link from "next/link";
import { cn } from "@/lib/utils";

export function PageHeader({
  title,
  description,
  actions,
  back,
}: {
  title: React.ReactNode;
  description?: React.ReactNode;
  actions?: React.ReactNode;
  back?: { href: string; label: string };
}) {
  return (
    <div className="mb-8 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
      <div className="min-w-0">
        {back && (
          <Link href={back.href} className="mb-3 inline-block text-[13px] text-muted hover:text-ink">
            ← {back.label}
          </Link>
        )}
        <h1 className="display text-4xl md:text-5xl">{title}</h1>
        {description && <p className="mt-2 text-[15px] text-muted">{description}</p>}
      </div>
      {actions && <div className="flex shrink-0 flex-wrap items-center gap-3">{actions}</div>}
    </div>
  );
}

export function Card({ title, action, className, children, padded = true }: { title?: React.ReactNode; action?: React.ReactNode; className?: string; children: React.ReactNode; padded?: boolean }) {
  return (
    <section className={cn("rounded-2xl bg-white shadow-[0_1px_2px_rgba(0,0,0,0.04)] ring-1 ring-black/[0.04]", className)}>
      {(title || action) && (
        <div className="flex items-center justify-between gap-4 border-b border-hairline px-6 py-4">
          {title && <h2 className="text-[15px] font-semibold tracking-tight">{title}</h2>}
          {action}
        </div>
      )}
      <div className={padded ? "p-6" : undefined}>{children}</div>
    </section>
  );
}

const TONES = {
  neutral: "bg-mist text-ink-2",
  success: "bg-success-soft text-success",
  warning: "bg-warning-soft text-warning",
  danger: "bg-danger-soft text-danger",
  ink: "bg-ink text-white",
  gold: "bg-gold-soft text-gold",
} as const;

export function Badge({ tone = "neutral", children }: { tone?: keyof typeof TONES; children: React.ReactNode }) {
  return <span className={cn("inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[12px] font-medium whitespace-nowrap", TONES[tone])}>{children}</span>;
}

const EMAIL_STATUS: Record<string, { label: string; tone: keyof typeof TONES }> = {
  SENT: { label: "Sent", tone: "success" },
  LOGGED: { label: "Not sent", tone: "neutral" },
  FAILED: { label: "Failed", tone: "danger" },
  QUEUED: { label: "Queued", tone: "warning" },
};

export function EmailStatusBadge({ status }: { status: string }) {
  const s = EMAIL_STATUS[status] ?? { label: status.toLowerCase(), tone: "neutral" as const };
  return <Badge tone={s.tone}>{s.label}</Badge>;
}

const BOOKING_STATUS: Record<string, { label: string; tone: keyof typeof TONES }> = {
  REQUESTED: { label: "Awaiting approval", tone: "gold" },
  PENDING_PAYMENT: { label: "Awaiting deposit", tone: "warning" },
  CONFIRMED: { label: "Confirmed", tone: "success" },
  COMPLETED: { label: "Completed", tone: "neutral" },
  CANCELLED: { label: "Cancelled", tone: "danger" },
  DECLINED: { label: "Declined", tone: "neutral" },
};

export function BookingStatusBadge({ status, expired }: { status: string; expired?: boolean }) {
  if (status === "PENDING_PAYMENT" && expired) return <Badge tone="neutral">Hold expired</Badge>;
  const s = BOOKING_STATUS[status] ?? { label: status, tone: "neutral" as const };
  return (
    <Badge tone={s.tone}>
      <span className="h-1.5 w-1.5 rounded-full bg-current" aria-hidden />
      {s.label}
    </Badge>
  );
}

export function EmptyState({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <div className="px-6 py-14 text-center">
      <p className="font-medium">{title}</p>
      {children && <div className="mt-2 text-[14px] text-muted">{children}</div>}
    </div>
  );
}

export function Field({
  label,
  hint,
  children,
  className,
}: {
  label: string;
  hint?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <label className={cn("block", className)}>
      <span className="field-label">{label}</span>
      {children}
      {hint && <span className="mt-1.5 block text-[12px] text-faint">{hint}</span>}
    </label>
  );
}

export function Toggle({ name, label, defaultChecked, hint }: { name: string; label: string; defaultChecked?: boolean; hint?: string }) {
  return (
    <label className="flex cursor-pointer items-start gap-3">
      <input type="checkbox" name={name} defaultChecked={defaultChecked} className="peer sr-only" />
      <span className="relative mt-0.5 h-6 w-10 shrink-0 rounded-full bg-line transition-colors peer-checked:bg-ink peer-focus-visible:ring-4 peer-focus-visible:ring-black/10 after:absolute after:top-0.5 after:left-0.5 after:h-5 after:w-5 after:rounded-full after:bg-white after:shadow after:transition-transform peer-checked:after:translate-x-4" />
      <span>
        <span className="block text-[14px] font-medium">{label}</span>
        {hint && <span className="block text-[12px] text-faint">{hint}</span>}
      </span>
    </label>
  );
}

export function StatTile({ label, value, sub }: { label: string; value: string; sub?: React.ReactNode }) {
  return (
    <div className="rounded-2xl bg-white p-5 ring-1 ring-black/[0.04] md:p-6">
      <p className="text-[13px] text-muted">{label}</p>
      <p className="mt-2 text-[28px] font-semibold tracking-tight tabular-nums md:text-[32px]">{value}</p>
      {sub && <p className="mt-1 text-[12px] text-muted">{sub}</p>}
    </div>
  );
}
