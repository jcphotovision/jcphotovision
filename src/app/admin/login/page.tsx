import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { getSettings } from "@/lib/settings";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Studio login", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function LoginPage() {
  const user = await getCurrentUser();
  if (user?.role === "ADMIN") redirect("/admin");
  const settings = await getSettings();

  return (
    <main className="flex min-h-screen items-center justify-center bg-mist px-5">
      <div className="w-full max-w-sm">
        <div className="mb-10 text-center">
          <p className="font-serif text-3xl">{settings.businessName}</p>
          <p className="mt-1 text-[12px] tracking-[0.16em] text-faint uppercase">Studio dashboard</p>
        </div>
        <div className="rounded-3xl bg-white p-8 shadow-[0_24px_60px_-24px_rgba(0,0,0,0.15)]">
          <LoginForm />
        </div>
      </div>
    </main>
  );
}
