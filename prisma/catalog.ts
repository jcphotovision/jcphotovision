/* The studio's default services and packages.
 * Used by the demo seed (empty database) and by prisma/upgrade.ts (a database that
 * still has the old demo catalogue). Everything here is only a starting point: names,
 * descriptions, prices and durations are all editable in Dashboard → Services.
 * Package benefits (edited images, outfit changes…) are deliberately left empty until
 * the studio decides them. */
import type { Prisma } from "@prisma/client";
import { photos, type PhotoKey } from "./photos";

/** Bump when the default catalogue changes in a way existing databases should receive. */
export const CATALOG_VERSION = 6;

/** The About page's text, adapted from Jasmine's own introduction. A blank line starts a new paragraph. */
export const DEFAULT_ABOUT_TEXT = [
  "I'm also a theatre student at Florida State University. The performing arts shape the way I tell a story, and the attention I give to every detail. My portraits pair a modern editorial look with a timeless feel.",
  "Every session is planned around you, in a comfortable and inclusive space where you can be yourself. I want your photos to show your confidence, your emotion and your individuality, and to turn a meaningful moment into a lasting memory.",
].join("\n\n");

type Tier = { price: number; minutes: number; label?: string };

type ServiceDef = {
  slug: string;
  name: string;
  tagline: string;
  description: string;
  cover: PhotoKey;
  /** Bronze, Silver, Golden */
  tiers: [Tier, Tier, Tier];
  allowQuoteRequests?: boolean;
  allowConsultationRequests?: boolean;
  allowCollaborationRequests?: boolean;
};

const TIER_NAMES = [
  { key: "bronze", name: "Bronze Package" },
  { key: "silver", name: "Silver Package" },
  { key: "golden", name: "Golden Package" },
] as const;

export const DEFAULT_SERVICES: ServiceDef[] = [
  {
    slug: "studio-sessions",
    name: "Studio Sessions",
    tagline: "Portraits in the studio",
    description: "Suitable for birthdays, holidays, family, maternity, couples, and individual portraits.",
    cover: "roseGlam",
    tiers: [
      { price: 150, minutes: 50 },
      { price: 250, minutes: 120 },
      { price: 350, minutes: 180 },
    ],
  },
  {
    slug: "outdoor-sessions",
    name: "Outdoor Sessions",
    tagline: "Portraits on location",
    description: "Suitable for lifestyle photography, birthdays, family, maternity, and outdoor portraits.",
    cover: "treeLight",
    tiers: [
      { price: 200, minutes: 60 },
      { price: 300, minutes: 120 },
      { price: 400, minutes: 180 },
    ],
  },
  {
    slug: "graduation-studio-sessions",
    name: "Graduation — Studio Sessions",
    tagline: "Graduation portraits in the studio",
    description: "Graduation portraits photographed in the studio.",
    cover: "gradLaughing",
    tiers: [
      { price: 125, minutes: 50 },
      { price: 225, minutes: 120 },
      { price: 325, minutes: 180 },
    ],
  },
  {
    slug: "graduation-outdoor-sessions",
    name: "Graduation — Outdoor Sessions",
    tagline: "Graduation portraits on location",
    description: "Graduation portraits photographed outdoors, on campus or at a location of your choice.",
    cover: "gradFountain",
    tiers: [
      { price: 100, minutes: 30 },
      { price: 175, minutes: 60 },
      { price: 275, minutes: 120 },
    ],
  },
  {
    slug: "event-sessions",
    name: "Event Sessions",
    tagline: "Coverage for your event",
    description: "Photography coverage for your event — by the hour, for half a day or for the full day.",
    cover: "familyReunion",
    tiers: [
      { price: 250, minutes: 120 },
      { price: 550, minutes: 240, label: "Half day" },
      { price: 1050, minutes: 480, label: "Full day" },
    ],
  },
  {
    slug: "proposal-wedding-sessions",
    name: "Proposal & Wedding Sessions",
    tagline: "Proposals, engagements and intimate weddings",
    description: "Suitable for surprise proposals, engagements, intimate weddings, and elopements.",
    cover: "maternityHold",
    tiers: [
      { price: 150, minutes: 30 },
      { price: 250, minutes: 60 },
      { price: 450, minutes: 240 },
    ],
    allowQuoteRequests: true,
    allowConsultationRequests: true,
  },
  {
    slug: "headshot-sessions",
    name: "Headshot Sessions",
    tagline: "Headshots and professional portraits",
    description: "Suitable for acting headshots, professional headshots, corporate portraits, and personal profiles.",
    cover: "headshotLocs",
    tiers: [
      { price: 100, minutes: 30 },
      { price: 200, minutes: 60 },
      { price: 300, minutes: 120 },
    ],
  },
  {
    slug: "creativity-sessions",
    name: "Creativity Sessions",
    tagline: "Portfolios, branding and creative collaborations",
    description:
      "Suitable for model portfolio development, creative collaborations, business branding, fashion, editorial photography, commercial content, and creative campaigns.",
    cover: "cloudsSugarPie",
    tiers: [
      { price: 150, minutes: 60 },
      { price: 250, minutes: 120 },
      { price: 350, minutes: 180 },
    ],
    allowCollaborationRequests: true,
  },
];

export const DEFAULT_QUESTIONNAIRE = {
  name: "Session questionnaire",
  intro: "A few quick questions so we can plan your session.",
  questions: [
    { id: "occasion", label: "What is the occasion for your session?", type: "short", required: true },
    { id: "people", label: "Who will be photographed?", type: "short", required: true },
    { id: "notes", label: "Is there anything you'd like us to know beforehand?", type: "long", required: false },
  ],
};

export type InstalledPackage = { id: string; slug: string; name: string; price: number; durationMinutes: number };
export type InstalledService = { id: string; slug: string; name: string; packages: InstalledPackage[] };

/**
 * Create the default services (skipping any slug that already exists) with their
 * Bronze / Silver / Golden packages. Returns what was created, keyed by service slug.
 */
export async function installDefaultCatalog(
  db: Prisma.TransactionClient,
  opts: { addOnIds?: string[]; questionnaireIds?: string[]; firstSortOrder?: number } = {},
): Promise<Record<string, InstalledService>> {
  const existing = new Set((await db.serviceCategory.findMany({ select: { slug: true } })).map((s) => s.slug));
  const installed: Record<string, InstalledService> = {};
  let sortOrder = opts.firstSortOrder ?? 1;

  for (const def of DEFAULT_SERVICES) {
    if (existing.has(def.slug)) continue;
    const service = await db.serviceCategory.create({
      data: {
        slug: def.slug,
        name: def.name,
        tagline: def.tagline,
        description: def.description,
        coverImage: photos[def.cover].src,
        sortOrder: sortOrder++,
        status: "PUBLISHED",
        mode: "BOOKABLE",
        bookingMode: "INSTANT",
        allowQuoteRequests: !!def.allowQuoteRequests,
        allowConsultationRequests: !!def.allowConsultationRequests,
        allowCollaborationRequests: !!def.allowCollaborationRequests,
        addOns: opts.addOnIds?.length ? { connect: opts.addOnIds.map((id) => ({ id })) } : undefined,
        questionnaires: opts.questionnaireIds?.length ? { connect: opts.questionnaireIds.map((id) => ({ id })) } : undefined,
      },
    });
    const packages: InstalledPackage[] = [];
    for (const [i, tier] of def.tiers.entries()) {
      const p = await db.package.create({
        data: {
          slug: `${def.slug}-${TIER_NAMES[i].key}`,
          categoryId: service.id,
          name: TIER_NAMES[i].name,
          price: tier.price * 100,
          durationMinutes: tier.minutes,
          durationLabel: tier.label ?? null,
          useDefaultDeposit: true,
          depositType: "FIXED",
          depositValue: 5000,
          sortOrder: i + 1,
        },
      });
      packages.push({ id: p.id, slug: p.slug, name: p.name, price: p.price, durationMinutes: p.durationMinutes });
    }
    installed[def.slug] = { id: service.id, slug: service.slug, name: service.name, packages };
  }
  return installed;
}
