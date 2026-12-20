import type { Metadata } from "next";
import { revalidatePath } from "next/cache";
import { photos } from "../../../../../prisma/photos";
import { ActionForm, type ActionState, SubmitButton } from "@/components/admin/action-form";
import { HeroPhotoPicker, type PickerGroup, type PickerPhoto } from "@/components/admin/hero-photo-picker";
import { PhotoField } from "@/components/admin/photo-field";
import { Card, Field, PageHeader } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { isHeroFilter } from "@/lib/hero-filters";
import { isPhotoUrl, PHOTO_URL_MESSAGE } from "@/lib/photo-url";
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
  const heroImage = s("heroImage", 1000);
  const aboutImage = s("aboutImage", 1000);
  for (const [label, url] of [["Home page photo", heroImage], ["About page portrait", aboutImage]] as const) {
    if (url && !isPhotoUrl(url)) return { ok: false, message: `${label}: ${PHOTO_URL_MESSAGE}`, at: Date.now() };
  }
  const percent = (k: string) => {
    const n = Math.round(Number(fd.get(k)));
    return Number.isFinite(n) ? Math.min(100, Math.max(0, n)) : 50;
  };
  const heroFilter = String(fd.get("heroFilter") ?? "none");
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
      heroImage,
      heroFocusX: percent("heroFocusX"),
      heroFocusY: percent("heroFocusY"),
      heroFilter: isHeroFilter(heroFilter) ? heroFilter : "none",
      aboutImage,
      aboutText: s("aboutText", 3000),
    },
  });
  revalidatePath("/", "layout");
  return { ok: true, message: "Settings saved.", at: Date.now() };
}

/** The photos the home page photo can be chosen from: each portfolio collection, then the rest of the studio's photos. */
async function heroPhotoGroups(): Promise<PickerGroup[]> {
  const collections = await prisma.portfolioCollection.findMany({
    orderBy: { sortOrder: "asc" },
    select: { title: true, coverImage: true, images: { orderBy: { sortOrder: "asc" }, select: { url: true, alt: true, width: true, height: true } } },
  });
  const library = new Map<string, PickerPhoto>(Object.values(photos).map((p) => [p.src, p]));
  const seen = new Set<string>();
  const photo = (src: string, alt?: string | null, width?: number, height?: number): PickerPhoto[] => {
    if (seen.has(src)) return [];
    seen.add(src);
    const p = library.get(src);
    return [{ src, alt: alt || p?.alt || "", width: width || p?.width || 0, height: height || p?.height || 0 }];
  };
  const groups = collections.map((c) => ({
    title: c.title,
    photos: [...photo(c.coverImage), ...c.images.flatMap((i) => photo(i.url, i.alt, i.width, i.height))],
  }));
  groups.push({ title: "More studio photos", photos: [...library.values()].flatMap((p) => photo(p.src)) });
  return groups.filter((g) => g.photos.length);
}

export default async function SettingsPage() {
  const [settings, groups, uploads] = await Promise.all([
    getSettings(),
    heroPhotoGroups(),
    prisma.upload.findMany({ orderBy: { createdAt: "desc" }, take: 200, select: { url: true, filename: true, width: true, height: true } }),
  ]);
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
        <Card title="About page">
          <div className="space-y-5">
            <PhotoField name="aboutImage" label="About page portrait" defaultValue={settings.aboutImage} />
            <Field label="About text" hint="Leave an empty line to start a new paragraph.">
              <textarea name="aboutText" className="field" rows={6} defaultValue={settings.aboutText ?? ""} />
            </Field>
          </div>
        </Card>
        <Card title="Home page photo" className="lg:col-span-2">
          <HeroPhotoPicker
            initial={{ src: settings.heroImage, focusX: settings.heroFocusX, focusY: settings.heroFocusY, filter: settings.heroFilter }}
            groups={groups}
            uploads={uploads.map((u) => ({ src: u.url, alt: u.filename ?? "Uploaded photo", width: u.width, height: u.height }))}
          />
        </Card>
        <div className="lg:col-span-2">
          <SubmitButton>Save settings</SubmitButton>
        </div>
      </ActionForm>
    </>
  );
}
