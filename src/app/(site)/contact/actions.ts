"use server";

import { z } from "zod";
import { prisma } from "@/lib/db";
import { notifyInquiryReceived } from "@/lib/email/notifications";
import { clientIp, consumeRateLimit } from "@/lib/rate-limit";

const schema = z.object({
  name: z.string().trim().min(2, "Please tell us your name").max(120),
  email: z.email("Please enter a valid email").max(200),
  phone: z.string().trim().max(40).optional(),
  service: z.string().trim().max(80).optional(),
  eventDate: z.string().trim().max(80).optional(),
  message: z.string().trim().min(10, "A few more words, please").max(4000),
  website: z.string().max(0).optional(), // honeypot
});

export type InquiryState = { ok: boolean; error?: string; fieldErrors?: Record<string, string>; values?: Record<string, string> };

export async function submitInquiry(_prev: InquiryState, formData: FormData): Promise<InquiryState> {
  const values = Object.fromEntries([...formData.entries()].filter(([k, v]) => typeof v === "string" && !k.startsWith("$")).map(([k, v]) => [k, String(v)]));
  const raw = Object.fromEntries([...formData.entries()].map(([k, v]) => [k, typeof v === "string" && v === "" ? undefined : v]));
  const parsed = schema.safeParse(raw);
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) fieldErrors[String(issue.path[0])] ??= issue.message;
    return { ok: false, values, fieldErrors };
  }
  const { website: _hp, ...data } = parsed.data;
  void _hp;
  // Each message triggers an auto-reply email, so cap how often one visitor can send.
  if (!(await consumeRateLimit(`inquiry:${await clientIp()}`, 5, 60 * 60 * 1000))) {
    return { ok: false, values, error: "You've sent several messages already — please try again in an hour, or email us directly." };
  }
  const inquiry = await prisma.inquiry.create({ data });
  // Auto-reply to the client + heads-up to the studio. Never throws; failures are kept for retry.
  await notifyInquiryReceived(inquiry.id);
  return { ok: true };
}
