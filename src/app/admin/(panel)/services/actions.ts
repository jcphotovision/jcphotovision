"use server";

import { revalidatePath } from "next/cache";
import { isPhotoUrl, PHOTO_URL_MESSAGE } from "@/lib/photo-url";
import { redirect } from "next/navigation";
import { z } from "zod";
import type { ActionState } from "@/components/admin/action-form";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { parseWeeklyHours } from "@/lib/hours";
import { toCents } from "@/lib/money";
import { getSettings } from "@/lib/settings";
import { addDaysToKey, zonedToUtc } from "@/lib/time";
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
/** Optional whole number: blank → null (e.g. "edited images" not decided yet). */
const optInt = (fd: FormData, k: string) => {
  const raw = String(fd.get(k) ?? "").trim();
  if (raw === "") return null;
  const n = parseInt(raw, 10);
  return Number.isFinite(n) && n >= 0 ? n : NaN;
};
/** A date input (YYYY-MM-DD) interpreted in the studio's time zone at the start or end of the day. */
const optDate = (fd: FormData, k: string) => {
  const raw = String(fd.get(k) ?? "").trim();
  return /^\d{4}-\d{2}-\d{2}$/.test(raw) ? raw : null;
};
const ids = (fd: FormData, k: string) => fd.getAll(k).map(String).filter(Boolean);
const SLUG = z.string().regex(/^[a-z0-9-]+$/, "The URL slug may only contain lowercase letters, numbers and dashes").min(2).max(60);

function refresh(serviceId?: string) {
  revalidatePath("/", "layout");
  revalidatePath("/admin/services");
  if (serviceId) revalidatePath(`/admin/services/${serviceId}`);
}

async function uniqueSlug(base: string, taken: (slug: string) => Promise<boolean>) {
  let slug = base.slice(0, 54);
  for (let i = 2; await taken(slug); i++) slug = `${base.slice(0, 54)}-${i}`;
  return slug;
}

// ─── Services ──────────────────────────────────────────────────────────

const serviceSchema = z.object({
  name: z.string().min(2, "Give the service a name").max(80),
  slug: SLUG,
  tagline: z.string().max(140).nullable(),
  description: z.string().max(2000).nullable(),
  coverImage: z.string().refine(isPhotoUrl, PHOTO_URL_MESSAGE).nullable(),
  status: z.enum(["DRAFT", "PUBLISHED", "HIDDEN", "ARCHIVED"]),
  mode: z.enum(["BOOKABLE", "CONSULTATION_ONLY", "QUOTE_ONLY"]),
  bookingMode: z.enum(["INSTANT", "APPROVAL"]),
  allowQuoteRequests: z.boolean(),
  allowConsultationRequests: z.boolean(),
  allowCollaborationRequests: z.boolean(),
  contractTemplateId: z.string().nullable(),
});

export async function saveService(_prev: ActionState, fd: FormData): Promise<ActionState> {
  await requireAdmin();
  const id = str(fd, "id");
  const parsed = serviceSchema.safeParse({
    name: str(fd, "name") ?? "",
    slug: str(fd, "slug") ?? slugify(str(fd, "name") ?? ""),
    tagline: str(fd, "tagline") ?? null,
    description: str(fd, "description") ?? null,
    coverImage: str(fd, "coverImage") ?? null,
    status: fd.get("status") ?? "DRAFT",
    mode: fd.get("mode") ?? "BOOKABLE",
    bookingMode: fd.get("bookingMode") ?? "INSTANT",
    allowQuoteRequests: bool(fd, "allowQuoteRequests"),
    allowConsultationRequests: bool(fd, "allowConsultationRequests"),
    allowCollaborationRequests: bool(fd, "allowCollaborationRequests"),
    contractTemplateId: str(fd, "contractTemplateId") ?? null,
  });
  if (!parsed.success) return fail(parsed.error.issues[0].message);
  const data = parsed.data;
  const clash = await prisma.serviceCategory.findFirst({ where: { slug: data.slug, NOT: id ? { id } : undefined } });
  if (clash) return fail(`Another service already uses the URL /services/${data.slug}.`);
  const addOns = ids(fd, "addOnIds").map((x) => ({ id: x }));
  const questionnaires = ids(fd, "questionnaireIds").map((x) => ({ id: x }));

  if (id) {
    await prisma.serviceCategory.update({ where: { id }, data: { ...data, addOns: { set: addOns }, questionnaires: { set: questionnaires } } });
    refresh(id);
    return ok(data.status === "PUBLISHED" ? "Service saved — changes are live." : "Service saved.");
  }
  const last = await prisma.serviceCategory.aggregate({ _max: { sortOrder: true } });
  const created = await prisma.serviceCategory.create({
    data: { ...data, sortOrder: (last._max.sortOrder ?? 0) + 1, addOns: { connect: addOns }, questionnaires: { connect: questionnaires } },
  });
  refresh();
  redirect(`/admin/services/${created.id}`);
}

export async function setServiceStatus(id: string, status: "DRAFT" | "PUBLISHED" | "HIDDEN" | "ARCHIVED") {
  await requireAdmin();
  await prisma.serviceCategory.update({ where: { id }, data: { status } });
  refresh(id);
}

/** Copy a service with its packages, add-ons, questionnaires and hours — as a Draft. */
export async function duplicateService(id: string) {
  await requireAdmin();
  const s = await prisma.serviceCategory.findUnique({
    where: { id },
    include: {
      packages: { include: { addOns: { select: { id: true } }, questionnaires: { select: { id: true } }, discountCodes: { select: { id: true } } } },
      addOns: { select: { id: true } },
      questionnaires: { select: { id: true } },
      availability: true,
    },
  });
  if (!s) return;
  const slug = await uniqueSlug(`${s.slug}-copy`, async (x) => !!(await prisma.serviceCategory.findUnique({ where: { slug: x }, select: { id: true } })));
  const last = await prisma.serviceCategory.aggregate({ _max: { sortOrder: true } });
  const copy = await prisma.$transaction(async (tx) => {
    const created = await tx.serviceCategory.create({
      data: {
        slug,
        name: `${s.name} (copy)`,
        tagline: s.tagline,
        description: s.description,
        coverImage: s.coverImage,
        sortOrder: (last._max.sortOrder ?? 0) + 1,
        status: "DRAFT",
        mode: s.mode,
        bookingMode: s.bookingMode,
        allowQuoteRequests: s.allowQuoteRequests,
        allowConsultationRequests: s.allowConsultationRequests,
        allowCollaborationRequests: s.allowCollaborationRequests,
        customAvailability: s.customAvailability,
        contractTemplateId: s.contractTemplateId,
        addOns: { connect: s.addOns },
        questionnaires: { connect: s.questionnaires },
        availability: { create: s.availability.map((r) => ({ weekday: r.weekday, startTime: r.startTime, endTime: r.endTime, isActive: r.isActive })) },
      },
    });
    for (const p of s.packages) {
      const pslug = await uniqueSlug(`${slug}-${p.slug.split("-").pop()}`, async (x) => !!(await tx.package.findUnique({ where: { slug: x }, select: { id: true } })));
      await tx.package.create({ data: packageCopy(p, created.id, pslug, p.name) });
    }
    return created;
  });
  refresh();
  redirect(`/admin/services/${copy.id}`);
}

type PackageRow = Awaited<ReturnType<typeof prisma.package.findUniqueOrThrow>> & {
  addOns: { id: string }[];
  questionnaires: { id: string }[];
  discountCodes: { id: string }[];
};

function packageCopy(p: PackageRow, categoryId: string, slug: string, name: string) {
  return {
    slug,
    categoryId,
    name,
    subtitle: p.subtitle,
    description: p.description,
    price: p.price,
    durationMinutes: p.durationMinutes,
    durationLabel: p.durationLabel,
    useDefaultDeposit: p.useDefaultDeposit,
    depositType: p.depositType,
    depositValue: p.depositValue,
    inclusions: p.inclusions,
    editedImages: p.editedImages,
    outfitChanges: p.outfitChanges,
    backdropChanges: p.backdropChanges,
    locationCount: p.locationCount,
    salePrice: p.salePrice,
    saleLabel: p.saleLabel,
    saleStartsAt: p.saleStartsAt,
    saleEndsAt: p.saleEndsAt,
    bookingMode: p.bookingMode,
    contractTemplateId: p.contractTemplateId,
    coverImage: p.coverImage,
    isFeatured: false,
    isActive: p.isActive,
    sortOrder: p.sortOrder,
    addOns: { connect: p.addOns },
    questionnaires: { connect: p.questionnaires },
    discountCodes: { connect: p.discountCodes },
  };
}

/** Move a service one place up or down in the list. */
export async function moveService(id: string, direction: "up" | "down") {
  await requireAdmin();
  const all = await prisma.serviceCategory.findMany({ orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }], select: { id: true } });
  const i = all.findIndex((s) => s.id === id);
  const j = direction === "up" ? i - 1 : i + 1;
  if (i < 0 || j < 0 || j >= all.length) return;
  [all[i], all[j]] = [all[j], all[i]];
  await prisma.$transaction(all.map((s, idx) => prisma.serviceCategory.update({ where: { id: s.id }, data: { sortOrder: idx + 1 } })));
  refresh();
}

/** Delete a service with no booking history; otherwise it is archived. */
export async function deleteService(id: string) {
  await requireAdmin();
  const s = await prisma.serviceCategory.findUnique({ where: { id }, include: { packages: { select: { id: true, _count: { select: { bookings: true } } } } } });
  if (!s) return;
  const booked = s.packages.some((p) => p._count.bookings > 0) || (await prisma.booking.count({ where: { serviceId: id } })) > 0;
  if (booked) {
    await prisma.serviceCategory.update({ where: { id }, data: { status: "ARCHIVED" } });
    refresh(id);
    redirect(`/admin/services/${id}`);
  }
  await prisma.$transaction([prisma.package.deleteMany({ where: { categoryId: id } }), prisma.serviceCategory.delete({ where: { id } })]);
  refresh();
  redirect("/admin/services");
}

export async function saveServiceHours(_prev: ActionState, fd: FormData): Promise<ActionState> {
  await requireAdmin();
  const serviceId = String(fd.get("serviceId") ?? "");
  const custom = bool(fd, "customAvailability");
  const parsed = parseWeeklyHours(fd);
  if (custom && !parsed.ok) return fail(parsed.error);
  if (custom && parsed.ok && parsed.rules.length === 0) return fail("Open at least one day, or switch back to the studio hours.");
  await prisma.$transaction([
    prisma.serviceCategory.update({ where: { id: serviceId }, data: { customAvailability: custom } }),
    prisma.availabilityRule.deleteMany({ where: { serviceId } }),
    ...(custom && parsed.ok ? [prisma.availabilityRule.createMany({ data: parsed.rules.map((r) => ({ ...r, serviceId })) })] : []),
  ]);
  refresh(serviceId);
  return ok(custom ? "This service now uses its own hours." : "This service uses the studio hours.");
}

// ─── Packages ──────────────────────────────────────────────────────────

const packageSchema = z.object({
  categoryId: z.string().min(1),
  name: z.string().min(2, "Give the package a name").max(80),
  slug: SLUG,
  subtitle: z.string().max(140).nullable(),
  description: z.string().max(2000).nullable(),
  inclusions: z.string().max(4000),
  coverImage: z.string().refine(isPhotoUrl, PHOTO_URL_MESSAGE).nullable(),
  price: z.number({ error: "Enter a valid price" }).int().min(0, "Enter a valid price"),
  durationMinutes: z.number().int().min(10, "The session must be at least 10 minutes").max(24 * 60, "The session can't be longer than 24 hours"),
  durationLabel: z.string().max(40).nullable(),
  useDefaultDeposit: z.boolean(),
  depositType: z.enum(["PERCENT", "FIXED"]),
  depositValue: z.number({ error: "Enter a valid deposit" }).int().min(0, "Enter a valid deposit"),
  editedImages: z.number({ error: "Edited images must be a whole number" }).int().max(10_000).nullable(),
  outfitChanges: z.number({ error: "Outfit changes must be a whole number" }).int().max(100).nullable(),
  backdropChanges: z.number({ error: "Backdrop changes must be a whole number" }).int().max(100).nullable(),
  locationCount: z.number({ error: "Locations must be a whole number" }).int().max(100).nullable(),
  salePrice: z.number({ error: "Enter a valid promotional price" }).int().min(0).nullable(),
  saleLabel: z.string().max(40).nullable(),
  bookingMode: z.enum(["INSTANT", "APPROVAL"]).nullable(),
  contractTemplateId: z.string().nullable(),
  isActive: z.boolean(),
  isFeatured: z.boolean(),
});

export async function savePackage(_prev: ActionState, fd: FormData): Promise<ActionState> {
  await requireAdmin();
  const id = str(fd, "id");
  const settings = await getSettings();
  const depositType = fd.get("depositType") === "PERCENT" ? "PERCENT" : "FIXED";
  const salePriceRaw = str(fd, "salePrice");
  const name = str(fd, "name") ?? "";
  const categoryId = str(fd, "categoryId") ?? "";
  const service = await prisma.serviceCategory.findUnique({ where: { id: categoryId }, select: { slug: true } });
  if (!service) return fail("Choose a service for this package.");
  const parsed = packageSchema.safeParse({
    categoryId,
    name,
    slug: str(fd, "slug") ?? slugify(`${service.slug}-${name}`),
    subtitle: str(fd, "subtitle") ?? null,
    description: str(fd, "description") ?? null,
    inclusions: String(fd.get("inclusions") ?? "").trim(),
    coverImage: str(fd, "coverImage") ?? null,
    price: toCents(fd.get("price")),
    durationMinutes: int(fd, "durationMinutes"),
    durationLabel: str(fd, "durationLabel") ?? null,
    useDefaultDeposit: fd.get("depositMode") !== "custom",
    depositType,
    depositValue: depositType === "FIXED" ? toCents(fd.get("depositValue")) : int(fd, "depositValue", -1),
    editedImages: optInt(fd, "editedImages"),
    outfitChanges: optInt(fd, "outfitChanges"),
    backdropChanges: optInt(fd, "backdropChanges"),
    locationCount: optInt(fd, "locationCount"),
    salePrice: salePriceRaw ? toCents(salePriceRaw) : null,
    saleLabel: str(fd, "saleLabel") ?? null,
    bookingMode: (str(fd, "bookingMode") as "INSTANT" | "APPROVAL" | undefined) ?? null,
    contractTemplateId: str(fd, "contractTemplateId") ?? null,
    isActive: bool(fd, "isActive"),
    isFeatured: bool(fd, "isFeatured"),
  });
  if (!parsed.success) return fail(parsed.error.issues[0].message);
  const data = parsed.data;
  if (!data.useDefaultDeposit && data.depositType === "PERCENT" && data.depositValue > 100) return fail("A percentage deposit can't be more than 100%.");
  if (data.salePrice != null && data.salePrice >= data.price) return fail("The promotional price must be lower than the regular price.");

  const saleStart = optDate(fd, "saleStartsAt");
  const saleEnd = optDate(fd, "saleEndsAt");
  if (saleStart && saleEnd && saleEnd < saleStart) return fail("The promotion must end after it starts.");
  const saleStartsAt = data.salePrice != null && saleStart ? zonedToUtc(saleStart, "00:00", settings.timezone) : null;
  const saleEndsAt = data.salePrice != null && saleEnd ? zonedToUtc(addDaysToKey(saleEnd, 1), "00:00", settings.timezone) : null;

  const clash = await prisma.package.findFirst({ where: { slug: data.slug, NOT: id ? { id } : undefined } });
  if (clash) return fail("Another package already uses that URL slug.");
  const addOns = ids(fd, "addOnIds").map((x) => ({ id: x }));
  const questionnaires = ids(fd, "questionnaireIds").map((x) => ({ id: x }));
  const full = { ...data, saleStartsAt, saleEndsAt, saleLabel: data.salePrice != null ? data.saleLabel : null };

  if (id) {
    await prisma.package.update({ where: { id }, data: { ...full, addOns: { set: addOns }, questionnaires: { set: questionnaires } } });
    refresh(data.categoryId);
    return ok("Package saved.");
  }
  const last = await prisma.package.aggregate({ where: { categoryId: data.categoryId }, _max: { sortOrder: true } });
  await prisma.package.create({ data: { ...full, sortOrder: (last._max.sortOrder ?? 0) + 1, addOns: { connect: addOns }, questionnaires: { connect: questionnaires } } });
  refresh(data.categoryId);
  redirect(`/admin/services/${data.categoryId}`);
}

export async function togglePackage(id: string) {
  await requireAdmin();
  const p = await prisma.package.findUnique({ where: { id }, select: { isActive: true, categoryId: true } });
  if (!p) return;
  await prisma.package.update({ where: { id }, data: { isActive: !p.isActive } });
  refresh(p.categoryId);
}

export async function movePackage(id: string, direction: "up" | "down") {
  await requireAdmin();
  const p = await prisma.package.findUnique({ where: { id }, select: { categoryId: true } });
  if (!p) return;
  const all = await prisma.package.findMany({ where: { categoryId: p.categoryId }, orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }], select: { id: true } });
  const i = all.findIndex((x) => x.id === id);
  const j = direction === "up" ? i - 1 : i + 1;
  if (i < 0 || j < 0 || j >= all.length) return;
  [all[i], all[j]] = [all[j], all[i]];
  await prisma.$transaction(all.map((x, idx) => prisma.package.update({ where: { id: x.id }, data: { sortOrder: idx + 1 } })));
  refresh(p.categoryId);
}

export async function duplicatePackage(id: string) {
  await requireAdmin();
  const p = await prisma.package.findUnique({
    where: { id },
    include: { addOns: { select: { id: true } }, questionnaires: { select: { id: true } }, discountCodes: { select: { id: true } } },
  });
  if (!p) return;
  const slug = await uniqueSlug(`${p.slug}-copy`, async (x) => !!(await prisma.package.findUnique({ where: { slug: x }, select: { id: true } })));
  const last = await prisma.package.aggregate({ where: { categoryId: p.categoryId }, _max: { sortOrder: true } });
  const copy = await prisma.package.create({
    data: { ...packageCopy(p, p.categoryId, slug, `${p.name} (copy)`), isActive: false, sortOrder: (last._max.sortOrder ?? 0) + 1 },
  });
  refresh(p.categoryId);
  redirect(`/admin/services/packages/${copy.id}`);
}

/** Delete a package with no bookings; otherwise it is switched off so past bookings keep their record. */
export async function deletePackage(id: string) {
  await requireAdmin();
  const p = await prisma.package.findUnique({ where: { id }, select: { categoryId: true, _count: { select: { bookings: true } } } });
  if (!p) return;
  if (p._count.bookings > 0) await prisma.package.update({ where: { id }, data: { isActive: false } });
  else await prisma.package.delete({ where: { id } });
  refresh(p.categoryId);
  redirect(`/admin/services/${p.categoryId}`);
}

// ─── Studio defaults ───────────────────────────────────────────────────

export async function saveBookingDefaults(_prev: ActionState, fd: FormData): Promise<ActionState> {
  await requireAdmin();
  const type = fd.get("defaultDepositType") === "PERCENT" ? "PERCENT" : "FIXED";
  const value = type === "FIXED" ? toCents(fd.get("defaultDepositValue")) : int(fd, "defaultDepositValue", -1);
  if (!Number.isFinite(value) || value < 0 || (type === "PERCENT" && value > 100)) return fail("Enter a valid default deposit.");
  const hours = Math.min(Math.max(int(fd, "approvalPaymentHours", 72), 1), 24 * 14);
  await prisma.businessSettings.update({ where: { id: 1 }, data: { defaultDepositType: type, defaultDepositValue: value, approvalPaymentHours: hours } });
  refresh();
  return ok("Defaults saved. Packages set to “studio default” use the new deposit.");
}
