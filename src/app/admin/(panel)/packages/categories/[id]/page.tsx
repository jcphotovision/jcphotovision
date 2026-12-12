import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ActionForm, ConfirmSubmitButton, SubmitButton } from "@/components/admin/action-form";
import { ImageUrlField } from "@/components/admin/image-url-field";
import { Card, Field, PageHeader, Toggle } from "@/components/admin/ui";
import { prisma } from "@/lib/db";
import { deleteCategory, saveCategory } from "../../actions";

export const metadata: Metadata = { title: "Edit category" };

export default async function EditCategoryPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const isNew = id === "new";
  const [cat, others] = await Promise.all([
    isNew
      ? null
      : prisma.serviceCategory.findUnique({
          where: { id },
          include: {
            packages: { orderBy: { sortOrder: "asc" }, select: { id: true, name: true } },
            _count: { select: { collections: true } },
          },
        }),
    prisma.serviceCategory.findMany({ where: isNew ? undefined : { id: { not: id } }, orderBy: { sortOrder: "asc" }, select: { id: true, name: true } }),
  ]);
  if (!isNew && !cat) notFound();
  const pkgCount = cat?.packages.length ?? 0;

  return (
    <>
      <PageHeader back={{ href: "/admin/packages", label: "Packages" }} title={isNew ? "New category" : cat!.name} />
      <ActionForm action={saveCategory} className="max-w-2xl">
        {cat && <input type="hidden" name="id" value={cat.id} />}
        <Card>
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Name">
              <input name="name" className="field" defaultValue={cat?.name} required />
            </Field>
            <Field label="URL slug" hint="Used for /services#slug links.">
              <input name="slug" className="field" defaultValue={cat?.slug ?? ""} />
            </Field>
            <Field label="Tagline" className="sm:col-span-2">
              <input name="tagline" className="field" defaultValue={cat?.tagline ?? ""} />
            </Field>
            <Field label="Description" className="sm:col-span-2">
              <textarea name="description" className="field" rows={3} defaultValue={cat?.description ?? ""} />
            </Field>
            <div className="sm:col-span-2">
              <ImageUrlField name="coverImage" label="Cover image" defaultValue={cat?.coverImage} />
            </div>
            <Field label="Sort order">
              <input name="sortOrder" type="number" className="field" defaultValue={cat?.sortOrder ?? 0} />
            </Field>
            <div className="flex items-end pb-2">
              <Toggle name="isActive" label="Visible on website" defaultChecked={cat?.isActive ?? true} />
            </div>
          </div>
        </Card>
        <SubmitButton className="mt-6">{isNew ? "Create category" : "Save changes"}</SubmitButton>
      </ActionForm>

      {cat && (
        <ActionForm action={deleteCategory} className="mt-12 max-w-2xl">
          <input type="hidden" name="id" value={cat.id} />
          <Card title="Delete category">
            <div className="space-y-4 text-[14px] text-ink-2">
              {pkgCount === 0 ? (
                <p>This category has no packages, so it can be deleted safely.</p>
              ) : others.length === 0 ? (
                <p>
                  This category still has {pkgCount} package{pkgCount === 1 ? "" : "s"} and there is no other category to move them to.
                  Create another category first, or turn off <span className="font-medium">Visible on website</span> above to hide it.
                </p>
              ) : (
                <>
                  <p>
                    This category has {pkgCount} package{pkgCount === 1 ? "" : "s"} ({cat.packages.map((p) => p.name).join(", ")}). Packages
                    always belong to a category, so they&apos;ll be moved — prices, bookings and history stay exactly as they are.
                  </p>
                  <Field label="Move packages to" className="max-w-xs">
                    <select name="moveTo" className="field" defaultValue={others[0].id}>
                      {others.map((o) => (
                        <option key={o.id} value={o.id}>{o.name}</option>
                      ))}
                    </select>
                  </Field>
                </>
              )}
              {cat._count.collections > 0 && (
                <p className="text-[13px] text-muted">
                  {cat._count.collections} portfolio collection{cat._count.collections === 1 ? "" : "s"} use this category; they&apos;ll stay
                  published and appear under “All work”.
                </p>
              )}
              {(pkgCount === 0 || others.length > 0) && (
                <ConfirmSubmitButton
                  className="btn btn-sm btn-danger"
                  message={`Delete the “${cat.name}” category? This can't be undone.`}
                >
                  Delete category
                </ConfirmSubmitButton>
              )}
            </div>
          </Card>
        </ActionForm>
      )}
    </>
  );
}
