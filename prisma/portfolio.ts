/* The studio's portfolio collections, built from its own photography (prisma/photos.ts).
 * Used by the demo seed (empty database) and by prisma/upgrade.ts (a database that still
 * shows the old stock demo collections). Titles, text and photos are all editable in
 * Dashboard → Portfolio. */
import type { Prisma } from "@prisma/client";
import { photos, type PhotoKey } from "./photos";

type CollectionDef = {
  slug: string;
  title: string;
  subtitle: string;
  description: string;
  location: string;
  /** Slug of the service the collection belongs to. */
  service: string;
  cover: PhotoKey;
  featured?: boolean;
  images: PhotoKey[];
};

export const DEFAULT_COLLECTIONS: CollectionDef[] = [
  {
    slug: "milestones",
    title: "Milestones",
    subtitle: "Birthdays & sweet sixteens",
    description: "First birthdays, sweet sixteens and every big number after — themed sets built around the person turning another year.",
    location: "In the studio",
    service: "studio-sessions",
    cover: "sweetSixteenCake",
    featured: true,
    images: ["sweetSixteenCake", "sweetSixteenRoses", "twentySequin", "firstBirthdayBoss", "sweetSixteenBalloons", "cakeTwentyTwo", "sweetSixteenKiss", "twentyOne", "farmBirthday", "rosesSmile", "sweetSixteenCakeHold", "sweetSixteenPair"],
  },
  {
    slug: "graduates",
    title: "The Graduates",
    subtitle: "Graduation portraits",
    description: "Caps, gowns, stoles and the campus spots that meant the most — graduation portraits on location and in the studio.",
    location: "On campus & in the studio",
    service: "graduation-outdoor-sessions",
    cover: "gradCampus",
    featured: true,
    images: ["gradCampus", "gradLaughing", "gradStairs", "gradRedBackdrop", "gradFountain", "gradWindow", "gradLetters", "gradGoldDress", "gradBalcony", "gradClassOf", "gradChampagne", "gradMonochrome", "gradWhiteTop"],
  },
  {
    slug: "color-studies",
    title: "Color Studies",
    subtitle: "Creative & themed sets",
    description: "Clouds, hearts, guitars and bold colour — creative shoots dreamed up with each client, styled down to the last detail.",
    location: "In the studio",
    service: "creativity-sessions",
    cover: "cloudsHeart",
    featured: true,
    images: ["cloudsHeart", "blueBraids", "pinkHearts", "guitarStanding", "cloudsSugarPie", "furHood", "blueCurtain", "redHearts", "glitterRed", "blueBonnet", "valentine", "orangeGlasses", "guitarCrouch", "glitterScream", "blueCrochet", "guitarScream", "crewUrban"],
  },
  {
    slug: "glow",
    title: "Glow",
    subtitle: "Studio beauty portraits",
    description: "Polished hair and make-up, soft light and roses — beauty portraits that feel like the best version of you.",
    location: "In the studio",
    service: "studio-sessions",
    cover: "pinkRose",
    featured: true,
    images: ["pinkRose", "roseGlam", "curlsYellow", "braidsGlam", "overShoulder", "redGlam", "roseBite", "offShoulder", "nailsGlam", "curlsSmile", "cowboyHat"],
  },
  {
    slug: "family-ties",
    title: "Family Ties",
    subtitle: "Families & siblings",
    description: "Mothers, daughters, brothers and the whole extended family — portraits of the people who matter most, together.",
    location: "Studio & on location",
    service: "outdoor-sessions",
    cover: "motherSonSweater",
    images: ["motherSonSweater", "motherChildOrange", "christmasShoulders", "familyPink", "motherKidsFaces", "siblingsSepia", "motherDaughterStack", "christmasFamily", "motherKidsAutumn", "motherDaughterHug", "motherKidsOutdoor", "familyPorch", "motherDaughterPorch", "familyReunion", "motherBabyKiss"],
  },
  {
    slug: "new-life",
    title: "New Life",
    subtitle: "Maternity & newborn",
    description: "Expecting parents and brand-new babies — gentle portraits of the season when everything changes.",
    location: "In the studio",
    service: "studio-sessions",
    cover: "maternityTulle",
    images: ["maternityTulle", "maternityHold", "newbornMonth", "maternityStanding", "babyGaze", "maternityCouple"],
  },
  {
    slug: "modern-men",
    title: "Modern Men",
    subtitle: "Men's portraiture",
    description: "Sharp suits, denim and a little attitude — confident portraits for men, in the studio and out on the street.",
    location: "Studio & on location",
    service: "studio-sessions",
    cover: "suitCigar",
    images: ["suitCigar", "locsPortrait", "fenceSitting", "whiteSuit", "denimOrange", "fenceJacket", "denimDoor", "flagFront", "locsGrit", "fenceScream", "flagBack"],
  },
];

/**
 * Create the default portfolio collections (skipping any slug that already exists).
 * Each collection is linked to its service when that service exists. Returns how many were created.
 */
export async function installDefaultPortfolio(db: Prisma.TransactionClient, opts: { firstSortOrder?: number } = {}): Promise<number> {
  const existing = new Set((await db.portfolioCollection.findMany({ select: { slug: true } })).map((c) => c.slug));
  const services = new Map((await db.serviceCategory.findMany({ select: { id: true, slug: true } })).map((s) => [s.slug, s.id]));
  let sortOrder = opts.firstSortOrder ?? 1;
  let created = 0;

  for (const c of DEFAULT_COLLECTIONS) {
    if (existing.has(c.slug)) continue;
    await db.portfolioCollection.create({
      data: {
        slug: c.slug,
        title: c.title,
        subtitle: c.subtitle,
        description: c.description,
        location: c.location,
        categoryId: services.get(c.service) ?? null,
        coverImage: photos[c.cover].src,
        isFeatured: !!c.featured,
        sortOrder: sortOrder++,
        images: {
          create: c.images.map((key, idx) => ({
            url: photos[key].src,
            width: photos[key].width,
            height: photos[key].height,
            alt: photos[key].alt,
            sortOrder: idx,
          })),
        },
      },
    });
    created++;
  }
  return created;
}
