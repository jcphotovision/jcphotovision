"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import {
  clearLoginFailures,
  createSession,
  destroySession,
  loginThrottled,
  recordLoginFailure,
  verifyPassword,
} from "@/lib/auth";
import { prisma } from "@/lib/db";

export type LoginState = { error?: string };

const schema = z.object({ email: z.email(), password: z.string().min(1) });

export async function login(_prev: LoginState, formData: FormData): Promise<LoginState> {
  const parsed = schema.safeParse({ email: formData.get("email"), password: formData.get("password") });
  if (!parsed.success) return { error: "Enter your email and password." };
  const email = parsed.data.email.toLowerCase();
  const ip = (await headers()).get("x-forwarded-for")?.split(",")[0] ?? "local";
  const key = `${ip}:${email}`;
  if (loginThrottled(key)) return { error: "Too many attempts. Please wait 15 minutes and try again." };

  const user = await prisma.user.findUnique({ where: { email } });
  const ok = user?.passwordHash && user.role === "ADMIN" && (await verifyPassword(parsed.data.password, user.passwordHash));
  if (!user || !ok) {
    recordLoginFailure(key);
    return { error: "That email and password don't match." };
  }
  clearLoginFailures(key);
  await createSession(user.id);
  redirect("/admin");
}

export async function logout() {
  await destroySession();
  redirect("/admin/login");
}
