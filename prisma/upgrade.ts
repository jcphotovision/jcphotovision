/* Brings an existing database up to the current default catalogue.
 * Runs on every Vercel build after the seed (see package.json "vercel-build") and locally
 * via `npm run db:upgrade`. It only acts once per CATALOG_VERSION, so the studio's own
 * edits are never overwritten.
 *
 * Version 2: services with nested Bronze / Silver / Golden packages. The old demo
 * services are archived (past bookings keep pointing at them), the eight default services
 * are created, and portfolio collections move to the closest new service.
 * Version 3: the studio's own photography replaces the stock demo images — hero, About
 * image, service covers and the portfolio collections.
 * Version 4: the studio is in Tallahassee, Florida — Eastern time instead of Los Angeles —
 * and its Instagram handle is @jcphotovision.
 * Version 5: hours and notice confirmed by the photographer (Tue–Sun 8 am to midnight, same-day
 * bookings), and the example "Rush Delivery" add-on is switched off.
 * Version 6: the About page shows Jasmine's portrait and introduction. */
import { PrismaClient, type Prisma } from "@prisma/client";
import { CATALOG_VERSION, DEFAULT_ABOUT_TEXT, DEFAULT_QUESTIONNAIRE, DEFAULT_SERVICES, installDefaultCatalog } from "./catalog";
import { photos } from "./photos";
import { installDefaultPortfolio } from "./portfolio";
import { databaseUrl } from "../src/lib/database-url";

try {
  process.loadEnvFile();
} catch {
  /* .env is optional */
}

const prisma = new PrismaClient({ datasourceUrl: databaseUrl() });

/** Stock demo photography the first versions of the site shipped with. */
const STOCK = "https://images.unsplash.com/";

/** Old demo portfolio collections → the new service they fit best. */
const COLLECTION_HOME: Record<string, string> = {
  "quiet-light": "studio-sessions",
  "golden-hour": "outdoor-sessions",
  "color-studies": "creativity-sessions",
  "modern-men": "studio-sessions",
  together: "proposal-wedding-sessions",
  "family-stories": "outdoor-sessions",
  "the-professionals": "headshot-sessions",
};

/** Version 2: the eight default services with nested Bronze / Silver / Golden packages. */
async function toVersion2(db: Prisma.TransactionClient) {
  const newSlugs = new Set(DEFAULT_SERVICES.map((s) => s.slug));

  // 1. Archive the old demo services and switch their packages off.
  const old = await db.serviceCategory.findMany({ where: { slug: { notIn: [...newSlugs] } }, select: { id: true } });
  const oldIds = old.map((s) => s.id);
  if (oldIds.length) {
    await db.serviceCategory.updateMany({ where: { id: { in: oldIds } }, data: { status: "ARCHIVED" } });
    await db.package.updateMany({ where: { categoryId: { in: oldIds } }, data: { isActive: false, isFeatured: false } });
  }

  // 2. A starter questionnaire, then the new services with the studio's active add-ons.
  const questionnaire = await db.questionnaire.create({ data: DEFAULT_QUESTIONNAIRE });
  const addOns = await db.addOn.findMany({ where: { isActive: true }, select: { id: true } });
  const installed = await installDefaultCatalog(db, {
    addOnIds: addOns.map((a) => a.id),
    questionnaireIds: [questionnaire.id],
  });

  // 3. Portfolio collections that pointed at an archived service move to a new one.
  if (oldIds.length) {
    const collections = await db.portfolioCollection.findMany({ where: { categoryId: { in: oldIds } }, select: { id: true, slug: true } });
    for (const c of collections) {
      const home = installed[COLLECTION_HOME[c.slug] ?? "studio-sessions"];
      await db.portfolioCollection.update({ where: { id: c.id }, data: { categoryId: home?.id ?? null } });
    }
  }

  // 4. $50 default booking deposit.
  await db.businessSettings.update({ where: { id: 1 }, data: { defaultDepositType: "FIXED", defaultDepositValue: 5000 } });
  console.log(`Catalogue version 2: archived ${oldIds.length} old services, added ${Object.keys(installed).length}.`);
}

/** Version 3: the studio's own photography replaces every stock (Unsplash) demo image. */
async function toVersion3(db: Prisma.TransactionClient) {
  const isStock = (url: string | null) => !url || url.startsWith(STOCK);

  // 1. Home page hero and About page image.
  const settings = await db.businessSettings.findUniqueOrThrow({ where: { id: 1 } });
  await db.businessSettings.update({
    where: { id: 1 },
    data: {
      ...(isStock(settings.heroImage) && { heroImage: photos.pinkHearts.src }),
      ...(isStock(settings.aboutImage) && { aboutImage: photos.studioSpace.src }),
    },
  });

  // 2. Service covers (archived services too, since old bookings still show them);
  //    stock package covers are cleared so packages fall back to their service's cover.
  const covers = new Map<string, string>([
    ...DEFAULT_SERVICES.map((d): [string, string] => [d.slug, photos[d.cover].src]),
    ["couples", photos.maternityHold.src],
    ["family-maternity", photos.maternityTulle.src],
    ["personal-branding", photos.headshotLocs.src],
  ]);
  const services = await db.serviceCategory.findMany({ where: { coverImage: { startsWith: STOCK } }, select: { id: true, slug: true } });
  for (const s of services) {
    await db.serviceCategory.update({ where: { id: s.id }, data: { coverImage: covers.get(s.slug) ?? photos.roseGlam.src } });
  }
  const packages = await db.package.updateMany({ where: { coverImage: { startsWith: STOCK } }, data: { coverImage: null } });

  // 3. Portfolio: collections that still have a stock cover are the untouched demo ones, so
  //    they go (their photos with them); stray stock photos elsewhere go too. Then the
  //    studio's own collections are added after any collection it made itself.
  const removed = await db.portfolioCollection.deleteMany({ where: { coverImage: { startsWith: STOCK } } });
  await db.portfolioImage.deleteMany({ where: { url: { startsWith: STOCK } } });
  const last = await db.portfolioCollection.aggregate({ _max: { sortOrder: true } });
  const added = await installDefaultPortfolio(db, { firstSortOrder: (last._max.sortOrder ?? 0) + 1 });

  console.log(
    `Catalogue version 3: new photos on ${services.length} services, cleared ${packages.count} package covers, replaced ${removed.count} demo collections with ${added}.`,
  );
}

/** Version 4: the studio is in Tallahassee, Florida (Eastern time), not Los Angeles. */
async function toVersion4(db: Prisma.TransactionClient) {
  // Only values still at the old demo defaults change, so the studio's own settings are kept.
  const settings = await db.businessSettings.findUniqueOrThrow({ where: { id: 1 } });
  await db.businessSettings.update({
    where: { id: 1 },
    data: {
      ...(settings.timezone === "America/Los_Angeles" && { timezone: "America/New_York" }),
      ...(settings.location === "Los Angeles, California" && { location: "Tallahassee, Florida" }),
      ...(settings.phone === "+1 (310) 555-0142" && { phone: "+1 (850) 555-0142" }),
      // Her Instagram handle is @jcphotovision.
      ...(settings.instagram === "jcphotovisions" && { instagram: "jcphotovision" }),
    },
  });

  // The demo clients (@example.com) and their bookings move to Tallahassee too.
  const places: Record<string, string> = {
    Malibu: "Lake Ella",
    "Crystal Cove": "Maclay Gardens",
    "Santa Monica Pier": "Cascades Park",
    "Arts District": "Railroad Square",
    "Topanga Canyon": "Tom Brown Park",
  };
  const demo = { email: { endsWith: "@example.com" } };
  for (const [from, to] of Object.entries(places)) {
    await db.booking.updateMany({ where: { location: from, client: demo }, data: { location: to } });
  }
  const clients = await db.client.findMany({ where: { ...demo, phone: { startsWith: "+1 " } }, select: { id: true, phone: true } });
  for (const c of clients) {
    await db.client.update({ where: { id: c.id }, data: { phone: c.phone!.replace(/^\+1 \d{3} /, "+1 850 ") } });
  }
  console.log(`Catalogue version 4: studio settings moved to Tallahassee (time zone ${settings.timezone === "America/Los_Angeles" ? "now America/New_York" : "kept " + settings.timezone}).`);
}

/** Version 5: opening hours and booking notice as the photographer confirmed them (docs/STUDIO-FACTS.md). */
async function toVersion5(db: Prisma.TransactionClient) {
  // Only values still at the old defaults change, so anything edited in the dashboard is kept.
  const oldHours = ["0 08:00-18:00", "2 10:00-19:00", "3 10:00-19:00", "4 10:00-19:00", "5 10:00-19:00", "6 08:00-18:00"];
  const rules = await db.availabilityRule.findMany({ where: { serviceId: null } });
  const isOld = rules.every((r) => r.isActive) && rules.map((r) => `${r.weekday} ${r.startTime}-${r.endTime}`).sort().join() === oldHours.join();
  if (isOld) await db.availabilityRule.updateMany({ where: { serviceId: null }, data: { startTime: "08:00", endTime: "24:00" } });

  // Same-day bookings, with two hours to get ready.
  const notice = await db.businessSettings.updateMany({ where: { id: 1, minNoticeHours: 48 }, data: { minNoticeHours: 2 } });

  // Photos are normally ready within 48 hours, so paying extra for 72 hours makes no sense.
  const rush = await db.addOn.updateMany({
    where: { name: "Rush Delivery", description: "Your gallery in 72 hours.", isActive: true },
    data: { isActive: false },
  });
  // Photo descriptions that name the school and place, for image search and screen readers.
  const alts: [src: string, before: string, after: string][] = [
    [photos.gradCampus.src, "Graduate in front of a campus fountain and towers", photos.gradCampus.alt],
    [photos.gradFountain.src, "Graduate with a sash seated by a campus fountain", photos.gradFountain.alt],
    [photos.gradClassOf.src, "Graduate beside a class-of sign", photos.gradClassOf.alt],
  ];
  for (const [url, before, after] of alts) await db.portfolioImage.updateMany({ where: { url, alt: before }, data: { alt: after } });

  console.log(
    `Catalogue version 5: hours ${isOld ? "now Tue–Sun 08:00–24:00" : "kept as edited"}, notice ${notice.count ? "now 2 hours" : "kept as edited"}, ${rush.count} rush add-on switched off.`,
  );
}

/** Version 6: Jasmine's portrait and introduction replace the example ones on the About page. */
async function toVersion6(db: Prisma.TransactionClient) {
  // Only values still at the old defaults change, so anything edited in the dashboard is kept.
  const oldText =
    "I photograph people the way they hope to be seen — honestly, softly, and with intention. Every session begins with a conversation about who you are and how you want to feel, and ends with portraits you'll want to keep for a lifetime.";
  const image = await db.businessSettings.updateMany({ where: { id: 1, aboutImage: photos.studioSpace.src }, data: { aboutImage: photos.jasminePortrait.src } });
  const text = await db.businessSettings.updateMany({ where: { id: 1, aboutText: oldText }, data: { aboutText: DEFAULT_ABOUT_TEXT } });
  console.log(`Catalogue version 6: About photo ${image.count ? "now Jasmine's portrait" : "kept as edited"}, text ${text.count ? "now Jasmine's introduction" : "kept as edited"}.`);
}

async function run() {
  const settings = await prisma.businessSettings.findUnique({ where: { id: 1 } });
  if (!settings) {
    console.log("No studio settings yet — nothing to upgrade.");
    return;
  }
  if (settings.catalogVersion >= CATALOG_VERSION) {
    console.log(`Catalogue is up to date (version ${settings.catalogVersion}).`);
    return;
  }

  await prisma.$transaction(
    async (db) => {
      // Re-check inside the transaction so two builds running at once can't both upgrade.
      const fresh = await db.businessSettings.findUniqueOrThrow({ where: { id: 1 } });
      if (fresh.catalogVersion >= CATALOG_VERSION) return;
      if (fresh.catalogVersion < 2) await toVersion2(db);
      if (fresh.catalogVersion < 3) await toVersion3(db);
      if (fresh.catalogVersion < 4) await toVersion4(db);
      if (fresh.catalogVersion < 5) await toVersion5(db);
      if (fresh.catalogVersion < 6) await toVersion6(db);
      await db.businessSettings.update({ where: { id: 1 }, data: { catalogVersion: CATALOG_VERSION } });
      console.log(`Catalogue upgraded to version ${CATALOG_VERSION}.`);
    },
    { maxWait: 20_000, timeout: 120_000 },
  );
}

run()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
