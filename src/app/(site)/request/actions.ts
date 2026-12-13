"use server";

import { z } from "zod";
import { prisma } from "@/lib/db";
import { notifyInquiryReceived } from "@/lib/email/notifications";
import { serviceRequests } from "@/lib/public-catalog";
import { clientIp, consumeRateLimit } from "@/lib/rate-limit";
import { REQUEST_FIELDS, REQUEST_KIND, isRequestType } from "@/lib/request-forms";

export type RequestState = { ok: boolean; error?: string; fieldErrors?: Record<string, string>; values?: Record<string, string> };

const base = z.object({
  name: z.string().trim().min(2, "Please tell us your name").max(120),
  email: z.email("Please enter a valid email").max(200),
  phone: z.string().trim().max(40).optional(),
  message: z.string().trim().min(10, "A few more words, please").max(4000),
});

export async function submitRequest(_prev: RequestState, fd: FormData): Promise<RequestState> {
  const type = fd.get("type");
  // Sent back so the form keeps what was typed when something needs fixing.
  const values = Object.fromEntries([...fd.entries()].filter(([k, v]) => typeof v === "string" && !k.startsWith("$")).map(([k, v]) => [k, String(v)]));
  if (!isRequestType(type)) return { ok: false, error: "Unknown request type." };
  if (String(fd.get("website") ?? "") !== "") return { ok: true }; // honeypot

  const field = (k: string) => {
    const v = fd.get(k);
    return typeof v === "string" && v.trim() !== "" ? v.trim() : undefined;
  };
  const parsed = base.safeParse({ name: field("name") ?? "", email: field("email") ?? "", phone: field("phone"), message: field("message") ?? "" });
  const fieldErrors: Record<string, string> = {};
  if (!parsed.success) for (const issue of parsed.error.issues) fieldErrors[String(issue.path[0])] ??= issue.message;
  const defs = REQUEST_FIELDS[type];
  for (const d of defs) {
    const v = field(d.key);
    if (d.required && !v) fieldErrors[d.key] = "Please fill this in";
    if (v && v.length > 300) fieldErrors[d.key] = "Please keep this shorter";
    if (v && d.options && !d.options.includes(v)) fieldErrors[d.key] = "Please choose an option";
  }

  const service = field("serviceId")
    ? await prisma.serviceCategory.findFirst({ where: { id: field("serviceId"), status: { in: ["PUBLISHED", "HIDDEN"] } } })
    : null;
  if (field("serviceId") && !service) return { ok: false, values, error: "This service is no longer available." };
  if (service && !serviceRequests(service).some((r) => r.type === type)) return { ok: false, values, error: "This service doesn't take that kind of request." };
  if (!parsed.success || Object.keys(fieldErrors).length) return { ok: false, values, fieldErrors };

  if (!(await consumeRateLimit(`inquiry:${await clientIp()}`, 5, 60 * 60 * 1000))) {
    return { ok: false, values, error: "You've sent several requests already — please try again in an hour, or email us directly." };
  }

  const eventDate = defs.find((d) => d.eventDate);
  const inquiry = await prisma.inquiry.create({
    data: {
      kind: REQUEST_KIND[type],
      name: parsed.data.name,
      email: parsed.data.email.toLowerCase(),
      phone: parsed.data.phone ?? null,
      message: parsed.data.message,
      serviceId: service?.id ?? null,
      service: service?.name ?? null,
      eventDate: eventDate ? (field(eventDate.key) ?? null) : null,
      details: defs.filter((d) => !d.eventDate && field(d.key)).map((d) => ({ label: d.label, value: field(d.key)! })),
    },
  });
  await notifyInquiryReceived(inquiry.id);
  return { ok: true };
}
