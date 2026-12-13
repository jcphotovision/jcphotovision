"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { ActionState } from "@/components/admin/action-form";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { normalizeCode } from "@/lib/discounts";
import { toCents } from "@/lib/money";
import { getSettings } from "@/lib/settings";
import { addDaysToKey, zonedToUtc } from "@/lib/time";

const fail = (message: string): ActionState => ({ ok: false, message, at: Date.now() });
const day = (fd: FormData, k: string) => {
  const v = String(fd.get(k) ?? "").trim();
  return /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : null;
};

export async function saveDiscount(_prev: ActionState, fd: FormData): Promise<ActionState> {
  await requireAdmin();
  const id = String(fd.get("id") ?? "") || null;
  const settings = await getSettings();
  const code = normalizeCode(String(fd.get("code") ?? ""));
  if (!/^[A-Z0-9_-]{3,30}$/.test(code)) return fail("Use 3–30 letters, numbers, dashes or underscores for the code.");
  const type = fd.get("type") === "FIXED" ? "FIXED" : "PERCENT";
  const value = type === "FIXED" ? toCents(fd.get("value")) : parseInt(String(fd.get("value") ?? ""), 10);
  if (!Number.isFinite(value) || value <= 0 || (type === "PERCENT" && value > 100)) return fail(type === "PERCENT" ? "Enter a percentage between 1 and 100." : "Enter a valid amount.");
  const start = day(fd, "startsAt");
  const end = day(fd, "endsAt");
  if (start && end && end < start) return fail("The code must end after it starts.");
  const maxRaw = String(fd.get("maxRedemptions") ?? "").trim();
  const maxRedemptions = maxRaw ? parseInt(maxRaw, 10) : null;
  if (maxRedemptions !== null && (!Number.isFinite(maxRedemptions) || maxRedemptions < 1)) return fail("Maximum uses must be 1 or more, or empty for unlimited.");
  const appliesToAll = fd.get("scope") !== "some";
  const services = appliesToAll ? [] : fd.getAll("serviceIds").map((v) => ({ id: String(v) }));
  const packages = appliesToAll ? [] : fd.getAll("packageIds").map((v) => ({ id: String(v) }));
  if (!appliesToAll && services.length + packages.length === 0) return fail("Choose at least one service or package, or let the code apply to everything.");

  const clash = await prisma.discountCode.findFirst({ where: { code, NOT: id ? { id } : undefined } });
  if (clash) return fail(`The code ${code} already exists.`);
  const data = {
    code,
    description: String(fd.get("description") ?? "").trim().slice(0, 200) || null,
    type,
    value,
    startsAt: start ? zonedToUtc(start, "00:00", settings.timezone) : null,
    endsAt: end ? zonedToUtc(addDaysToKey(end, 1), "00:00", settings.timezone) : null,
    maxRedemptions,
    isActive: fd.get("isActive") === "on",
    appliesToAll,
  } as const;
  const saved = id
    ? await prisma.discountCode.update({ where: { id }, data: { ...data, services: { set: services }, packages: { set: packages } } })
    : await prisma.discountCode.create({ data: { ...data, services: { connect: services }, packages: { connect: packages } } });
  revalidatePath("/admin/discounts");
  if (!id) redirect(`/admin/discounts/${saved.id}`);
  return { ok: true, message: "Discount code saved.", at: Date.now() };
}

/** Codes that were used are switched off instead, so bookings keep the link. */
export async function deleteDiscount(id: string) {
  await requireAdmin();
  const used = await prisma.booking.count({ where: { discountCodeId: id } });
  if (used > 0) await prisma.discountCode.update({ where: { id }, data: { isActive: false } });
  else await prisma.discountCode.delete({ where: { id } });
  revalidatePath("/admin/discounts");
  redirect("/admin/discounts");
}
