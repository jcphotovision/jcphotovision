"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { ActionState } from "@/components/admin/action-form";
import { requireAdmin } from "@/lib/auth";
import { parseQuestions } from "@/lib/catalog";
import { prisma } from "@/lib/db";

export async function saveQuestionnaire(_prev: ActionState, fd: FormData): Promise<ActionState> {
  await requireAdmin();
  const id = String(fd.get("id") ?? "") || null;
  const name = String(fd.get("name") ?? "").trim().slice(0, 100);
  const intro = String(fd.get("intro") ?? "").trim().slice(0, 500) || null;
  let raw: unknown = [];
  try {
    raw = JSON.parse(String(fd.get("questions") ?? "[]"));
  } catch {
    return { ok: false, message: "Couldn't read the questions — please try again.", at: Date.now() };
  }
  const questions = parseQuestions(raw).slice(0, 40);
  if (name.length < 2) return { ok: false, message: "Give the questionnaire a name.", at: Date.now() };
  if (!questions.length) return { ok: false, message: "Add at least one question (multiple-choice questions need options).", at: Date.now() };
  const data = { name, intro, questions, isActive: fd.get("isActive") === "on" };
  const saved = id ? await prisma.questionnaire.update({ where: { id }, data }) : await prisma.questionnaire.create({ data });
  revalidatePath("/admin/questionnaires");
  revalidatePath("/", "layout");
  if (!id) redirect(`/admin/questionnaires/${saved.id}`);
  return { ok: true, message: "Questionnaire saved. Past bookings keep the answers they gave.", at: Date.now() };
}

export async function deleteQuestionnaire(id: string) {
  await requireAdmin();
  await prisma.questionnaire.delete({ where: { id } });
  revalidatePath("/admin/questionnaires");
  redirect("/admin/questionnaires");
}
