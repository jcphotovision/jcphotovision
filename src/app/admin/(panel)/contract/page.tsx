import type { Metadata } from "next";
import { revalidatePath } from "next/cache";
import { ActionForm, type ActionState, SubmitButton } from "@/components/admin/action-form";
import { Card, Field, PageHeader } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/auth";
import { CONTRACT_PLACEHOLDERS } from "@/lib/contract";
import { prisma } from "@/lib/db";

export const metadata: Metadata = { title: "Contract" };

async function saveTemplate(_prev: ActionState, fd: FormData): Promise<ActionState> {
  "use server";
  await requireAdmin();
  const name = String(fd.get("name") ?? "").trim().slice(0, 120);
  const body = String(fd.get("body") ?? "").slice(0, 50_000);
  if (!name || body.trim().length < 50) return { ok: false, message: "The agreement needs a name and some content.", at: Date.now() };
  const existing = await prisma.contractTemplate.findFirst({ where: { isDefault: true } });
  if (existing) await prisma.contractTemplate.update({ where: { id: existing.id }, data: { name, body } });
  else await prisma.contractTemplate.create({ data: { name, body, isDefault: true } });
  revalidatePath("/admin/contract");
  return { ok: true, message: "Agreement saved. New bookings will use this version — signed contracts never change.", at: Date.now() };
}

export default async function ContractPage() {
  const template = await prisma.contractTemplate.findFirst({ where: { isDefault: true } });

  return (
    <>
      <PageHeader title="Session agreement" description="Clients read and sign this during booking. Each signed copy is stored permanently with the booking." />
      <ActionForm action={saveTemplate} className="grid gap-6 lg:grid-cols-[1.6fr_1fr]">
        <Card>
          <Field label="Agreement title">
            <input name="name" className="field" defaultValue={template?.name ?? "Session Agreement"} />
          </Field>
          <Field label="Agreement text" className="mt-5" hint='Formatting: start a line with "## " for a heading and "- " for a bullet point. Leave a blank line between paragraphs.'>
            <textarea name="body" className="field min-h-[60vh] font-mono text-[13px] leading-relaxed" defaultValue={template?.body ?? ""} />
          </Field>
          <SubmitButton className="mt-5">Save agreement</SubmitButton>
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
    </>
  );
}
