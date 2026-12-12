import type { Metadata } from "next";
import { AdminNav } from "@/components/admin/admin-nav";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { getSettings } from "@/lib/settings";
import { logout } from "../actions";

export const metadata: Metadata = { title: { default: "Dashboard", template: "%s — Studio" }, robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const user = await requireAdmin();
  const [settings, newInquiries] = await Promise.all([getSettings(), prisma.inquiry.count({ where: { status: "NEW" } })]);

  return (
    <div className="min-h-screen bg-mist lg:grid lg:grid-cols-[252px_minmax(0,1fr)]">
      <AdminNav businessName={settings.businessName} userName={user.name} newInquiries={newInquiries} logout={logout} />
      <main className="min-w-0 px-5 py-8 md:px-8 lg:px-12 lg:py-12">
        <div className="mx-auto max-w-6xl">{children}</div>
      </main>
    </div>
  );
}
