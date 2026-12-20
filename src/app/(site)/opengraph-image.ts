import { getSettings } from "@/lib/settings";
import { SHARE_SIZE, SHARE_TYPE, shareImage } from "@/lib/share-image";

export const dynamic = "force-dynamic";
export const alt = "Portrait by Jcphotovision, Tallahassee portrait photographer";
export const size = SHARE_SIZE;
export const contentType = SHARE_TYPE;

/** Every page without its own share image: the home page photo. */
export default async function Image() {
  const s = await getSettings();
  return shareImage(s.heroImage, { x: s.heroFocusX, y: s.heroFocusY });
}
