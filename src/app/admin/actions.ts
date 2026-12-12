"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { createSession, destroySession, verifyPassword } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { clearRateLimit, clientIp, consumeRateLimit, isRateLimited } from "@/lib/rate-limit";

export type LoginState = { error?: string };

const schema = z.object({ email: z.email(), password: z.string().min(1) });

const MAX_FAILURES = 5;
const WINDOW_MS = 15 * 60 * 1000;

export async function login(_prev: LoginState, formData: FormData): Promise<LoginState> {
  const parsed = schema.safeParse({ email: formData.get("email"), password: formData.get("password") });
  if (!parsed.success) return { error: "Enter your email and password." };
  const email = parsed.data.email.toLowerCase();
  // Stored in the database so the limit holds across serverless instances.
  const key = `login:${await clientIp()}:${email}`;
  if (await isRateLimited(key, MAX_FAILURES)) return { error: "Too many attempts. Please wait 15 minutes and try again." };

  const user = await prisma.user.findUnique({ where: { email } });
  const ok = user?.passwordHash && user.role === "ADMIN" && (await verifyPassword(parsed.data.password, user.passwordHash));
  if (!user || !ok) {
    await consumeRateLimit(key, MAX_FAILURES, WINDOW_MS);
    return { error: "That email and password don't match." };
  }
  await clearRateLimit(key);
  await createSession(user.id);
  redirect("/admin");
}

export async function logout() {
  await destroySession();
  redirect("/admin/login");
}
