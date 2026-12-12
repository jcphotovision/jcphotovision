import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ActionForm, ConfirmSubmitButton, SubmitButton } from "@/components/admin/action-form";
import { ImageUrlField } from "@/components/admin/image-url-field";
import { Card, Field, PageHeader, Toggle } from "@/components/admin/ui";
import { prisma } from "@/lib/db";
import { centsToInput, formatMoney } from "@/lib/money";
import { getSettings } from "@/lib/settings";
import { deletePackage, savePackage } from "../actions";

export const metadata: Metadata = { title: "Edit package" };

export default async function EditPackagePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const isNew = id === "new";
  const [settings, pkg, categories, addOns] = await Promise.all([
    getSettings(),
    isNew ? null : prisma.package.findUnique({ where: { id }, include: { addOns: { select: { id: true } } } }),
    prisma.serviceCategory.findMany({ orderBy: { sortOrder: "asc" } }),
    prisma.addOn.findMany({ orderBy: { sortOrder: "asc" } }),
  ]);
  if (!isNew && !pkg) notFound();
  const linked = new Set(pkg?.addOns.map((a) => a.id) ?? addOns.map((a) => a.id));

  return (
    <>
      <PageHeader
        back={{ href: "/admin/packages", label: "Packages" }}
        title={isNew ? "New package" : pkg!.name}
        actions={
          pkg && (
            <Link href={`/services/${pkg.slug}`} target="_blank" className="btn btn-outline btn-sm">
              View on website
            </Link>
          )
        }
      />

      <ActionForm action={savePackage} className="grid gap-6 lg:grid-cols-[1.5fr_1fr]">
        {pkg && <input type="hidden" name="id" value={pkg.id} />}
        <div className="space-y-6">
          <Card title="Details">
            <div className="grid gap-5 sm:grid-cols-2">
              <Field label="Name">
                <input name="name" className="field" defaultValue={pkg?.name} required />
              </Field>
              <Field label="Category">
                <select name="categoryId" className="field" defaultValue={pkg?.categoryId ?? categories[0]?.id}>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
              </Field>
              <Field label="Subtitle" className="sm:col-span-2">
                <input name="subtitle" className="field" defaultValue={pkg?.subtitle ?? ""} placeholder="A short line under the name" />
              </Field>
              <Field label="Description" className="sm:col-span-2">
                <textarea name="description" className="field" rows={4} defaultValue={pkg?.description ?? ""} />
              </Field>
              <Field label="What's included" hint="One item per line." className="sm:col-span-2">
                <textarea name="inclusions" className="field" rows={7} defaultValue={pkg?.inclusions ?? ""} />
              </Field>
              <Field label="URL slug" hint={`Used in /services/your-slug. Leave blank to generate from the name.`}>
                <input name="slug" className="field" defaultValue={pkg?.slug ?? ""} />
              </Field>
              <Field label="Sort order" hint="Lower numbers appear first.">
                <input name="sortOrder" type="number" className="field" defaultValue={pkg?.sortOrder ?? 0} />
              </Field>
            </div>
          </Card>

          <Card title="Available add-ons">
            {addOns.length === 0 ? (
              <p className="text-[14px] text-muted">No add-ons yet.</p>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2">
                {addOns.map((a) => (
                  <label key={a.id} className="flex cursor-pointer items-center gap-3 rounded-xl px-3 py-2.5 ring-1 ring-hairline hover:bg-mist/60">
                    <input type="checkbox" name="addOnIds" value={a.id} defaultChecked={linked.has(a.id)} className="h-4 w-4 accent-ink" />
                    <span className="flex-1 text-[14px]">{a.name}</span>
                    <span className="text-[13px] text-muted">{formatMoney(a.price, settings.currency)}</span>
                  </label>
                ))}
              </div>
            )}
          </Card>
        </div>

        <div className="space-y-6">
          <Card title="Pricing">
            <div className="space-y-5">
              <Field label={`Price (${settings.currency})`}>
                <input name="price" className="field" inputMode="decimal" defaultValue={pkg ? centsToInput(pkg.price) : ""} required />
              </Field>
              <Field label="Session length (minutes)">
                <input name="durationMinutes" type="number" min={15} step={15} className="field" defaultValue={pkg?.durationMinutes ?? 60} />
              </Field>
              <div className="grid grid-cols-2 gap-3">
                <Field label="Deposit type">
                  <select name="depositType" className="field" defaultValue={pkg?.depositType ?? "PERCENT"}>
                    <option value="PERCENT">Percentage</option>
                    <option value="FIXED">Fixed amount</option>
                  </select>
                </Field>
                <Field label="Deposit value" hint="% or amount">
                  <input
                    name="depositValue"
                    className="field"
                    inputMode="decimal"
                    defaultValue={pkg ? (pkg.depositType === "FIXED" ? centsToInput(pkg.depositValue) : pkg.depositValue) : 30}
                  />
                </Field>
              </div>
            </div>
          </Card>

          <Card title="Display">
            <div className="space-y-5">
              <ImageUrlField name="coverImage" label="Cover image" defaultValue={pkg?.coverImage} />
              <Toggle name="isActive" label="Visible & bookable" defaultChecked={pkg?.isActive ?? true} />
              <Toggle name="isFeatured" label="Featured" hint="Highlighted as “Most loved” and on the home page" defaultChecked={pkg?.isFeatured ?? false} />
            </div>
          </Card>

          <div className="flex items-center justify-between">
            <SubmitButton>{isNew ? "Create package" : "Save changes"}</SubmitButton>
          </div>
        </div>
      </ActionForm>

      {pkg && (
        <form action={deletePackage.bind(null, pkg.id)} className="mt-10 border-t border-line pt-6">
          <ConfirmSubmitButton className="text-[13px] text-danger hover:underline" message={`Delete “${pkg.name}”? If it has bookings it will be hidden instead.`}>
            Delete package
          </ConfirmSubmitButton>
          <p className="mt-1 text-[12px] text-faint">Packages with past bookings are hidden instead of deleted, so your records stay intact.</p>
        </form>
      )}
    </>
  );
}
