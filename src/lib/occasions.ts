import "server-only";
import { prisma } from "./db";
import { DELIVERY_HOURS, NEARBY_TOWNS, PARKS, STUDIO_ADDRESS_LINE } from "./studio";
import { todayKey } from "./time";

// The studio's main lines of work, each with its own page written around what people in Tallahassee
// search for (docs/KEYWORDS.md). Only state what the photographer confirmed or the portfolio shows.
// Keep this list short: near-identical pages per school or town count as "doorway pages" with Google.

export type OccasionId = "graduation" | "family" | "holiday";

export type Occasion = {
  id: OccasionId;
  path: string;
  /** Short name for links */
  label: string;
  /** Browser and search title, without the studio's name */
  title: string;
  /** Search result text; `from` is the lowest price, e.g. "$100" */
  description: (from: string | null) => string;
  /** The small line of the heading: the words people search for */
  keyword: string;
  /** The large line of the heading; the middle part is set in italics */
  heading: [string, string, string];
  lead: string;
  /** `until` is the last day ("YYYY-MM-DD") a dated section is shown */
  sections: { title: string; body: string; until?: string }[];
  faq: { q: string; a: string }[];
  /** Services to book for this occasion, in the order shown */
  services: string[];
  /** Portfolio photos; the first one leads the page. Any no longer in the portfolio are left out. */
  photos: string[];
  /** Portfolio collection with more of the same */
  collection: string;
};

const photo = (name: string) => `/photos/${name}.webp`;

const DELIVERY = {
  q: "When will I get my photos?",
  a: `Edited photos are usually ready within ${DELIVERY_HOURS} hours. You can view and download them in an online gallery or receive them by email, and prints are available too.`,
};
const WEATHER = {
  q: "What if it rains?",
  a: "Outdoor sessions are rescheduled free of charge in bad weather. You can also choose a studio session, which doesn't depend on the weather.",
};

export const OCCASIONS: Occasion[] = [
  {
    id: "graduation",
    path: "/tallahassee-graduation-photographer",
    label: "Graduation photos",
    title: "Tallahassee Graduation Photographer: FSU & FAMU",
    description: (from) =>
      `Graduation photos in Tallahassee for FSU, FAMU and TSC grads, on campus or in the studio${from ? `, from ${from}` : ""}. Edited photos usually within ${DELIVERY_HOURS} hours.`,
    keyword: "Tallahassee graduation photographer",
    heading: ["You earned it. Let's make it ", "last", "."],
    lead: "Cap and gown portraits for FSU, FAMU and TSC graduates: on campus, around Tallahassee or in the studio.",
    sections: [
      {
        title: "On campus or in the studio",
        body: `An outdoor session takes place on campus, in a park such as ${PARKS.join(" or ")}, or at another spot that means something to you. A studio session gives you clean backdrops, steady light and no worries about the weather. Pick the length that suits you, from a quick set of portraits to a longer session.`,
      },
      {
        title: "FSU and FAMU graduates",
        body: "The photos on this page include FSU graduates at Westcott Fountain and Florida A&M graduates. If you're celebrating at FAMU, the university asks graduates not to climb or sit on its monuments, and not to use smoke bombs, champagne, confetti or paint.",
      },
      {
        title: "Spring 2027 graduation",
        body: "Commencement is on April 30 and May 1, 2027 at both FSU and FAMU. The best-known spots on campus get busy in the weeks before, so a weekday morning is a calmer time for photos. Check your university's website for the time of your own ceremony.",
        until: "2027-05-01",
      },
    ],
    faq: [
      {
        q: "Can you take my graduation photos at FSU or FAMU?",
        a: "Yes. Outdoor graduation sessions take place on campus or at another location you choose. Indoor and restricted areas on campus may need the university's permission first.",
      },
      {
        q: "Where else in Tallahassee can we take graduation photos?",
        a: `${PARKS.join(" and ")} are both options, and you can suggest another spot. Studio sessions are at ${STUDIO_ADDRESS_LINE}.`,
      },
      {
        q: "Should I take photos before or after the ceremony?",
        a: `Either works. Photos taken before the ceremony can be ready for your announcements and graduation party, since they're usually edited within ${DELIVERY_HOURS} hours.`,
      },
      DELIVERY,
      WEATHER,
    ],
    services: ["graduation-outdoor-sessions", "graduation-studio-sessions"],
    photos: ["grad-fountain", "grad-class-of", "grad-campus", "grad-laughing", "grad-letters", "grad-champagne", "grad-gold-dress", "grad-red-backdrop", "grad-stairs"].map(photo),
    collection: "graduates",
  },
  {
    id: "family",
    path: "/tallahassee-family-photographer",
    label: "Family photos",
    title: "Tallahassee Family Photographer & Portraits",
    description: (from) =>
      `Family photos in Tallahassee for parents and kids, siblings, grandparents and reunions, in the studio or outdoors${from ? `, from ${from}` : ""}. Book online.`,
    keyword: "Tallahassee family photographer",
    heading: ["Everyone you love, in one ", "frame", "."],
    lead: "Family portraits for parents and kids, siblings, grandparents and whole reunions, in the studio or outdoors.",
    sections: [
      {
        title: "In the studio or outdoors",
        body: `The studio is a good choice for babies, matching outfits and a clean or colorful backdrop. A park such as ${PARKS.join(" or ")} gives bigger groups more room, and children a chance to move around.`,
      },
      {
        title: "Every kind of family",
        body: "A mother and her son, brothers and sisters, three generations dressed in pink, a big extended family: they're all in the portfolio, along with expecting parents and newborns.",
      },
      {
        title: "In Tallahassee and nearby",
        body: `Sessions take place in Tallahassee, in ${NEARBY_TOWNS.join(", ")} and in other towns around it. There's no travel fee for those three towns. Tell me where your family gathers and we'll find a spot that works.`,
      },
    ],
    faq: [
      {
        q: "Where do family photo sessions take place?",
        a: `In the studio at ${STUDIO_ADDRESS_LINE}, or outdoors at a spot you choose, such as ${PARKS.join(" or ")}.`,
      },
      {
        q: "Is there a travel fee?",
        a: `Not in Tallahassee, ${NEARBY_TOWNS.slice(0, -1).join(", ")} or ${NEARBY_TOWNS.at(-1)}. If you have a place farther away in mind, ask before you book.`,
      },
      {
        q: "Do you photograph large or extended families?",
        a: "Yes. The portfolio includes extended family groups, in the studio and outdoors. Mention how many people are coming when you book.",
      },
      {
        q: "Do you take maternity photos?",
        a: "Yes. Both studio and outdoor sessions are suitable for maternity portraits, on your own or with your partner.",
      },
      DELIVERY,
      WEATHER,
    ],
    services: ["studio-sessions", "outdoor-sessions"],
    photos: ["mother-kids-autumn", "family-reunion", "family-pink", "mother-kids-faces", "christmas-family", "mother-daughter-porch", "family-porch", "maternity-couple", "mother-child-orange"].map(photo),
    collection: "family-ties",
  },
  {
    id: "holiday",
    path: "/tallahassee-holiday-photos",
    label: "Holiday photos",
    title: "Tallahassee Christmas & Holiday Photos",
    description: (from) =>
      `Christmas, Valentine's Day and Thanksgiving photo sessions in Tallahassee for families, couples and kids${from ? `, from ${from}` : ""}. Book online.`,
    keyword: "Holiday photos in Tallahassee",
    heading: ["Make the season worth ", "framing", "."],
    lead: "Christmas, Valentine's Day and Thanksgiving portraits for families, couples, kids, or just you.",
    sections: [
      {
        title: "Christmas",
        body: `Family portraits and playful sets for cards, gifts and the wall. Edited photos are usually ready within ${DELIVERY_HOURS} hours, so book early enough to leave time for printing and the mail.`,
      },
      {
        title: "Valentine's Day",
        body: "Roses, hearts and plenty of pink: for the two of you, for friends, or a portrait that's all your own. A session in late January or early February leaves time for prints before February 14.",
      },
      {
        title: "Thanksgiving",
        body: "When everyone is finally in the same town, take one good photo together. Studio and outdoor sessions both work for extended families.",
      },
    ],
    faq: [
      {
        q: "Which holidays can I book photos for?",
        a: "Christmas, Valentine's Day, Thanksgiving and other holidays you celebrate. Choose a studio or outdoor session and mention the occasion when you book.",
      },
      {
        q: "How late can I book Christmas card photos?",
        a: `Same-day sessions are often possible, and edited photos are usually ready within ${DELIVERY_HOURS} hours. Allow extra time for printing and mailing your cards.`,
      },
      DELIVERY,
      WEATHER,
    ],
    services: ["studio-sessions", "outdoor-sessions"],
    photos: ["christmas-shoulders", "christmas-family", "pink-hearts", "red-hearts", "valentine"].map(photo),
    collection: "family-ties",
  },
];

export const occasion = (id: OccasionId): Occasion => OCCASIONS.find((o) => o.id === id)!;

/** An occasion's photos that are still in the published portfolio, in its own order, with the portfolio's descriptions. */
export async function occasionPhotos(photos: string[]) {
  const rows = await prisma.portfolioImage.findMany({
    where: { url: { in: photos }, collection: { isPublished: true } },
    select: { url: true, alt: true },
  });
  const byUrl = new Map(rows.map((r) => [r.url, r]));
  return photos.flatMap((url) => byUrl.get(url) ?? []);
}

/** Sections to show today; a dated one disappears after its last day. */
export function currentSections(o: Occasion, timezone: string) {
  const today = todayKey(timezone);
  return o.sections.filter((s) => !s.until || today <= s.until);
}
