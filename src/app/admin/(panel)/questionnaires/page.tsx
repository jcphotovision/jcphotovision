import type { Metadata } from "next";
import Link from "next/link";
import { Plus } from "lucide-react";
import { Badge, Card, EmptyState, PageHeader } from "@/components/admin/ui";
import { parseQuestions } from "@/lib/catalog";
import { prisma } from "@/lib/db";

export const metadata: Metadata = { title: "Questionnaires" };

export default async function QuestionnairesPage() {
  const forms = await prisma.questionnaire.findMany({
    orderBy: { name: "asc" },
    include: { services: { select: { name: true } }, _count: { select: { packages: true, responses: true } } },
  });
  return (
    <>
      <PageHeader
        title="Questionnaires"
        description="Forms clients fill in while booking. Assign them to a whole service or to single packages."
        actions={
          <Link href="/admin/questionnaires/new" className="btn btn-primary btn-sm">
            <Plus className="h-4 w-4" /> New questionnaire
          </Link>
        }
      />
      <Card padded={false}>
        {forms.length === 0 ? (
          <EmptyState title="No questionnaires yet" />
        ) : (
          <ul className="divide-y divide-hairline">
            {forms.map((f) => (
              <li key={f.id}>
                <Link href={`/admin/questionnaires/${f.id}`} className="flex items-center gap-4 px-6 py-4 hover:bg-mist/60">
                  <div className="min-w-0 flex-1">
                    <p className="flex flex-wrap items-center gap-2 font-medium">
                      {f.name}
                      {!f.isActive && <Badge>Off</Badge>}
                    </p>
                    <p className="mt-0.5 truncate text-[13px] text-muted">
                      {parseQuestions(f.questions).length} questions · {f.services.length ? f.services.map((s) => s.name).join(", ") : "No services"}
                      {f._count.packages > 0 && ` + ${f._count.packages} package${f._count.packages === 1 ? "" : "s"}`} · {f._count.responses} response{f._count.responses === 1 ? "" : "s"}
                    </p>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </>
  );
}
