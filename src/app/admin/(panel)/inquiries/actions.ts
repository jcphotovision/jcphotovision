"use server";

import { randomBytes } from "crypto";
import { revalidatePath } from "next/cache";
import type { ActionState } from "@/components/admin/action-form";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { notifyCustomOffer, notifyRequestDeclined } from "@/lib/email/notifications";
import { toCents } from "@/lib/money";
import { getSettings } from "@/lib/settings";
import { addDaysToKey, zonedToUtc } from "@/lib/time";

const ok = (message: string): ActionState => ({ ok: true, message, at: Date.now() });
const fail = (message: string): ActionState => ({ ok: false, message, at: Date.now() });

function refresh(inquiryId?: string | null) {
  revalidatePath("/admin", "layout");
  if (inquiryId) revalidatePath(`/admin/inquiries/${inquiryId}`);
}

export async function setInquiryStatus(id: string, status: "NEW" | "REPLIED" | "ARCHIVED" | "APPROVED") {
  await requireAdmin();
  await prisma.inquiry.update({ where: { id }, data: { status } });
  refresh(id);
}

export async function declineInquiry(_prev: ActionState, fd: FormData): Promise<ActionState> {
  await requireAdmin();
  const id = String(fd.get("inquiryId") ?? "");
  const message = String(fd.get("message") ?? "").trim().slice(0, 2000) || null;
  await prisma.inquiry.update({ where: { id }, data: { status: "DECLINED" } });
  if (fd.get("notify") === "on") await notifyRequestDeclined(id, message);
  refresh(id);
  return ok(fd.get("notify") === "on" ? "Declined — the client has been emailed." : "Marked as declined.");
}

/**
 * A custom offer: a one-off price for a quote or collaboration. The client gets a private
 * link to pick a date, sign and pay — the same flow as a normal booking.
 */
export async function createOffer(_prev: ActionState, fd: FormData): Promise<ActionState> {
  await requireAdmin();
  const settings = await getSettings();
  const inquiryId = String(fd.get("inquiryId") ?? "") || null;
  const serviceId = String(fd.get("serviceId") ?? "") || null;
  const title = String(fd.get("title") ?? "").trim().slice(0, 120);
  const description = String(fd.get("description") ?? "").trim().slice(0, 3000) || null;
  const clientName = String(fd.get("clientName") ?? "").trim().slice(0, 120);
  const clientEmail = String(fd.get("clientEmail") ?? "").trim().toLowerCase().slice(0, 200);
  const price = toCents(fd.get("price"));
  const durationMinutes = parseInt(String(fd.get("durationMinutes") ?? ""), 10);
  const durationLabel = String(fd.get("durationLabel") ?? "").trim().slice(0, 40) || null;
  const depositType = fd.get("depositType") === "PERCENT" ? "PERCENT" : "FIXED";
  const depositValue = depositType === "FIXED" ? toCents(fd.get("depositValue")) : parseInt(String(fd.get("depositValue") ?? ""), 10);
  const expires = String(fd.get("expiresAt") ?? "").trim();

  if (title.length < 2) return fail("Give the offer a title.");
  if (clientName.length < 2 || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(clientEmail)) return fail("Check the client's name and email.");
  if (!Number.isFinite(price) || price < 0) return fail("Enter a valid price (0 for an unpaid collaboration).");
  if (!Number.isFinite(durationMinutes) || durationMinutes < 10 || durationMinutes > 24 * 60) return fail("Enter the session length in minutes.");
  if (!Number.isFinite(depositValue) || depositValue < 0 || (depositType === "PERCENT" && depositValue > 100)) return fail("Enter a valid deposit.");
  if (expires && !/^\d{4}-\d{2}-\d{2}$/.test(expires)) return fail("Choose a valid expiry date.");

  const offer = await prisma.customOffer.create({
    data: {
      token: randomBytes(18).toString("base64url"),
      inquiryId,
      serviceId,
      clientName,
      clientEmail,
      title,
      description,
      price,
      durationMinutes,
      durationLabel,
      depositType,
      depositValue,
      expiresAt: expires ? zonedToUtc(addDaysToKey(expires, 1), "00:00", settings.timezone) : null,
    },
  });
  if (inquiryId) await prisma.inquiry.update({ where: { id: inquiryId }, data: { status: "APPROVED" } });
  if (fd.get("notify") === "on") await notifyCustomOffer(offer.id);
  refresh(inquiryId);
  return ok(fd.get("notify") === "on" ? `Offer sent to ${clientEmail}.` : "Offer created — copy the link below to share it.");
}

export async function resendOffer(id: string) {
  await requireAdmin();
  const offer = await prisma.customOffer.findUnique({ where: { id } });
  if (!offer || offer.status !== "SENT") return;
  await notifyCustomOffer(id, true);
  refresh(offer.inquiryId);
}

export async function withdrawOffer(id: string) {
  await requireAdmin();
  const offer = await prisma.customOffer.update({ where: { id }, data: { status: "WITHDRAWN" } });
  refresh(offer.inquiryId);
}
