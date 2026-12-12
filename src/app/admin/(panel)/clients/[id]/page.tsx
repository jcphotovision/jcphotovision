import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { revalidatePath } from "next/cache";
import { ActionForm, type ActionState, SubmitButton } from "@/components/admin/action-form";
import { BookingStatusBadge, Card, Field, PageHeader, StatTile } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { formatMoney } from "@/lib/money";
import { getSettings } from "@/lib/settings";
import { formatDate, formatTime } from "@/lib/time";

export const metadata: Metadata = { title: "Client" };

async function saveClient(_prev: ActionState, fd: FormData): Promise<ActionState> {
  "use server";
  await requireAdmin();
  const id = String(fd.get("id"));
  const name = String(fd.get("name") ?? "").trim().slice(0, 120);
  if (name.length < 2) return { ok: false, message: "Name is required.", at: Date.now() };
  await prisma.client.update({
    where: { id },
    data: {
      name,
      phone: String(fd.get("phone") ?? "").trim().slice(0, 40) || null,
      notes: String(fd.get("notes") ?? "").slice(0, 5000) || null,
    },
  });
  revalidatePath(`/admin/clients/${id}`);
  return { ok: true, message: "Client saved.", at: Date.now() };
}

export default async function ClientPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const client = await prisma.client.findUnique({
    where: { id },
    include: {
      bookings: { orderBy: { startAt: "desc" } },
      payments: { where: { status: "SUCCEEDED" }, orderBy: { paidAt: "desc" } },
    },
  });
  if (!client) notFound();
  const settings = await getSettings();
  const tz = settings.timezone;
  const fmt = (c: number) => formatMoney(c, settings.currency);
  const paid = client.payments.reduce((s, p) => s + p.amount, 0);
  const due = client.bookings.filter((b) => b.status === "CONFIRMED").reduce((s, b) => s + Math.max(0, b.total - b.amountPaid), 0);

  return (
    <>
      <PageHeader back={{ href: "/admin/clients", label: "Clients" }} title={client.name} description={`Client since ${formatDate(client.createdAt, tz, "short")}`} />
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
        <StatTile label="Sessions" value={String(client.bookings.filter((b) => b.status !== "CANCELLED").length)} />
        <StatTile label="Lifetime value" value={fmt(paid)} />
        <StatTile label="Balance due" value={fmt(due)} />
      </div>
      <div className="mt-6 grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <Card title="Bookings" padded={false}>
          <ul className="divide-y divide-hairline">
            {client.bookings.map((b) => (
              <li key={b.id}>
                <Link href={`/admin/bookings/${b.id}`} className="flex items-center gap-4 px-6 py-4 hover:bg-mist/60">
                  <div className="min-w-0 flex-1">
                    <p className="font-medium">{b.packageName}</p>
                    <p className="text-[13px] text-muted">
                      {formatDate(b.startAt, tz, "medium")} · {formatTime(b.startAt, tz)} · {b.reference}
                    </p>
                  </div>
                  <BookingStatusBadge status={b.status} expired={!!b.holdExpiresAt && b.holdExpiresAt < new Date()} />
                  <span className="w-20 text-right text-[14px] tabular-nums">{fmt(b.total)}</span>
                </Link>
              </li>
            ))}
          </ul>
        </Card>
        <Card title="Contact & notes">
          <ActionForm action={saveClient}>
            <input type="hidden" name="id" value={client.id} />
            <div className="space-y-4">
              <Field label="Name">
                <input name="name" className="field" defaultValue={client.name} />
              </Field>
              <Field label="Email" hint="Email is used to match future bookings and can't be changed here.">
                <input className="field bg-mist" value={client.email} readOnly />
              </Field>
              <Field label="Phone">
                <input name="phone" className="field" defaultValue={client.phone ?? ""} />
              </Field>
              <Field label="Private notes">
                <textarea name="notes" className="field text-[14px]" rows={5} defaultValue={client.notes ?? ""} placeholder="Preferences, family names, favourite locations…" />
              </Field>
            </div>
            <SubmitButton className="mt-4">Save</SubmitButton>
          </ActionForm>
        </Card>
      </div>
    </>
  );
}
