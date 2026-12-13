/* Demo data. Runs automatically on Vercel builds (only when the database is empty) and locally via `npm run db:seed`.
 * Imagery is Unsplash demo photography — replace with real work before launch.
 * Testimonials, clients and bookings below are placeholder content for development only. */
import { PrismaClient, type Prisma } from "@prisma/client";
import bcrypt from "bcryptjs";
import { createHash } from "crypto";
import { demo, demoUrl, type DemoKey } from "./demo-images";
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
const TZ = "America/Los_Angeles";
const usd = (dollars: number) => dollars * 100;
const img = (key: DemoKey) => demoUrl(key, 2400);

async function main(adminEmail: string, passwordHash: string) {
  // ─── Settings & admin ────────────────────────────────────────────────
  await db.businessSettings.create({
    data: {
      id: 1,
      businessName: "Jcphotovisions",
      tagline: "Editorial portrait photography",
      email: "hello@jcphotovisions.com",
      phone: "+1 (310) 555-0142",
      location: "Los Angeles, California",
      instagram: "jcphotovisions",
      currency: "USD",
      timezone: TZ,
      slotIntervalMinutes: 30,
      bufferMinutes: 30,
      minNoticeHours: 48,
      maxAdvanceDays: 270,
      holdMinutes: 30,
      heroImage: img("moodyHero"),
      aboutImage: img("photographerAutumn"),
      aboutText:
        "I photograph people the way they hope to be seen — honestly, softly, and with intention. Every session begins with a conversation about who you are and how you want to feel, and ends with portraits you'll want to keep for a lifetime.",
    },
  });

  await db.user.create({
    data: { email: adminEmail, name: "Jcphotovisions", role: "ADMIN", passwordHash },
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

  // ─── Services ────────────────────────────────────────────────────────
  const portraits = await db.serviceCategory.create({
    data: {
      slug: "portraits",
      name: "Portraits",
      tagline: "The signature experience.",
      description:
        "Individual portrait sessions in the studio or on location — from quiet, natural-light portraits to fully styled editorial shoots.",
      coverImage: img("blueLight"),
      sortOrder: 1,
    },
  });
  const couples = await db.serviceCategory.create({
    data: {
      slug: "couples",
      name: "Couples & Engagement",
      tagline: "Two people. One story.",
      description: "Relaxed, guided sessions for couples — engagements, anniversaries, or simply because.",
      coverImage: img("couplePiggyback"),
      sortOrder: 2,
    },
  });
  const family = await db.serviceCategory.create({
    data: {
      slug: "family-maternity",
      name: "Family & Maternity",
      tagline: "The years go fast. Keep them.",
      description: "Warm, unposed portraits of the people who matter most — growing bellies, new arrivals and whole families.",
      coverImage: img("familyBeach"),
      sortOrder: 3,
    },
  });
  const branding = await db.serviceCategory.create({
    data: {
      slug: "personal-branding",
      name: "Personal Branding",
      tagline: "Look like the expert you are.",
      description: "Headshots and brand portraits for founders, creatives and professionals who want imagery with presence.",
      coverImage: img("womanBlazer"),
      sortOrder: 4,
    },
  });


  const packageData: Prisma.PackageUncheckedCreateInput[] = [
    {
      slug: "essential-portrait",
      categoryId: portraits.id,
      name: "The Essential",
      subtitle: "A focused portrait session",
      description: "A relaxed one-hour session — perfect for a refreshed profile portrait or a first shoot together.",
      price: usd(450),
      durationMinutes: 60,
      depositType: "PERCENT",
      depositValue: 30,
      inclusions: "60-minute session\nOne location, studio or outdoor\nTwo outfit changes\n15 retouched images\nPrivate online gallery\nDelivery within 2 weeks",
      coverImage: img("womanWhiteBg"),
      sortOrder: 1,
    },
    {
      slug: "signature-portrait",
      categoryId: portraits.id,
      name: "The Signature",
      subtitle: "Our most-loved portrait experience",
      description:
        "Two unhurried hours, a pre-session style consultation and a curated gallery of portraits that feel unmistakably you.",
      price: usd(850),
      durationMinutes: 120,
      depositType: "PERCENT",
      depositValue: 30,
      inclusions:
        "Pre-session style consultation\n2-hour session\nUp to two locations\nUnlimited outfit changes\n40 retouched images\nPrivate online gallery with downloads\nDelivery within 10 days",
      coverImage: img("stripedGolden"),
      isFeatured: true,
      sortOrder: 2,
    },
    {
      slug: "editorial-portrait",
      categoryId: portraits.id,
      name: "The Editorial",
      subtitle: "Magazine-grade, fully styled",
      description:
        "A half-day production with creative direction, professional hair and makeup and a mood board built around you.",
      price: usd(1600),
      durationMinutes: 240,
      depositType: "PERCENT",
      depositValue: 40,
      inclusions:
        "Creative direction & mood board\nProfessional hair & makeup\n4-hour studio production\nStyling assistance on set\n60 retouched images\n3 fine-art retouched hero images\nPrivate online gallery with downloads",
      coverImage: img("whiteBlouse"),
      sortOrder: 3,
    },
    {
      slug: "couples-session",
      categoryId: couples.id,
      name: "Couples Session",
      subtitle: "Golden hour, together",
      description: "Ninety minutes of guided, natural moments timed for the most beautiful light of the day.",
      price: usd(650),
      durationMinutes: 90,
      depositType: "PERCENT",
      depositValue: 30,
      inclusions: "90-minute golden-hour session\nOne location\nLocation scouting help\n35 retouched images\nPrivate online gallery",
      coverImage: img("couplePiggyback"),
      sortOrder: 1,
    },
    {
      slug: "engagement-story",
      categoryId: couples.id,
      name: "Engagement Story",
      subtitle: "Two locations, one love story",
      description: "An extended session across two meaningful places — ideal for save-the-dates and announcements.",
      price: usd(1100),
      durationMinutes: 180,
      depositType: "PERCENT",
      depositValue: 30,
      inclusions:
        "3-hour session\nTwo locations\nOutfit change between locations\n60 retouched images\nSave-the-date design\nPrivate online gallery",
      coverImage: img("coupleField"),
      isFeatured: true,
      sortOrder: 2,
    },
    {
      slug: "family-session",
      categoryId: family.id,
      name: "Family Session",
      subtitle: "Everyone, together",
      description: "Playful, unposed family portraits — at home, at the beach or in the studio. Up to six people.",
      price: usd(550),
      durationMinutes: 75,
      depositType: "PERCENT",
      depositValue: 30,
      inclusions: "75-minute session\nUp to 6 family members\nOne location\n30 retouched images\nPrivate online gallery",
      coverImage: img("familyBeach"),
      sortOrder: 1,
    },
    {
      slug: "maternity-session",
      categoryId: family.id,
      name: "Maternity Session",
      subtitle: "Celebrate the becoming",
      description: "Soft, elegant maternity portraits with access to our client wardrobe of gowns.",
      price: usd(600),
      durationMinutes: 90,
      depositType: "PERCENT",
      depositValue: 30,
      inclusions: "90-minute studio or outdoor session\nAccess to client wardrobe\nPartner & sibling portraits included\n30 retouched images\nPrivate online gallery",
      coverImage: img("maternity"),
      sortOrder: 2,
    },
    {
      slug: "headshot-express",
      categoryId: branding.id,
      name: "Headshot Express",
      subtitle: "Polished in thirty minutes",
      description: "A quick, efficient studio headshot session for LinkedIn, press and speaker profiles.",
      price: usd(250),
      durationMinutes: 30,
      depositType: "FIXED",
      depositValue: usd(100),
      inclusions: "30-minute studio session\nTwo backdrop options\n5 retouched headshots\n48-hour delivery",
      coverImage: img("manHeadshot"),
      sortOrder: 1,
    },
    {
      slug: "brand-story",
      categoryId: branding.id,
      name: "Brand Story",
      subtitle: "A full library of brand imagery",
      description:
        "A half-day session capturing portraits, workspace and detail shots — a year of content for your website and socials.",
      price: usd(1200),
      durationMinutes: 180,
      depositType: "PERCENT",
      depositValue: 40,
      inclusions:
        "Brand discovery call\n3-hour session\nUp to two locations\nPortraits, lifestyle & detail shots\n75 retouched images\nCommercial usage licence",
      coverImage: img("womanBlazer"),
      isFeatured: true,
      sortOrder: 2,
    },
  ];
  const packages: Record<string, { id: string; name: string; price: number; durationMinutes: number; depositType: "PERCENT" | "FIXED"; depositValue: number }> = {};
  for (const data of packageData) {
    const p = await db.package.create({ data });
    packages[p.slug] = p;
  }

  const allPkgIds = Object.values(packages).map((p) => ({ id: p.id }));
  const pick = (...slugs: string[]) => slugs.map((s) => ({ id: packages[s].id }));
  const addOns = [
    { name: "Hair & Makeup Artist", description: "A professional artist for camera-ready hair and makeup.", price: usd(180), sortOrder: 1, packages: pick("essential-portrait", "signature-portrait", "couples-session", "engagement-story", "maternity-session", "family-session", "brand-story", "headshot-express") },
    { name: "Extra Hour", description: "More time, more looks, more locations.", price: usd(250), unitLabel: "per hour", allowQuantity: true, maxQuantity: 3, sortOrder: 2, packages: allPkgIds.filter((p) => p.id !== packages["headshot-express"].id) },
    { name: "Additional Look", description: "An extra outfit and setup change.", price: usd(80), unitLabel: "per look", allowQuantity: true, maxQuantity: 4, sortOrder: 3, packages: pick("essential-portrait", "headshot-express", "family-session") },
    { name: "Extra Retouched Images", description: "Add images to your final selection.", price: usd(25), unitLabel: "per image", allowQuantity: true, maxQuantity: 30, sortOrder: 4, packages: allPkgIds },
    { name: "Rush Delivery", description: "Your gallery in 72 hours.", price: usd(200), sortOrder: 5, packages: allPkgIds },
    { name: "Fine Art Print Set", description: "Five 8×10 archival prints on cotton rag paper, boxed.", price: usd(220), sortOrder: 6, packages: allPkgIds },
    { name: "Heirloom Linen Album", description: "A 10×10 lay-flat linen album with 20 spreads.", price: usd(650), sortOrder: 7, packages: pick("signature-portrait", "editorial-portrait", "engagement-story", "family-session", "maternity-session") },
  ];
  for (const { packages: links, ...data } of addOns) {
    await db.addOn.create({ data: { ...data, packages: { connect: links } } });
  }

  // ─── Portfolio ───────────────────────────────────────────────────────
  const collections: { slug: string; title: string; subtitle: string; description: string; location: string; categoryId: string; cover: DemoKey; featured?: boolean; images: DemoKey[] }[] = [
    {
      slug: "quiet-light",
      title: "Quiet Light",
      subtitle: "Studio portraits",
      description: "A study in shadow and stillness — portraits made with a single window and a lot of patience.",
      location: "Los Angeles studio",
      categoryId: portraits.id,
      cover: "darkPortrait",
      featured: true,
      images: ["darkPortrait", "blueLight", "moodyHero", "whiteTurtleneck", "bwWoman", "purpleLight", "bwMan", "moodyMan"],
    },
    {
      slug: "golden-hour",
      title: "Golden Hour",
      subtitle: "Natural light portraits",
      description: "Sun-warmed portraits made in the last hour of daylight, when everything softens.",
      location: "Malibu & Topanga Canyon",
      categoryId: portraits.id,
      cover: "sunlitBlonde",
      featured: true,
      images: ["sunlitBlonde", "goldenBlonde", "stripedGolden", "redHair", "denimField", "bobOutdoor", "blondeWindow", "seaSky", "laughingDenim"],
    },
    {
      slug: "color-studies",
      title: "Color Studies",
      subtitle: "Editorial portraits",
      description: "Bold backdrops, saturated wardrobe and faces that hold their own against both.",
      location: "Studio & downtown LA",
      categoryId: portraits.id,
      cover: "pinkBackdrop",
      featured: true,
      images: ["pinkBackdrop", "redBackdrop", "redHairBlue", "denimPink", "pinkWall", "whiteBlouse", "yellowWall", "curlyPink", "pinkFashion", "freckles", "tealEyes"],
    },
    {
      slug: "modern-men",
      title: "Modern Men",
      subtitle: "Men's portraiture",
      description: "Confident, understated portraits for men who usually hate having their picture taken.",
      location: "Los Angeles",
      categoryId: portraits.id,
      cover: "manBeard",
      images: ["manBeard", "manGreenEyes", "manSmile", "manScarf", "manSuitDark", "manWhiteTee", "manHat", "manDarkSmile", "manHeadshotAsian", "manGreenBeanie"],
    },
    {
      slug: "together",
      title: "Together",
      subtitle: "Couples & engagements",
      description: "Laughter, quiet moments and the in-between — couples photographed as they really are.",
      location: "Santa Monica & Joshua Tree",
      categoryId: couples.id,
      cover: "coupleSunsetGrass",
      featured: true,
      images: ["coupleSunsetGrass", "couplePiggyback", "coupleField", "coupleBeach", "coupleHands", "coupleBikes", "coupleSilhouette", "coupleRings"],
    },
    {
      slug: "family-stories",
      title: "Family Stories",
      subtitle: "Family & maternity",
      description: "Unposed afternoons with families, new parents and the littlest ones.",
      location: "Pasadena & the coast",
      categoryId: family.id,
      cover: "motherChild",
      images: ["motherChild", "familyBeach", "maternity", "familySunset", "momKids", "dadKids", "babyEating", "babySleeping"],
    },
    {
      slug: "the-professionals",
      title: "The Professionals",
      subtitle: "Personal branding",
      description: "Founders, creatives and executives — portraits with presence for the people behind the brand.",
      location: "Studio & on location",
      categoryId: branding.id,
      cover: "womanBlazer",
      images: ["womanBlazer", "manSuitCafe", "womanWhiteBg", "manGlassesArms", "womanDarkHair", "manHeadshot", "womanShirt", "manGrey"],
    },
  ];
  for (const [i, c] of collections.entries()) {
    await db.portfolioCollection.create({
      data: {
        slug: c.slug,
        title: c.title,
        subtitle: c.subtitle,
        description: c.description,
        location: c.location,
        categoryId: c.categoryId,
        coverImage: img(c.cover),
        isFeatured: !!c.featured,
        sortOrder: i + 1,
        images: {
          create: c.images.map((key, idx) => ({
            url: img(key),
            width: demo[key].width,
            height: demo[key].height,
            alt: `${c.title} — portrait ${idx + 1}`,
            sortOrder: idx,
          })),
        },
      },
    });
  }

  // ─── Contract template ───────────────────────────────────────────────
  const template = await db.contractTemplate.create({
    data: { name: "Portrait Session Agreement", isDefault: true, body: CONTRACT_TEMPLATE },
  });

  // ─── Demo clients, bookings & payments ───────────────────────────────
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
    { client: { name: "Olivia Bennett", email: "olivia.bennett@example.com", phone: "+1 310 555 0101" }, pkg: "signature-portrait", dayOffset: -112, time: "16:00", status: "COMPLETED", paid: "full", location: "Malibu" },
    { client: { name: "Marcus Lee", email: "marcus.lee@example.com", phone: "+1 213 555 0144" }, pkg: "headshot-express", dayOffset: -80, time: "11:00", status: "COMPLETED", paid: "full", location: "Studio" },
    { client: { name: "Hannah & Theo Park", email: "hannah.park@example.com", phone: "+1 626 555 0190" }, pkg: "maternity-session", dayOffset: -52, time: "10:30", status: "COMPLETED", paid: "full", location: "Studio" },
    { client: { name: "Sofia Ramirez", email: "sofia.ramirez@example.com", phone: "+1 424 555 0123" }, pkg: "editorial-portrait", dayOffset: -24, time: "10:00", status: "COMPLETED", paid: "full", location: "Studio" },
    { client: { name: "The Nguyen Family", email: "linh.nguyen@example.com", phone: "+1 562 555 0177" }, pkg: "family-session", dayOffset: -9, time: "16:30", status: "COMPLETED", paid: "full", location: "Crystal Cove" },
    { client: { name: "Emma Collins", email: "emma.collins@example.com", phone: "+1 310 555 0165" }, pkg: "couples-session", dayOffset: 5, time: "16:30", status: "CONFIRMED", paid: "deposit", location: "Santa Monica Pier" },
    { client: { name: "Daniel Okafor", email: "daniel.okafor@example.com", phone: "+1 818 555 0110" }, pkg: "brand-story", dayOffset: 11, time: "10:00", status: "CONFIRMED", paid: "deposit", location: "Arts District" },
    { client: { name: "Grace Kim", email: "grace.kim@example.com", phone: "+1 213 555 0188" }, pkg: "signature-portrait", dayOffset: 18, time: "15:00", status: "CONFIRMED", paid: "deposit", location: "Topanga Canyon" },
    { client: { name: "Ava Thompson", email: "ava.thompson@example.com", phone: "+1 310 555 0133" }, pkg: "essential-portrait", dayOffset: 26, time: "11:00", status: "CONFIRMED", paid: "deposit", location: "Studio" },
  ];

  for (const b of demoBookings) {
    const pkg = packages[b.pkg];
    const dateKey = nextWeekday(b.dayOffset, [0, 2, 3, 4, 5, 6]);
    const startAt = zonedToUtc(dateKey, b.time, TZ);
    const endAt = new Date(startAt.getTime() + pkg.durationMinutes * 60_000);
    const total = pkg.price;
    const deposit = pkg.depositType === "FIXED" ? pkg.depositValue : Math.round((total * pkg.depositValue) / 100);
    const client = await db.client.create({ data: b.client });
    const signedAt = new Date(startAt.getTime() - 30 * 86_400_000);
    const body = renderContract(CONTRACT_TEMPLATE, {
      business_name: "Jcphotovisions",
      client_name: b.client.name,
      client_email: b.client.email,
      package_name: pkg.name,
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
        status: b.status,
        startAt,
        endAt,
        location: b.location,
        packageName: pkg.name,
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
      { name: "Chloe Martin", email: "chloe.martin@example.com", service: "Portraits", eventDate: "Late January", message: "Hi there! I'd love a styled portrait session for my 30th birthday. Do you have availability on a weekend in late January?" },
      { name: "Ryan Patel", email: "ryan.patel@example.com", service: "Personal Branding", message: "Looking for team headshots for 8 people at our office. Can you quote for on-location?" },
      { name: "Mia Lopez", email: "mia.lopez@example.com", service: "Family & Maternity", eventDate: "March", message: "Due in April — would love maternity photos in March, ideally outdoors.", status: "REPLIED" },
    ],
  });

  console.log(`Seeded: ${Object.keys(packages).length} packages, ${collections.length} collections, ${demoBookings.length} bookings.`);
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
    console.log("Database already has data — skipping demo seed.");
    return;
  }
  const adminEmail = process.env.ADMIN_EMAIL ?? "studio@jcphotovisions.test";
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
  console.log("Seeded demo data.");
}

run()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
