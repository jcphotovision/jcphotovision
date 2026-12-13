"use server";

import { revalidatePath } from "next/cache";
import type { ActionState } from "@/components/admin/action-form";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { parseWeeklyHours } from "@/lib/hours";

const ok = (message: string): ActionState => ({ ok: true, message, at: Date.now() });
const fail = (message: string): ActionState => ({ ok: false, message, at: Date.now() });

export async function saveWeeklyHours(_prev: ActionState, fd: FormData): Promise<ActionState> {
  await requireAdmin();
  const parsed = parseWeeklyHours(fd);
  if (!parsed.ok) return fail(parsed.error);
  // Studio hours only — services with their own hours keep them.
  await prisma.$transaction([
    prisma.availabilityRule.deleteMany({ where: { serviceId: null } }),
    prisma.availabilityRule.createMany({ data: parsed.rules }),
  ]);
  revalidatePath("/admin/availability");
  return ok("Weekly hours saved.");
}

export async function saveBookingRules(_prev: ActionState, fd: FormData): Promise<ActionState> {
  await requireAdmin();
  const n = (k: string, min: number, max: number) => {
    const v = parseInt(String(fd.get(k) ?? ""), 10);
    return Number.isFinite(v) ? Math.min(Math.max(v, min), max) : min;
  };
  await prisma.businessSettings.update({
    where: { id: 1 },
    data: {
      slotIntervalMinutes: n("slotIntervalMinutes", 5, 240),
      bufferMinutes: n("bufferMinutes", 0, 480),
      minNoticeHours: n("minNoticeHours", 0, 24 * 60),
      maxAdvanceDays: n("maxAdvanceDays", 1, 730),
      holdMinutes: n("holdMinutes", 10, 180),
    },
  });
  revalidatePath("/admin/availability");
  return ok("Booking rules saved.");
}

export async function addBlockedDate(_prev: ActionState, fd: FormData): Promise<ActionState> {
  await requireAdmin();
  const from = String(fd.get("date") ?? "");
  const to = String(fd.get("until") ?? "") || from;
  const reason = String(fd.get("reason") ?? "").trim().slice(0, 120) || null;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(from) || !/^\d{4}-\d{2}-\d{2}$/.test(to) || to < from) return fail("Choose a valid date range.");
  const dates: string[] = [];
  for (let d = new Date(`${from}T12:00:00Z`); d.toISOString().slice(0, 10) <= to && dates.length < 120; d.setUTCDate(d.getUTCDate() + 1)) {
    dates.push(d.toISOString().slice(0, 10));
  }
  for (const date of dates) {
    await prisma.blockedDate.upsert({ where: { date }, update: { reason }, create: { date, reason } });
  }
  revalidatePath("/admin/availability");
  return ok(dates.length === 1 ? "Date blocked." : `${dates.length} dates blocked.`);
}

export async function removeBlockedDate(id: string) {
  await requireAdmin();
  await prisma.blockedDate.delete({ where: { id } });
  revalidatePath("/admin/availability");
}
