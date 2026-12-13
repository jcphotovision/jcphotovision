import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ActionForm, ConfirmSubmitButton, SubmitButton } from "@/components/admin/action-form";
import { ImageUrlField } from "@/components/admin/image-url-field";
import { Card, Field, PageHeader, Toggle } from "@/components/admin/ui";
import { prisma } from "@/lib/db";
import { centsToInput, formatMoney } from "@/lib/money";
import { depositLabel } from "@/lib/pricing";
import { getSettings } from "@/lib/settings";
import { addDaysToKey, dateKeyInTz } from "@/lib/time";
import { cn } from "@/lib/utils";
import { deletePackage, savePackage } from "../../actions";

export const metadata: Metadata = { title: "Edit package" };

export default async function EditPackagePage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ service?: string }> }) {
  const { id } = await params;
  const { service: serviceParam } = await searchParams;
  const isNew = id === "new";
  const [settings, pkg, services, addOns, questionnaires, templates] = await Promise.all([
    getSettings(),
    isNew
      ? null
      : prisma.package.findUnique({
          where: { id },
          include: { addOns: { select: { id: true } }, questionnaires: { select: { id: true } }, _count: { select: { bookings: true } } },
        }),
    prisma.serviceCategory.findMany({
      orderBy: { sortOrder: "asc" },
      select: { id: true, name: true, slug: true, status: true, bookingMode: true, addOns: { select: { id: true } }, questionnaires: { select: { id: true } } },
    }),
    prisma.addOn.findMany({ orderBy: { sortOrder: "asc" } }),
    prisma.questionnaire.findMany({ orderBy: { name: "asc" } }),
    prisma.contractTemplate.findMany({ orderBy: [{ isDefault: "desc" }, { name: "asc" }] }),
  ]);
  if (!isNew && !pkg) notFound();
  const serviceId = pkg?.categoryId ?? serviceParam ?? services[0]?.id;
  const service = services.find((s) => s.id === serviceId);
  const fmt = (c: number) => formatMoney(c, settings.currency);
  const tz = settings.timezone;
  const fromService = new Set(service?.addOns.map((a) => a.id));
  const formsFromService = new Set(service?.questionnaires.map((q) => q.id));
  const ownAddOns = new Set(pkg?.addOns.map((a) => a.id));
  const ownForms = new Set(pkg?.questionnaires.map((q) => q.id));
  const studioDeposit = depositLabel({ depositType: settings.defaultDepositType, depositValue: settings.defaultDepositValue }, fmt);
  const custom = pkg ? !pkg.useDefaultDeposit : false;

  return (
    <>
      <PageHeader
        back={service ? { href: `/admin/services/${service.id}`, label: service.name } : { href: "/admin/services", label: "Services" }}
        title={isNew ? "New package" : pkg!.name}
        description={pkg ? `${pkg._count.bookings} booking${pkg._count.bookings === 1 ? "" : "s"}` : undefined}
        actions={
          service && (
            <Link href={`/services/${service.slug}?preview=1`} target="_blank" className="btn btn-outline btn-sm">
              Preview service
            </Link>
          )
        }
      />

      <ActionForm action={savePackage} className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        {pkg && <input type="hidden" name="id" value={pkg.id} />}
        <div className="space-y-6">
          <Card title="Package">
            <div className="grid gap-5 sm:grid-cols-2">
              <Field label="Name">
                <input name="name" className="field" defaultValue={pkg?.name} required placeholder="e.g. Silver Package" />
              </Field>
              <Field label="Service">
                <select name="categoryId" className="field" defaultValue={serviceId}>
                  {services.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                      {s.status === "ARCHIVED" ? " (archived)" : ""}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Short line" hint="Optional — shown under the price" className="sm:col-span-2">
                <input name="subtitle" className="field" defaultValue={pkg?.subtitle ?? ""} />
              </Field>
              <Field label="Description" hint="Optional" className="sm:col-span-2">
                <textarea name="description" className="field" rows={3} defaultValue={pkg?.description ?? ""} />
              </Field>
              <Field label="What's included" hint="One item per line. Leave empty until it's decided — nothing is shown to clients." className="sm:col-span-2">
                <textarea name="inclusions" className="field" rows={5} defaultValue={pkg?.inclusions ?? ""} />
              </Field>
            </div>
          </Card>

          <Card title="Allowances">
            <p className="mb-4 text-[13px] text-muted">Leave a field empty and it won&apos;t appear on the website.</p>
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
              <Field label="Edited images">
                <input name="editedImages" type="number" min={0} className="field" defaultValue={pkg?.editedImages ?? ""} />
              </Field>
              <Field label="Outfit changes">
                <input name="outfitChanges" type="number" min={0} className="field" defaultValue={pkg?.outfitChanges ?? ""} />
              </Field>
              <Field label="Backdrop changes">
                <input name="backdropChanges" type="number" min={0} className="field" defaultValue={pkg?.backdropChanges ?? ""} />
              </Field>
              <Field label="Locations">
                <input name="locationCount" type="number" min={0} className="field" defaultValue={pkg?.locationCount ?? ""} />
              </Field>
            </div>
          </Card>

          <Card title="Promotional price">
            <p className="mb-4 text-[13px] text-muted">For discounts, student promotions or seasonal offers. Clients see the regular price struck through while it runs.</p>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label={`Promotional price (${settings.currency})`} hint="Leave empty for no promotion">
                <input name="salePrice" className="field" inputMode="decimal" defaultValue={pkg?.salePrice != null ? centsToInput(pkg.salePrice) : ""} />
              </Field>
              <Field label="Label" hint='e.g. "Graduation special"'>
                <input name="saleLabel" className="field" defaultValue={pkg?.saleLabel ?? ""} />
              </Field>
              <Field label="Starts" hint="Optional — first day">
                <input name="saleStartsAt" type="date" className="field" defaultValue={pkg?.saleStartsAt ? dateKeyInTz(pkg.saleStartsAt, tz) : ""} />
              </Field>
              <Field label="Ends" hint="Optional — last day">
                <input name="saleEndsAt" type="date" className="field" defaultValue={pkg?.saleEndsAt ? addDaysToKey(dateKeyInTz(pkg.saleEndsAt, tz), -1) : ""} />
              </Field>
            </div>
            <p className="mt-3 text-[12px] text-faint">
              Prefer a code clients type at checkout? Create one under <Link href="/admin/discounts" className="underline underline-offset-2">Discount codes</Link>.
            </p>
          </Card>

          <Card title="Add-ons">
            {addOns.length === 0 ? (
              <p className="text-[14px] text-muted">No add-ons yet.</p>
            ) : (
              <div className="grid gap-2 sm:grid-cols-2">
                {addOns.map((a) => {
                  const inherited = fromService.has(a.id);
                  return (
                    <label key={a.id} className={cn("flex items-center gap-3 rounded-xl px-3 py-2.5 ring-1 ring-hairline", inherited ? "bg-mist/60 text-muted" : "cursor-pointer hover:bg-mist/60", !a.isActive && "opacity-60")}>
                      <input type="checkbox" name="addOnIds" value={a.id} defaultChecked={inherited || ownAddOns.has(a.id)} disabled={inherited} className="h-4 w-4 accent-ink" />
                      <span className="flex-1 text-[14px]">
                        {a.name}
                        {inherited && <span className="ml-1.5 text-[12px] text-faint">(from service)</span>}
                      </span>
                      <span className="text-[13px] text-muted">{fmt(a.price)}</span>
                    </label>
                  );
                })}
              </div>
            )}
          </Card>

          <Card title="Questionnaires">
            {questionnaires.length === 0 ? (
              <p className="text-[14px] text-muted">
                No questionnaires yet — <Link href="/admin/questionnaires/new" className="underline underline-offset-2">create one</Link>.
              </p>
            ) : (
              <div className="grid gap-2 sm:grid-cols-2">
                {questionnaires.map((q) => {
                  const inherited = formsFromService.has(q.id);
                  return (
                    <label key={q.id} className={cn("flex items-center gap-3 rounded-xl px-3 py-2.5 ring-1 ring-hairline", inherited ? "bg-mist/60 text-muted" : "cursor-pointer hover:bg-mist/60")}>
                      <input type="checkbox" name="questionnaireIds" value={q.id} defaultChecked={inherited || ownForms.has(q.id)} disabled={inherited} className="h-4 w-4 accent-ink" />
                      <span className="flex-1 text-[14px]">
                        {q.name}
                        {inherited && <span className="ml-1.5 text-[12px] text-faint">(from service)</span>}
                      </span>
                    </label>
                  );
                })}
              </div>
            )}
          </Card>
        </div>

        <div className="space-y-6">
          <Card title="Price & length">
            <div className="space-y-5">
              <Field label={`Price (${settings.currency})`}>
                <input name="price" className="field" inputMode="decimal" defaultValue={pkg ? centsToInput(pkg.price) : ""} required />
              </Field>
              <div className="grid grid-cols-2 gap-3">
                <Field label="Length (minutes)" hint="Blocks the calendar">
                  <input name="durationMinutes" type="number" min={10} step={5} className="field" defaultValue={pkg?.durationMinutes ?? 60} />
                </Field>
                <Field label="Shown as" hint='Optional, e.g. "Half day"'>
                  <input name="durationLabel" className="field" defaultValue={pkg?.durationLabel ?? ""} />
                </Field>
              </div>
            </div>
          </Card>

          <Card title="Deposit">
            <div className="space-y-2">
              <label className="flex cursor-pointer gap-3 rounded-xl px-3.5 py-3 ring-1 ring-hairline has-[>input:checked]:bg-mist has-[>input:checked]:ring-ink">
                <input type="radio" name="depositMode" value="default" defaultChecked={!custom} className="mt-1 h-4 w-4 accent-ink" />
                <span>
                  <span className="block text-[14px] font-medium">Studio default</span>
                  <span className="block text-[12px] text-muted">
                    Currently {studioDeposit} · <Link href="/admin/services#defaults" className="underline underline-offset-2">change</Link>
                  </span>
                </span>
              </label>
              <label className="flex cursor-pointer gap-3 rounded-xl px-3.5 py-3 ring-1 ring-hairline has-[>input:checked]:bg-mist has-[>input:checked]:ring-ink">
                <input type="radio" name="depositMode" value="custom" defaultChecked={custom} className="mt-1 h-4 w-4 accent-ink" />
                <span className="flex-1">
                  <span className="block text-[14px] font-medium">Custom for this package</span>
                  <span className="mt-2 grid grid-cols-2 gap-2">
                    <select name="depositType" className="field py-2 text-[14px]" defaultValue={pkg?.depositType ?? "FIXED"} aria-label="Deposit type">
                      <option value="FIXED">Fixed amount</option>
                      <option value="PERCENT">Percentage</option>
                    </select>
                    <input
                      name="depositValue"
                      className="field py-2 text-[14px]"
                      inputMode="decimal"
                      aria-label="Deposit amount or percentage"
                      defaultValue={pkg ? (pkg.depositType === "FIXED" ? centsToInput(pkg.depositValue) : pkg.depositValue) : "50.00"}
                    />
                  </span>
                </span>
              </label>
            </div>
          </Card>

          <Card title="Booking">
            <div className="space-y-5">
              <Field label="Confirmation">
                <select name="bookingMode" className="field" defaultValue={pkg?.bookingMode ?? ""}>
                  <option value="">Same as service ({service?.bookingMode === "APPROVAL" ? "manual approval" : "instant booking"})</option>
                  <option value="INSTANT">Instant booking</option>
                  <option value="APPROVAL">Manual approval</option>
                </select>
              </Field>
              <Field label="Contract">
                <select name="contractTemplateId" className="field" defaultValue={pkg?.contractTemplateId ?? ""}>
                  <option value="">Same as service</option>
                  {templates.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name}
                    </option>
                  ))}
                </select>
              </Field>
            </div>
          </Card>

          <Card title="Display">
            <div className="space-y-5">
              <ImageUrlField name="coverImage" label="Cover image (optional)" defaultValue={pkg?.coverImage} />
              <Toggle name="isActive" label="Available to book" hint="Switch off to pause this package temporarily" defaultChecked={pkg?.isActive ?? true} />
              <Toggle name="isFeatured" label="Feature on the home page" defaultChecked={pkg?.isFeatured ?? false} />
              <Field label="URL slug" hint="Used in /book?package=… links. Leave blank to generate.">
                <input name="slug" className="field" defaultValue={pkg?.slug ?? ""} />
              </Field>
            </div>
          </Card>

          <SubmitButton>{isNew ? "Create package" : "Save package"}</SubmitButton>
        </div>
      </ActionForm>

      {pkg && (
        <form action={deletePackage.bind(null, pkg.id)} className="mt-10 border-t border-line pt-6">
          <ConfirmSubmitButton
            className="text-[13px] text-danger hover:underline"
            message={pkg._count.bookings > 0 ? `“${pkg.name}” has bookings, so it will be paused instead of deleted.` : `Delete “${pkg.name}”? This can't be undone.`}
          >
            Delete package
          </ConfirmSubmitButton>
          <p className="mt-1 text-[12px] text-faint">Packages with bookings are paused instead, so your records stay intact.</p>
        </form>
      )}
    </>
  );
}
