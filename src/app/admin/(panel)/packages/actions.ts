"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import type { ActionState } from "@/components/admin/action-form";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { toCents } from "@/lib/money";
import { slugify } from "@/lib/utils";

const ok = (message: string): ActionState => ({ ok: true, message, at: Date.now() });
const fail = (message: string): ActionState => ({ ok: false, message, at: Date.now() });
const str = (fd: FormData, k: string) => {
  const v = fd.get(k);
  return typeof v === "string" && v.trim() !== "" ? v.trim() : undefined;
};
const bool = (fd: FormData, k: string) => fd.get(k) === "on";
const int = (fd: FormData, k: string, fallback = 0) => {
  const n = parseInt(String(fd.get(k) ?? ""), 10);
  return Number.isFinite(n) ? n : fallback;
};

function refreshSite() {
  revalidatePath("/", "layout");
}

// ─── Packages ──────────────────────────────────────────────────────────

const packageSchema = z.object({
  name: z.string().min(2).max(80),
  slug: z.string().regex(/^[a-z0-9-]+$/, "Slug may only contain lowercase letters, numbers and dashes").max(60),
  categoryId: z.string().min(1, "Choose a category"),
  subtitle: z.string().max(120).optional(),
  description: z.string().max(2000).optional(),
  price: z.number().int().min(0, "Enter a valid price"),
  durationMinutes: z.number().int().min(15, "Duration must be at least 15 minutes").max(24 * 60),
  depositType: z.enum(["PERCENT", "FIXED"]),
  depositValue: z.number().int().min(0),
  inclusions: z.string().max(4000),
  coverImage: z.url().optional(),
  isFeatured: z.boolean(),
  isActive: z.boolean(),
  sortOrder: z.number().int(),
  addOnIds: z.array(z.string()),
});

export async function savePackage(_prev: ActionState, fd: FormData): Promise<ActionState> {
  await requireAdmin();
  const id = str(fd, "id");
  const depositType = fd.get("depositType") === "FIXED" ? "FIXED" : "PERCENT";
  const parsed = packageSchema.safeParse({
    name: str(fd, "name") ?? "",
    slug: str(fd, "slug") ?? slugify(str(fd, "name") ?? ""),
    categoryId: str(fd, "categoryId") ?? "",
    subtitle: str(fd, "subtitle"),
    description: str(fd, "description"),
    price: toCents(fd.get("price")),
    durationMinutes: int(fd, "durationMinutes"),
    depositType,
    depositValue: depositType === "FIXED" ? toCents(fd.get("depositValue")) : int(fd, "depositValue"),
    inclusions: String(fd.get("inclusions") ?? ""),
    coverImage: str(fd, "coverImage"),
    isFeatured: bool(fd, "isFeatured"),
    isActive: bool(fd, "isActive"),
    sortOrder: int(fd, "sortOrder"),
    addOnIds: fd.getAll("addOnIds").map(String),
  });
  if (!parsed.success) return fail(parsed.error.issues[0].message);
  const { addOnIds, ...data } = parsed.data;
  if (data.depositType === "PERCENT" && data.depositValue > 100) return fail("Deposit percentage can't exceed 100%.");

  const clash = await prisma.package.findFirst({ where: { slug: data.slug, NOT: id ? { id } : undefined } });
  if (clash) return fail("Another package already uses that slug.");

  const links = addOnIds.map((a) => ({ id: a }));
  if (id) {
    await prisma.package.update({ where: { id }, data: { ...data, addOns: { set: links } } });
  } else {
    await prisma.package.create({ data: { ...data, addOns: { connect: links } } });
  }
  refreshSite();
  if (!id) redirect("/admin/packages");
  return ok("Package saved. Changes are live on the website.");
}

export async function deletePackage(id: string) {
  await requireAdmin();
  const count = await prisma.booking.count({ where: { packageId: id } });
  if (count > 0) {
    // Keep history intact — hide it instead.
    await prisma.package.update({ where: { id }, data: { isActive: false } });
  } else {
    await prisma.package.delete({ where: { id } });
  }
  refreshSite();
  redirect("/admin/packages");
}

// ─── Categories ────────────────────────────────────────────────────────

const categorySchema = z.object({
  name: z.string().min(2).max(80),
  slug: z.string().regex(/^[a-z0-9-]+$/, "Slug may only contain lowercase letters, numbers and dashes").max(60),
  tagline: z.string().max(140).optional(),
  description: z.string().max(1000).optional(),
  coverImage: z.url().optional(),
  sortOrder: z.number().int(),
  isActive: z.boolean(),
});

export async function saveCategory(_prev: ActionState, fd: FormData): Promise<ActionState> {
  await requireAdmin();
  const id = str(fd, "id");
  const parsed = categorySchema.safeParse({
    name: str(fd, "name") ?? "",
    slug: str(fd, "slug") ?? slugify(str(fd, "name") ?? ""),
    tagline: str(fd, "tagline"),
    description: str(fd, "description"),
    coverImage: str(fd, "coverImage"),
    sortOrder: int(fd, "sortOrder"),
    isActive: bool(fd, "isActive"),
  });
  if (!parsed.success) return fail(parsed.error.issues[0].message);
  const clash = await prisma.serviceCategory.findFirst({ where: { slug: parsed.data.slug, NOT: id ? { id } : undefined } });
  if (clash) return fail("Another category already uses that slug.");
  if (id) await prisma.serviceCategory.update({ where: { id }, data: parsed.data });
  else await prisma.serviceCategory.create({ data: parsed.data });
  refreshSite();
  if (!id) redirect("/admin/packages");
  return ok("Category saved.");
}

/**
 * Delete a category. Packages can't exist without a category, so any packages
 * in it are first moved to `moveTo`. Portfolio collections simply lose their category.
 */
export async function deleteCategory(_prev: ActionState, fd: FormData): Promise<ActionState> {
  await requireAdmin();
  const id = String(fd.get("id") ?? "");
  const moveTo = str(fd, "moveTo");
  const cat = await prisma.serviceCategory.findUnique({ where: { id }, include: { _count: { select: { packages: true } } } });
  if (!cat) return fail("Category not found.");

  if (cat._count.packages > 0) {
    if (!moveTo || moveTo === id) return fail("Choose where this category's packages should go first.");
    const target = await prisma.serviceCategory.findUnique({ where: { id: moveTo }, select: { id: true } });
    if (!target) return fail("The category you chose no longer exists.");
    await prisma.$transaction([
      prisma.package.updateMany({ where: { categoryId: id }, data: { categoryId: moveTo } }),
      prisma.serviceCategory.delete({ where: { id } }),
    ]);
  } else {
    await prisma.serviceCategory.delete({ where: { id } });
  }
  refreshSite();
  redirect("/admin/packages");
}

// ─── Add-ons ───────────────────────────────────────────────────────────

const addOnSchema = z.object({
  name: z.string().min(2).max(80),
  description: z.string().max(300).optional(),
  price: z.number().int().min(0, "Enter a valid price"),
  unitLabel: z.string().max(40).optional(),
  allowQuantity: z.boolean(),
  maxQuantity: z.number().int().min(1).max(100),
  isActive: z.boolean(),
  sortOrder: z.number().int(),
  packageIds: z.array(z.string()),
});

export async function saveAddOn(_prev: ActionState, fd: FormData): Promise<ActionState> {
  await requireAdmin();
  const id = str(fd, "id");
  const parsed = addOnSchema.safeParse({
    name: str(fd, "name") ?? "",
    description: str(fd, "description"),
    price: toCents(fd.get("price")),
    unitLabel: str(fd, "unitLabel"),
    allowQuantity: bool(fd, "allowQuantity"),
    maxQuantity: int(fd, "maxQuantity", 1),
    isActive: bool(fd, "isActive"),
    sortOrder: int(fd, "sortOrder"),
    packageIds: fd.getAll("packageIds").map(String),
  });
  if (!parsed.success) return fail(parsed.error.issues[0].message);
  const { packageIds, ...data } = parsed.data;
  const links = packageIds.map((p) => ({ id: p }));
  if (id) await prisma.addOn.update({ where: { id }, data: { ...data, packages: { set: links } } });
  else await prisma.addOn.create({ data: { ...data, packages: { connect: links } } });
  refreshSite();
  if (!id) redirect("/admin/add-ons");
  return ok("Add-on saved.");
}

export async function deleteAddOn(id: string) {
  await requireAdmin();
  await prisma.addOn.delete({ where: { id } });
  refreshSite();
  redirect("/admin/add-ons");
}
