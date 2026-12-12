"use server";

import { revalidatePath } from "next/cache";
import type { ActionState } from "@/components/admin/action-form";
import { requireAdmin } from "@/lib/auth";
import { deliverEmail, emailDeliveryEnabled } from "@/lib/email/send";
import { prisma } from "@/lib/db";

export async function retryEmail(_prev: ActionState, formData: FormData): Promise<ActionState> {
  await requireAdmin();
  const id = String(formData.get("id") ?? "");
  if (!emailDeliveryEnabled()) {
    return { ok: false, message: "Sending is off — add RESEND_API_KEY to your environment first.", at: Date.now() };
  }
  // A logged (dev) email becomes sendable once a provider is configured.
  await prisma.emailLog.updateMany({ where: { id, status: "LOGGED" }, data: { status: "QUEUED" } });
  const status = await deliverEmail(id);
  revalidatePath("/admin/emails");
  revalidatePath(`/admin/emails/${id}`);
  return status === "SENT"
    ? { ok: true, message: "Email sent.", at: Date.now() }
    : { ok: false, message: "Still couldn't send it — see the error below.", at: Date.now() };
}
