import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ActionForm, ConfirmSubmitButton, SubmitButton } from "@/components/admin/action-form";
import { Card, Field, PageHeader, Toggle } from "@/components/admin/ui";
import { prisma } from "@/lib/db";
import { centsToInput } from "@/lib/money";
import { getSettings } from "@/lib/settings";
import { deleteAddOn, saveAddOn } from "../actions";

export const metadata: Metadata = { title: "Edit add-on" };

export default async function EditAddOnPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const isNew = id === "new";
  const [settings, addOn, categories] = await Promise.all([
    getSettings(),
    isNew ? null : prisma.addOn.findUnique({ where: { id }, include: { packages: { select: { id: true } }, services: { select: { id: true } } } }),
    prisma.serviceCategory.findMany({
      where: { status: { not: "ARCHIVED" }, mode: "BOOKABLE" },
      orderBy: { sortOrder: "asc" },
      include: { packages: { orderBy: { sortOrder: "asc" } } },
    }),
  ]);
  if (!isNew && !addOn) notFound();
  const linked = new Set(addOn?.packages.map((p) => p.id) ?? []);
  const linkedServices = new Set(addOn?.services.map((s) => s.id) ?? []);

  return (
    <>
      <PageHeader back={{ href: "/admin/add-ons", label: "Add-ons" }} title={isNew ? "New add-on" : addOn!.name} />
      <ActionForm action={saveAddOn} className="grid gap-6 lg:grid-cols-[1.3fr_1fr]">
        {addOn && <input type="hidden" name="id" value={addOn.id} />}
        <div className="space-y-6">
          <Card title="Details">
            <div className="grid gap-5 sm:grid-cols-2">
              <Field label="Name" className="sm:col-span-2">
                <input name="name" className="field" defaultValue={addOn?.name} required />
              </Field>
              <Field label="Description" className="sm:col-span-2">
                <input name="description" className="field" defaultValue={addOn?.description ?? ""} />
              </Field>
              <Field label={`Price (${settings.currency})`}>
                <input name="price" className="field" inputMode="decimal" defaultValue={addOn ? centsToInput(addOn.price) : ""} required />
              </Field>
              <Field label="Unit label" hint='e.g. "per hour" (optional)'>
                <input name="unitLabel" className="field" defaultValue={addOn?.unitLabel ?? ""} />
              </Field>
              <div className="flex items-end pb-2">
                <Toggle name="allowQuantity" label="Allow quantity" defaultChecked={addOn?.allowQuantity ?? false} />
              </div>
              <Field label="Maximum quantity">
                <input name="maxQuantity" type="number" min={1} className="field" defaultValue={addOn?.maxQuantity ?? 1} />
              </Field>
              <Field label="Sort order">
                <input name="sortOrder" type="number" className="field" defaultValue={addOn?.sortOrder ?? 0} />
              </Field>
              <div className="flex items-end pb-2">
                <Toggle name="isActive" label="Active" defaultChecked={addOn?.isActive ?? true} />
              </div>
            </div>
          </Card>
          <SubmitButton>{isNew ? "Create add-on" : "Save changes"}</SubmitButton>
        </div>
        <Card title="Offer it on">
          <p className="mb-4 text-[13px] text-muted">Tick a whole service to offer it with every package in it, or pick individual packages.</p>
          <div className="space-y-5">
            {categories.map((c) => (
              <div key={c.id}>
                <label className="flex cursor-pointer items-center gap-3 text-[14px] font-medium">
                  <input type="checkbox" name="serviceIds" value={c.id} defaultChecked={isNew || linkedServices.has(c.id)} className="h-4 w-4 accent-ink" />
                  {c.name} <span className="text-[12px] font-normal text-muted">— all packages</span>
                </label>
                <div className="mt-2 ml-7 space-y-1.5">
                  {c.packages.map((p) => (
                    <label key={p.id} className="flex cursor-pointer items-center gap-3 text-[13px] text-ink-2">
                      <input type="checkbox" name="packageIds" value={p.id} defaultChecked={linked.has(p.id)} className="h-3.5 w-3.5 accent-ink" />
                      {p.name}
                    </label>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </Card>
      </ActionForm>
      {addOn && (
        <form action={deleteAddOn.bind(null, addOn.id)} className="mt-10 border-t border-line pt-6">
          <ConfirmSubmitButton className="text-[13px] text-danger hover:underline" message={`Delete “${addOn.name}”? This can't be undone.`}>
            Delete add-on
          </ConfirmSubmitButton>
          <p className="mt-1 text-[12px] text-faint">Past bookings keep their own copy of add-on names and prices.</p>
        </form>
      )}
    </>
  );
}
