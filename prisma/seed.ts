/* The studio's starting data: settings, the admin account, opening hours, add-ons, the service
 * catalogue, the portfolio (the studio's own photography: prisma/photos.ts, served from public/photos)
 * and the default contract. Runs automatically on Vercel builds (only when the database is empty) and
 * locally via `npm run db:seed`. Fake sample clients, bookings and inquiries are added only when
 * SEED_SAMPLE_CLIENTS=1 (local testing). */
import { PrismaClient, type Prisma } from "@prisma/client";
import bcrypt from "bcryptjs";
import { createHash } from "crypto";
import { CATALOG_VERSION, DEFAULT_QUESTIONNAIRE, installDefaultCatalog, type InstalledPackage } from "./catalog";
import { photos } from "./photos";
import { installDefaultPortfolio } from "./portfolio";
import { renderContract } from "../src/lib/contract";
import { databaseUrl } from "../src/lib/database-url";
import { generateReference } from "../src/lib/reference";
import { addDaysToKey, formatDate, formatTime, todayKey, weekdayOfKey, zonedToUtc } from "../src/lib/time";

try {
  process.loadEnvFile();
} catch {
  /* .env is optional */
}

const prisma = new PrismaClient({ datasourceUrl: databaseUrl() });
/** Inside main() every write goes through the transaction, so a failed seed leaves nothing behind. */
let db: Prisma.TransactionClient = prisma;
const TZ = "America/New_York";
const usd = (dollars: number) => dollars * 100;

async function main(adminEmail: string, passwordHash: string) {
  // ─── Settings & admin ────────────────────────────────────────────────
  await db.businessSettings.create({
    data: {
      id: 1,
      businessName: "Jcphotovision",
      tagline: "Editorial portrait photography",
      email: "jcphotovision02@gmail.com",
      phone: "+1 (850) 559-5972",
      location: "Tallahassee, Florida",
      instagram: "jcphotovision",
      currency: "USD",
      timezone: TZ,
      slotIntervalMinutes: 30,
      bufferMinutes: 30,
      minNoticeHours: 48,
      maxAdvanceDays: 270,
      holdMinutes: 30,
      defaultDepositType: "FIXED",
      defaultDepositValue: usd(50),
      catalogVersion: CATALOG_VERSION,
      heroImage: photos.pinkHearts.src,
      heroFocusX: 75,
      heroFocusY: 30,
      aboutImage: photos.studioSpace.src,
      aboutText:
        "I photograph people the way they hope to be seen — honestly, softly, and with intention. Every session begins with a conversation about who you are and how you want to feel, and ends with portraits you'll want to keep for a lifetime.",
    },
  });

  await db.user.create({
    data: { email: adminEmail, name: "Jcphotovision", role: "ADMIN", passwordHash },
  });

  // ─── Availability ────────────────────────────────────────────────────
  // Mon closed · Tue–Fri 10:00–19:00 · Sat–Sun 08:00–18:00
  const hours: [number, string, string][] = [
    [2, "10:00", "19:00"],
    [3, "10:00", "19:00"],
    [4, "10:00", "19:00"],
    [5, "10:00", "19:00"],
    [6, "08:00", "18:00"],
    [0, "08:00", "18:00"],
  ];
  await db.availabilityRule.createMany({
    data: hours.map(([weekday, startTime, endTime]) => ({ weekday, startTime, endTime })),
  });
  await db.blockedDate.createMany({
    data: [
      { date: "2026-12-24", reason: "Christmas Eve" },
      { date: "2026-12-25", reason: "Christmas Day" },
      { date: "2026-12-31", reason: "New Year's Eve" },
      { date: "2027-01-01", reason: "New Year's Day" },
    ],
  });

  // ─── Add-ons, questionnaire & services ───────────────────────────────
  // Add-ons are examples only — edit or remove them in Dashboard → Add-ons.
  const addOnData = [
    { name: "Hair & Makeup Artist", description: "A professional artist for camera-ready hair and makeup.", price: usd(180), sortOrder: 1 },
    { name: "Extra Hour", description: "More time, more looks, more locations.", price: usd(250), unitLabel: "per hour", allowQuantity: true, maxQuantity: 3, sortOrder: 2 },
    { name: "Additional Look", description: "An extra outfit and setup change.", price: usd(80), unitLabel: "per look", allowQuantity: true, maxQuantity: 4, sortOrder: 3 },
    { name: "Extra Retouched Images", description: "Add images to your final selection.", price: usd(25), unitLabel: "per image", allowQuantity: true, maxQuantity: 30, sortOrder: 4 },
    { name: "Rush Delivery", description: "Your gallery in 72 hours.", price: usd(200), sortOrder: 5 },
    { name: "Fine Art Print Set", description: "Five 8×10 archival prints on cotton rag paper, boxed.", price: usd(220), sortOrder: 6 },
  ];
  const addOnIds: string[] = [];
  for (const data of addOnData) addOnIds.push((await db.addOn.create({ data })).id);
  const questionnaire = await db.questionnaire.create({ data: DEFAULT_QUESTIONNAIRE });

  const services = await installDefaultCatalog(db, { addOnIds, questionnaireIds: [questionnaire.id] });
  const svc = (slug: string) => services[slug].id;
  const packages: Record<string, InstalledPackage & { serviceId: string; serviceName: string }> = {};
  for (const service of Object.values(services))
    for (const p of service.packages) packages[p.slug] = { ...p, serviceId: service.id, serviceName: service.name };

  // ─── Portfolio ───────────────────────────────────────────────────────
  const collectionCount = await installDefaultPortfolio(db);

  // ─── Contract template ───────────────────────────────────────────────
  const template = await db.contractTemplate.create({
    data: { name: "Portrait Session Agreement", isDefault: true, body: CONTRACT_TEMPLATE },
  });

  // ─── Sample clients, bookings & inquiries (local testing only) ────────
  // Fake clients (@example.com) with bookings, signed contracts, payments and inquiries, so the
  // dashboard has something to show while developing. Off unless SEED_SAMPLE_CLIENTS=1, so a real
  // deployment starts without any fake client records.
  let sampleBookings = 0;
  if (process.env.SEED_SAMPLE_CLIENTS === "1") {
    const today = todayKey(TZ);
    const nextWeekday = (offset: number, allowed: number[]) => {
      let key = addDaysToKey(today, offset);
      while (!allowed.includes(weekdayOfKey(key))) key = addDaysToKey(key, 1);
      return key;
    };
    const demoBookings: {
      client: { name: string; email: string; phone: string };
      pkg: string;
      dayOffset: number;
      time: string;
      status: "CONFIRMED" | "COMPLETED" | "PENDING_PAYMENT";
      paid: "deposit" | "full" | "none";
      location?: string;
    }[] = [
      { client: { name: "Olivia Bennett", email: "olivia.bennett@example.com", phone: "+1 850 555 0101" }, pkg: "outdoor-sessions-silver", dayOffset: -112, time: "16:00", status: "COMPLETED", paid: "full", location: "Lake Ella" },
      { client: { name: "Marcus Lee", email: "marcus.lee@example.com", phone: "+1 850 555 0144" }, pkg: "headshot-sessions-bronze", dayOffset: -80, time: "11:00", status: "COMPLETED", paid: "full", location: "Studio" },
      { client: { name: "Hannah & Theo Park", email: "hannah.park@example.com", phone: "+1 850 555 0190" }, pkg: "studio-sessions-silver", dayOffset: -52, time: "10:30", status: "COMPLETED", paid: "full", location: "Studio" },
      { client: { name: "Sofia Ramirez", email: "sofia.ramirez@example.com", phone: "+1 850 555 0123" }, pkg: "creativity-sessions-golden", dayOffset: -24, time: "10:00", status: "COMPLETED", paid: "full", location: "Studio" },
      { client: { name: "The Nguyen Family", email: "linh.nguyen@example.com", phone: "+1 850 555 0177" }, pkg: "outdoor-sessions-bronze", dayOffset: -9, time: "16:30", status: "COMPLETED", paid: "full", location: "Maclay Gardens" },
      { client: { name: "Emma Collins", email: "emma.collins@example.com", phone: "+1 850 555 0165" }, pkg: "proposal-wedding-sessions-silver", dayOffset: 5, time: "16:30", status: "CONFIRMED", paid: "deposit", location: "Cascades Park" },
      { client: { name: "Daniel Okafor", email: "daniel.okafor@example.com", phone: "+1 850 555 0110" }, pkg: "creativity-sessions-silver", dayOffset: 11, time: "10:00", status: "CONFIRMED", paid: "deposit", location: "Railroad Square" },
      { client: { name: "Grace Kim", email: "grace.kim@example.com", phone: "+1 850 555 0188" }, pkg: "outdoor-sessions-silver", dayOffset: 18, time: "15:00", status: "CONFIRMED", paid: "deposit", location: "Tom Brown Park" },
      { client: { name: "Ava Thompson", email: "ava.thompson@example.com", phone: "+1 850 555 0133" }, pkg: "studio-sessions-bronze", dayOffset: 26, time: "11:00", status: "CONFIRMED", paid: "deposit", location: "Studio" },
    ];

    for (const b of demoBookings) {
      const pkg = packages[b.pkg];
      const dateKey = nextWeekday(b.dayOffset, [0, 2, 3, 4, 5, 6]);
      const startAt = zonedToUtc(dateKey, b.time, TZ);
      const endAt = new Date(startAt.getTime() + pkg.durationMinutes * 60_000);
      const total = pkg.price;
      const deposit = Math.min(usd(50), total);
      const client = await db.client.create({ data: b.client });
      const signedAt = new Date(startAt.getTime() - 30 * 86_400_000);
      const body = renderContract(CONTRACT_TEMPLATE, {
        business_name: "Jcphotovision",
        client_name: b.client.name,
        client_email: b.client.email,
        package_name: `${pkg.serviceName} — ${pkg.name}`,
        session_date: formatDate(startAt, TZ),
        session_time: formatTime(startAt, TZ),
        duration: `${pkg.durationMinutes} minutes`,
        location: b.location,
        add_ons: "None",
        total: `$${(total / 100).toFixed(2)}`,
        deposit: `$${(deposit / 100).toFixed(2)}`,
        balance: `$${((total - deposit) / 100).toFixed(2)}`,
        today: formatDate(signedAt, TZ),
      });
      const payments: { amount: number; type: "DEPOSIT" | "BALANCE"; method: "CARD" | "BANK_TRANSFER"; provider: string; paidAt: Date }[] = [];
      if (b.paid !== "none") payments.push({ amount: deposit, type: "DEPOSIT", method: "CARD", provider: "stripe", paidAt: signedAt });
      if (b.paid === "full")
        payments.push({ amount: total - deposit, type: "BALANCE", method: "BANK_TRANSFER", provider: "manual", paidAt: new Date(startAt.getTime() + 3 * 86_400_000) });

      await db.booking.create({
        data: {
          reference: generateReference(),
          clientId: client.id,
          packageId: pkg.id,
          serviceId: pkg.serviceId,
          serviceName: pkg.serviceName,
          status: b.status,
          startAt,
          endAt,
          location: b.location,
          packageName: `${pkg.serviceName} — ${pkg.name}`,
          packagePrice: pkg.price,
          addOnsTotal: 0,
          total,
          depositAmount: deposit,
          amountPaid: payments.reduce((s, p) => s + p.amount, 0),
          currency: "USD",
          confirmedAt: b.status === "PENDING_PAYMENT" ? null : signedAt,
          createdAt: signedAt,
          contract: {
            create: {
              templateId: template.id,
              title: "Portrait Session Agreement",
              body,
              bodyHash: createHash("sha256").update(body).digest("hex"),
              status: "SIGNED",
              signedName: b.client.name,
              signedAt,
              signerIp: "127.0.0.1",
            },
          },
          payments: {
            create: payments.map((p) => ({ ...p, currency: "USD", status: "SUCCEEDED", clientId: client.id, createdAt: p.paidAt })),
          },
        },
      });
    }

    await db.inquiry.createMany({
      data: [
        { name: "Chloe Martin", email: "chloe.martin@example.com", service: "Studio Sessions", serviceId: svc("studio-sessions"), eventDate: "Late January", message: "Hi there! I'd love a styled portrait session for my 30th birthday. Do you have availability on a weekend in late January?" },
        { name: "Ryan Patel", email: "ryan.patel@example.com", service: "Headshot Sessions", serviceId: svc("headshot-sessions"), message: "Looking for team headshots for 8 people at our office. Can you quote for on-location?" },
        { name: "Jordan & Priya", email: "jordan.priya@example.com", kind: "QUOTE", service: "Proposal & Wedding Sessions", serviceId: svc("proposal-wedding-sessions"), eventDate: "June 2027", message: "We're planning an intimate wedding for about 30 guests and would love a custom quote for ceremony and portraits.", details: [{ label: "Guests", value: "About 30" }, { label: "Coverage", value: "Ceremony and portraits, around 5 hours" }] },
        { name: "Nina Alvarez", email: "nina.alvarez@example.com", kind: "COLLABORATION", service: "Creativity Sessions", serviceId: svc("creativity-sessions"), message: "I'm a stylist putting together a spring editorial and would love to collaborate on a shoot.", details: [{ label: "Portfolio", value: "instagram.com/nina.styles" }, { label: "Concept", value: "Soft pastel spring editorial, two looks" }, { label: "Compensation", value: "Open to discuss" }] },
        { name: "Mia Lopez", email: "mia.lopez@example.com", service: "Outdoor Sessions", serviceId: svc("outdoor-sessions"), eventDate: "March", message: "Due in April — would love maternity photos in March, ideally outdoors.", status: "REPLIED" },
      ],
    });
    sampleBookings = demoBookings.length;
  }

  console.log(`Seeded: ${Object.keys(services).length} services, ${Object.keys(packages).length} packages, ${collectionCount} collections, ${sampleBookings} sample bookings.`);
  console.log(`Admin login: ${adminEmail} (password from ADMIN_PASSWORD in .env)`);
}

const CONTRACT_TEMPLATE = `## Portrait Session Agreement

This agreement is made on {{today}} between {{business_name}} ("the Photographer") and {{client_name}} ({{client_email}}) ("the Client").

## 1. Session details
- Package: {{package_name}}
- Date: {{session_date}}
- Start time: {{session_time}}
- Length: {{duration}}
- Location: {{location}}
- Add-ons: {{add_ons}}

## 2. Fees & payment
The total fee for the session is {{total}}. A non-refundable retainer of {{deposit}} is due today to reserve the date and time. The remaining balance of {{balance}} is due no later than the day of the session.

## 3. Rescheduling & cancellation
The Client may reschedule once, free of charge, with at least 72 hours' notice, subject to availability. Sessions cancelled by the Client forfeit the retainer. If the Photographer must cancel due to illness or emergency, the session will be rescheduled or all payments refunded in full.

## 4. Weather
For outdoor sessions, the Photographer may reschedule due to unsafe or unsuitable weather at no cost to the Client.

## 5. Image delivery
Retouched images will be delivered through a private online gallery within the timeframe stated in the package. The Photographer selects and edits images in their own artistic style; unedited files are not provided.

## 6. Copyright & usage
The Photographer retains copyright of all images. The Client receives a personal-use licence to print and share the images. Commercial use requires a separate licence unless included in the package. The Photographer may use images for portfolio and marketing purposes unless the Client opts out in writing.

## 7. Limitation of liability
In the unlikely event that images are lost or damaged, the Photographer's liability is limited to a full refund of all payments made.

By signing below, the Client confirms they have read, understood and agree to these terms.`;

async function run() {
  if (await prisma.businessSettings.findUnique({ where: { id: 1 } })) {
    console.log("Database already has data — skipping the seed.");
    return;
  }
  const adminEmail = process.env.ADMIN_EMAIL ?? "studio@jcphotovision.test";
  const adminPassword = process.env.ADMIN_PASSWORD;
  if (!adminPassword) throw new Error("Set ADMIN_PASSWORD (in .env locally, or in Vercel's Environment Variables) before seeding");
  // bcrypt before the transaction so the transaction stays short
  const passwordHash = await bcrypt.hash(adminPassword, 12);
  await prisma.$transaction(
    async (tx) => {
      db = tx;
      await main(adminEmail, passwordHash);
    },
    { maxWait: 20_000, timeout: 120_000 },
  );
  console.log("Seeded the studio's starting data.");
}

run()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
