import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ActionForm, ConfirmSubmitButton, SubmitButton } from "@/components/admin/action-form";
import { Card, Field, PageHeader, Toggle } from "@/components/admin/ui";
import { parseQuestions } from "@/lib/catalog";
import { prisma } from "@/lib/db";
import { deleteQuestionnaire, saveQuestionnaire } from "../actions";
import { QuestionBuilder } from "../question-builder";

export const metadata: Metadata = { title: "Questionnaire" };

export default async function QuestionnaireEditPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const isNew = id === "new";
  const form = isNew ? null : await prisma.questionnaire.findUnique({ where: { id }, include: { services: { select: { name: true } } } });
  if (!isNew && !form) notFound();

  return (
    <>
      <PageHeader
        back={{ href: "/admin/questionnaires", label: "Questionnaires" }}
        title={isNew ? "New questionnaire" : form!.name}
        description={form?.services.length ? `Used by ${form.services.map((s) => s.name).join(", ")}` : "Assign it from a service or package page."}
      />
      <ActionForm action={saveQuestionnaire} className="grid gap-6 lg:grid-cols-[1.5fr_1fr]">
        {form && <input type="hidden" name="id" value={form.id} />}
        <Card title="Questions">
          <QuestionBuilder initial={form ? parseQuestions(form.questions) : []} />
        </Card>
        <div className="space-y-6">
          <Card title="Details">
            <div className="space-y-5">
              <Field label="Name">
                <input name="name" className="field" defaultValue={form?.name ?? ""} required placeholder="e.g. Graduation questionnaire" />
              </Field>
              <Field label="Introduction" hint="Optional — shown above the questions">
                <textarea name="intro" className="field" rows={3} defaultValue={form?.intro ?? ""} />
              </Field>
              <Toggle name="isActive" label="Active" defaultChecked={form?.isActive ?? true} />
            </div>
          </Card>
          <SubmitButton>{isNew ? "Create questionnaire" : "Save questionnaire"}</SubmitButton>
        </div>
      </ActionForm>
      {form && (
        <form action={deleteQuestionnaire.bind(null, form.id)} className="mt-10 border-t border-line pt-6">
          <ConfirmSubmitButton className="text-[13px] text-danger hover:underline" message={`Delete “${form.name}”? Answers already given stay with their bookings.`}>
            Delete questionnaire
          </ConfirmSubmitButton>
        </form>
      )}
    </>
  );
}
