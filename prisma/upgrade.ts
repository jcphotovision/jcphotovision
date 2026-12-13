/* Brings an existing database up to the current default catalogue.
 * Runs on every Vercel build after the seed (see package.json "vercel-build") and locally
 * via `npm run db:upgrade`. It only acts once per CATALOG_VERSION, so the studio's own
 * edits are never overwritten.
 *
 * Version 2: services with nested Bronze / Silver / Golden packages. The old demo
 * services are archived (past bookings keep pointing at them), the eight default services
 * are created, and portfolio collections move to the closest new service. */
import { PrismaClient } from "@prisma/client";
import { CATALOG_VERSION, DEFAULT_QUESTIONNAIRE, DEFAULT_SERVICES, installDefaultCatalog } from "./catalog";
import { databaseUrl } from "../src/lib/database-url";

try {
  process.loadEnvFile();
} catch {
  /* .env is optional */
}

const prisma = new PrismaClient({ datasourceUrl: databaseUrl() });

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

  const newSlugs = new Set(DEFAULT_SERVICES.map((s) => s.slug));
  await prisma.$transaction(
    async (db) => {
      // Re-check inside the transaction so two builds running at once can't both upgrade.
      const fresh = await db.businessSettings.findUniqueOrThrow({ where: { id: 1 } });
      if (fresh.catalogVersion >= CATALOG_VERSION) return;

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

      // 4. $50 default booking deposit, and remember that this version is installed.
      await db.businessSettings.update({
        where: { id: 1 },
        data: { catalogVersion: CATALOG_VERSION, defaultDepositType: "FIXED", defaultDepositValue: 5000 },
      });
      console.log(`Catalogue upgraded to version ${CATALOG_VERSION}: archived ${oldIds.length} old services, added ${Object.keys(installed).length}.`);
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
