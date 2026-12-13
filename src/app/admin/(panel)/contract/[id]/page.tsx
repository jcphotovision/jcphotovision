import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ActionForm, ConfirmSubmitButton, SubmitButton } from "@/components/admin/action-form";
import { Card, Field, PageHeader, Toggle } from "@/components/admin/ui";
import { CONTRACT_PLACEHOLDERS } from "@/lib/contract";
import { prisma } from "@/lib/db";
import { deleteTemplate, saveTemplate } from "../actions";

export const metadata: Metadata = { title: "Agreement" };

export default async function ContractEditPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const isNew = id === "new";
  const [template, base] = await Promise.all([
    isNew ? null : prisma.contractTemplate.findUnique({ where: { id } }),
    isNew ? prisma.contractTemplate.findFirst({ where: { isDefault: true } }) : null,
  ]);
  if (!isNew && !template) notFound();

  return (
    <>
      <PageHeader back={{ href: "/admin/contract", label: "Contracts" }} title={isNew ? "New agreement" : template!.name} description="Each signed copy is stored permanently with its booking, so editing never changes past contracts." />
      <ActionForm action={saveTemplate} className="grid gap-6 lg:grid-cols-[1.6fr_1fr]">
        {template && <input type="hidden" name="id" value={template.id} />}
        <Card>
          <Field label="Agreement title">
            <input name="name" className="field" defaultValue={template?.name ?? (base ? `${base.name} (copy)` : "Session Agreement")} />
          </Field>
          <Field label="Agreement text" className="mt-5" hint='Formatting: start a line with "## " for a heading and "- " for a bullet point. Leave a blank line between paragraphs.'>
            <textarea name="body" className="field min-h-[60vh] font-mono text-[13px] leading-relaxed" defaultValue={template?.body ?? base?.body ?? ""} />
          </Field>
          <div className="mt-5">
            <Toggle name="isDefault" label="Default agreement" hint="Used by every service and package that doesn't have its own" defaultChecked={template?.isDefault ?? false} />
          </div>
          <SubmitButton className="mt-5">{isNew ? "Create agreement" : "Save agreement"}</SubmitButton>
        </Card>
        <Card title="Placeholders">
          <p className="text-[13px] text-muted">These are filled in automatically for each client.</p>
          <ul className="mt-4 space-y-2.5">
            {CONTRACT_PLACEHOLDERS.map((p) => (
              <li key={p.key} className="flex items-center justify-between gap-3 text-[13px]">
                <code className="rounded-md bg-mist px-1.5 py-0.5 text-[12px]">{`{{${p.key}}}`}</code>
                <span className="text-right text-muted">{p.label}</span>
              </li>
            ))}
          </ul>
        </Card>
      </ActionForm>
      {template && !template.isDefault && (
        <form action={deleteTemplate.bind(null, template.id)} className="mt-10 border-t border-line pt-6">
          <ConfirmSubmitButton className="text-[13px] text-danger hover:underline" message={`Delete “${template.name}”? Services and packages using it switch to the default agreement.`}>
            Delete agreement
          </ConfirmSubmitButton>
        </form>
      )}
    </>
  );
}
