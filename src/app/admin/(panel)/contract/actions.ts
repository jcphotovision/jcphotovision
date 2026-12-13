"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { ActionState } from "@/components/admin/action-form";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/db";

export async function saveTemplate(_prev: ActionState, fd: FormData): Promise<ActionState> {
  await requireAdmin();
  const id = String(fd.get("id") ?? "") || null;
  const name = String(fd.get("name") ?? "").trim().slice(0, 120);
  const body = String(fd.get("body") ?? "").slice(0, 50_000);
  const makeDefault = fd.get("isDefault") === "on";
  if (!name || body.trim().length < 50) return { ok: false, message: "The agreement needs a name and some content.", at: Date.now() };
  const anyDefault = await prisma.contractTemplate.count({ where: { isDefault: true, NOT: id ? { id } : undefined } });
  const isDefault = makeDefault || anyDefault === 0;
  const saved = await prisma.$transaction(async (tx) => {
    if (isDefault) await tx.contractTemplate.updateMany({ where: { isDefault: true }, data: { isDefault: false } });
    return id
      ? tx.contractTemplate.update({ where: { id }, data: { name, body, ...(isDefault ? { isDefault: true } : {}) } })
      : tx.contractTemplate.create({ data: { name, body, isDefault } });
  });
  revalidatePath("/admin/contract");
  if (!id) redirect(`/admin/contract/${saved.id}`);
  return { ok: true, message: "Agreement saved. New bookings will use this version — signed contracts never change.", at: Date.now() };
}

export async function deleteTemplate(id: string) {
  await requireAdmin();
  const t = await prisma.contractTemplate.findUnique({ where: { id } });
  if (!t || t.isDefault) return;
  // Services and packages using it fall back to the default; signed copies keep their own text.
  await prisma.contractTemplate.delete({ where: { id } });
  revalidatePath("/admin/contract");
  redirect("/admin/contract");
}
