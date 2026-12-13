"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import type { ActionState } from "@/components/admin/action-form";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { toCents } from "@/lib/money";

const ok = (message: string): ActionState => ({ ok: true, message, at: Date.now() });
const fail = (message: string): ActionState => ({ ok: false, message, at: Date.now() });
const str = (fd: FormData, k: string) => {
  const v = fd.get(k);
  return typeof v === "string" && v.trim() !== "" ? v.trim() : undefined;
};
const int = (fd: FormData, k: string, fallback = 0) => {
  const n = parseInt(String(fd.get(k) ?? ""), 10);
  return Number.isFinite(n) ? n : fallback;
};

const addOnSchema = z.object({
  name: z.string().min(2).max(80),
  description: z.string().max(300).optional(),
  price: z.number({ error: "Enter a valid price" }).int().min(0, "Enter a valid price"),
  unitLabel: z.string().max(40).optional(),
  allowQuantity: z.boolean(),
  maxQuantity: z.number().int().min(1).max(100),
  isActive: z.boolean(),
  sortOrder: z.number().int(),
});

/** An add-on is offered on whole services and/or on individual packages. */
export async function saveAddOn(_prev: ActionState, fd: FormData): Promise<ActionState> {
  await requireAdmin();
  const id = str(fd, "id");
  const parsed = addOnSchema.safeParse({
    name: str(fd, "name") ?? "",
    description: str(fd, "description"),
    price: toCents(fd.get("price")),
    unitLabel: str(fd, "unitLabel"),
    allowQuantity: fd.get("allowQuantity") === "on",
    maxQuantity: int(fd, "maxQuantity", 1),
    isActive: fd.get("isActive") === "on",
    sortOrder: int(fd, "sortOrder"),
  });
  if (!parsed.success) return fail(parsed.error.issues[0].message);
  const services = fd.getAll("serviceIds").map((v) => ({ id: String(v) }));
  const packages = fd.getAll("packageIds").map((v) => ({ id: String(v) }));
  if (id) await prisma.addOn.update({ where: { id }, data: { ...parsed.data, services: { set: services }, packages: { set: packages } } });
  else await prisma.addOn.create({ data: { ...parsed.data, services: { connect: services }, packages: { connect: packages } } });
  revalidatePath("/", "layout");
  if (!id) redirect("/admin/add-ons");
  return ok("Add-on saved.");
}

export async function deleteAddOn(id: string) {
  await requireAdmin();
  await prisma.addOn.delete({ where: { id } });
  revalidatePath("/", "layout");
  redirect("/admin/add-ons");
}
