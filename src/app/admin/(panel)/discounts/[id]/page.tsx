import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ActionForm, ConfirmSubmitButton, SubmitButton } from "@/components/admin/action-form";
import { Card, Field, PageHeader, Toggle } from "@/components/admin/ui";
import { prisma } from "@/lib/db";
import { centsToInput } from "@/lib/money";
import { getSettings } from "@/lib/settings";
import { addDaysToKey, dateKeyInTz } from "@/lib/time";
import { deleteDiscount, saveDiscount } from "../actions";

export const metadata: Metadata = { title: "Discount code" };

export default async function DiscountEditPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const isNew = id === "new";
  const [settings, code, services] = await Promise.all([
    getSettings(),
    isNew
      ? null
      : prisma.discountCode.findUnique({
          where: { id },
          include: { services: { select: { id: true } }, packages: { select: { id: true } }, _count: { select: { bookings: true } } },
        }),
    prisma.serviceCategory.findMany({
      where: { status: { not: "ARCHIVED" }, mode: "BOOKABLE" },
      orderBy: { sortOrder: "asc" },
      include: { packages: { orderBy: { sortOrder: "asc" }, select: { id: true, name: true } } },
    }),
  ]);
  if (!isNew && !code) notFound();
  const tz = settings.timezone;
  const onServices = new Set(code?.services.map((s) => s.id));
  const onPackages = new Set(code?.packages.map((p) => p.id));

  return (
    <>
      <PageHeader back={{ href: "/admin/discounts", label: "Discount codes" }} title={isNew ? "New discount code" : code!.code} description={code ? `Used on ${code._count.bookings} booking${code._count.bookings === 1 ? "" : "s"}` : undefined} />
      <ActionForm action={saveDiscount} className="grid gap-6 lg:grid-cols-[1.2fr_1fr]">
        {code && <input type="hidden" name="id" value={code.id} />}
        <div className="space-y-6">
          <Card title="Code">
            <div className="grid gap-5 sm:grid-cols-2">
              <Field label="Code clients type" hint="Letters and numbers, e.g. GRAD2027">
                <input name="code" className="field font-mono uppercase" defaultValue={code?.code ?? ""} required />
              </Field>
              <Field label="Internal note" hint="Only you see this">
                <input name="description" className="field" defaultValue={code?.description ?? ""} placeholder="e.g. Student promotion" />
              </Field>
              <Field label="Discount type">
                <select name="type" className="field" defaultValue={code?.type ?? "PERCENT"}>
                  <option value="PERCENT">Percentage off</option>
                  <option value="FIXED">Fixed amount off</option>
                </select>
              </Field>
              <Field label="Value" hint={`% or ${settings.currency} amount`}>
                <input name="value" className="field" inputMode="decimal" defaultValue={code ? (code.type === "FIXED" ? centsToInput(code.value) : code.value) : ""} required />
              </Field>
              <Field label="Starts" hint="Optional — first day">
                <input name="startsAt" type="date" className="field" defaultValue={code?.startsAt ? dateKeyInTz(code.startsAt, tz) : ""} />
              </Field>
              <Field label="Ends" hint="Optional — last day">
                <input name="endsAt" type="date" className="field" defaultValue={code?.endsAt ? addDaysToKey(dateKeyInTz(code.endsAt, tz), -1) : ""} />
              </Field>
              <Field label="Maximum uses" hint="Empty = unlimited">
                <input name="maxRedemptions" type="number" min={1} className="field" defaultValue={code?.maxRedemptions ?? ""} />
              </Field>
              <div className="flex items-end pb-2">
                <Toggle name="isActive" label="Active" defaultChecked={code?.isActive ?? true} />
              </div>
            </div>
          </Card>
          <SubmitButton>{isNew ? "Create code" : "Save code"}</SubmitButton>
        </div>

        <Card title="Works on">
          <div className="space-y-2">
            <label className="flex cursor-pointer items-center gap-3 text-[14px]">
              <input type="radio" name="scope" value="all" defaultChecked={code?.appliesToAll ?? true} className="h-4 w-4 accent-ink" /> Every service and package
            </label>
            <label className="flex cursor-pointer items-center gap-3 text-[14px]">
              <input type="radio" name="scope" value="some" defaultChecked={code ? !code.appliesToAll : false} className="h-4 w-4 accent-ink" /> Only the ones ticked below
            </label>
          </div>
          <div className="mt-5 space-y-4 border-t border-hairline pt-5">
            {services.map((s) => (
              <div key={s.id}>
                <label className="flex cursor-pointer items-center gap-3 text-[14px] font-medium">
                  <input type="checkbox" name="serviceIds" value={s.id} defaultChecked={onServices.has(s.id)} className="h-4 w-4 accent-ink" />
                  {s.name} <span className="text-[12px] font-normal text-muted">— all packages</span>
                </label>
                <div className="mt-1.5 ml-7 flex flex-wrap gap-x-5 gap-y-1">
                  {s.packages.map((p) => (
                    <label key={p.id} className="flex cursor-pointer items-center gap-2 text-[13px] text-ink-2">
                      <input type="checkbox" name="packageIds" value={p.id} defaultChecked={onPackages.has(p.id)} className="h-3.5 w-3.5 accent-ink" />
                      {p.name}
                    </label>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </Card>
      </ActionForm>
      {code && (
        <form action={deleteDiscount.bind(null, code.id)} className="mt-10 border-t border-line pt-6">
          <ConfirmSubmitButton className="text-[13px] text-danger hover:underline" message={code._count.bookings > 0 ? `${code.code} has been used, so it will be switched off instead of deleted.` : `Delete ${code.code}?`}>
            Delete code
          </ConfirmSubmitButton>
        </form>
      )}
    </>
  );
}
