import { occasion, occasionPhotos } from "@/lib/occasions";
import { getSettings } from "@/lib/settings";
import { SHARE_SIZE, SHARE_TYPE, shareImage } from "@/lib/share-image";

export const dynamic = "force-dynamic";
export const alt = "Graduation photos by Jcphotovision in Tallahassee";
export const size = SHARE_SIZE;
export const contentType = SHARE_TYPE;

/** The page's leading photo, or the home page photo when it has none. */
export default async function Image() {
  const [lead] = await occasionPhotos(occasion("graduation").photos);
  return shareImage(lead?.url ?? (await getSettings()).heroImage);
}
