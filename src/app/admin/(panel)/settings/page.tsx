import type { Metadata } from "next";
import { revalidatePath } from "next/cache";
import { ActionForm, type ActionState, SubmitButton } from "@/components/admin/action-form";
import { ImageUrlField } from "@/components/admin/image-url-field";
import { Card, Field, PageHeader } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { getSettings } from "@/lib/settings";

export const metadata: Metadata = { title: "Settings" };

const CURRENCIES = ["USD", "TWD", "CAD", "AUD", "EUR", "GBP", "SGD", "HKD", "NZD"];
const TIMEZONES = [
  "America/Los_Angeles",
  "America/Denver",
  "America/Chicago",
  "America/New_York",
  "America/Toronto",
  "Europe/London",
  "Europe/Paris",
  "Asia/Taipei",
  "Asia/Hong_Kong",
  "Asia/Singapore",
  "Asia/Tokyo",
  "Australia/Sydney",
  "Pacific/Auckland",
];

async function saveSettings(_prev: ActionState, fd: FormData): Promise<ActionState> {
  "use server";
  await requireAdmin();
  const s = (k: string, max = 300) => {
    const v = String(fd.get(k) ?? "").trim().slice(0, max);
    return v || null;
  };
  const currency = String(fd.get("currency"));
  const timezone = String(fd.get("timezone"));
  if (!CURRENCIES.includes(currency)) return { ok: false, message: "Unsupported currency.", at: Date.now() };
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: timezone });
  } catch {
    return { ok: false, message: "Unknown timezone.", at: Date.now() };
  }
  const businessName = s("businessName", 80);
  const email = s("email", 200);
  if (!businessName || !email) return { ok: false, message: "Studio name and email are required.", at: Date.now() };
  await prisma.businessSettings.update({
    where: { id: 1 },
    data: {
      businessName,
      email,
      tagline: s("tagline", 120) ?? "",
      phone: s("phone", 40),
      location: s("location", 120),
      instagram: s("instagram", 60)?.replace(/^@/, "") ?? null,
      currency,
      timezone,
      heroImage: s("heroImage", 1000),
      aboutImage: s("aboutImage", 1000),
      aboutText: s("aboutText", 3000),
    },
  });
  revalidatePath("/", "layout");
  return { ok: true, message: "Settings saved.", at: Date.now() };
}

export default async function SettingsPage() {
  const settings = await getSettings();
  return (
    <>
      <PageHeader title="Settings" description="Your studio details, as shown across the website." />
      <ActionForm action={saveSettings} className="grid gap-6 lg:grid-cols-2">
        <Card title="Studio">
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Studio name">
              <input name="businessName" className="field" defaultValue={settings.businessName} />
            </Field>
            <Field label="Tagline" hint="Shown above the home page headline">
              <input name="tagline" className="field" defaultValue={settings.tagline} />
            </Field>
            <Field label="Email">
              <input name="email" type="email" className="field" defaultValue={settings.email} />
            </Field>
            <Field label="Phone">
              <input name="phone" className="field" defaultValue={settings.phone ?? ""} />
            </Field>
            <Field label="Location">
              <input name="location" className="field" defaultValue={settings.location ?? ""} />
            </Field>
            <Field label="Instagram handle">
              <input name="instagram" className="field" defaultValue={settings.instagram ?? ""} />
            </Field>
            <Field label="Currency" hint="Applies to new prices and bookings">
              <select name="currency" className="field" defaultValue={settings.currency}>
                {CURRENCIES.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </Field>
            <Field label="Timezone">
              <select name="timezone" className="field" defaultValue={settings.timezone}>
                {[...new Set([settings.timezone, ...TIMEZONES])].map((t) => (
                  <option key={t} value={t}>{t.replace("_", " ")}</option>
                ))}
              </select>
            </Field>
          </div>
        </Card>
        <Card title="Website imagery & story">
          <div className="space-y-5">
            <ImageUrlField name="heroImage" label="Home page hero" defaultValue={settings.heroImage} />
            <ImageUrlField name="aboutImage" label="About page portrait" defaultValue={settings.aboutImage} />
            <Field label="About text">
              <textarea name="aboutText" className="field" rows={6} defaultValue={settings.aboutText ?? ""} />
            </Field>
          </div>
        </Card>
        <div className="lg:col-span-2">
          <SubmitButton>Save settings</SubmitButton>
        </div>
      </ActionForm>
    </>
  );
}
