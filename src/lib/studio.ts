// Facts about the studio that the photographer confirmed (docs/STUDIO-FACTS.md) and that have no
// field in the dashboard yet. Pages and structured data read them from here, so they always agree.

/** The photographer's name as shown to clients. */
export const PHOTOGRAPHER = "Jasmine";
/** Photographing people professionally since. */
export const SINCE_YEAR = 2023;
/** The studio's street address. The space is rented (don't call it "my own studio"); the landlord agreed to show it. */
export const STUDIO_ADDRESS = { street: "3048 W Tharpe St", city: "Tallahassee", region: "FL", postalCode: "32303" };
/** "Tallahassee, FL 32303" */
export const STUDIO_CITY_LINE = `${STUDIO_ADDRESS.city}, ${STUDIO_ADDRESS.region} ${STUDIO_ADDRESS.postalCode}`;
/** "3048 W Tharpe St, Tallahassee, FL 32303" */
export const STUDIO_ADDRESS_LINE = `${STUDIO_ADDRESS.street}, ${STUDIO_CITY_LINE}`;
/** The address in Google Maps. */
export const STUDIO_MAP_URL = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(STUDIO_ADDRESS_LINE)}`;
/** The studio's other public profiles. Instagram has its own field in the dashboard settings. */
export const OTHER_PROFILES = [
  { name: "TikTok", handle: "@jcphotovision", url: "https://www.tiktok.com/@jcphotovision" },
  { name: "Threads", handle: "@jcphotovision", url: "https://www.threads.com/@jcphotovision" },
];
/** Public parks in Tallahassee where outdoor sessions can take place. */
export const PARKS = ["Cascades Park", "Tom Brown Park"];
/** Towns around Tallahassee where sessions also take place, without a travel fee. */
export const NEARBY_TOWNS = ["Quincy", "Havana", "Woodville"];
/** Edited photos are usually ready within this many hours. */
export const DELIVERY_HOURS = 48;
