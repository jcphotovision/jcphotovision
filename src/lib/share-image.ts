import "server-only";
import sharp from "sharp";
import { absoluteUrl } from "./seo";

// The picture shown when a page is shared (iMessage, Facebook, LINE, X…). The studio's photos are
// WebP, which some apps can't show, and mostly upright, which a wide preview would crop through the
// face. Each share image is therefore made here as the usual 1200×630 JPEG.

export const SHARE_SIZE = { width: 1200, height: 630 };
export const SHARE_TYPE = "image/jpeg";

/** Photos at least this wide (width ÷ height) fill the preview; narrower ones are shown whole. */
const FILL_MIN_ASPECT = 1.4;

/**
 * A wide photo is cropped around its focus point (percent of the photo, like CSS object-position);
 * an upright or square one is shown whole on a dark, blurred copy of itself.
 */
export async function shareImage(src: string | null | undefined, focus = { x: 50, y: 30 }): Promise<Response> {
  if (!src) return new Response("Not found", { status: 404 });
  const res = await fetch(absoluteUrl(src));
  if (!res.ok) return new Response("Not found", { status: 404 });
  const photo = Buffer.from(await res.arrayBuffer());

  const { width, height } = (await sharp(photo).metadata()).autoOrient;
  const composed = width / height >= FILL_MIN_ASPECT ? await crop(photo, width, height, focus) : await whole(photo);
  const jpeg = await composed.jpeg({ quality: 82, mozjpeg: true }).toBuffer();

  return new Response(new Uint8Array(jpeg), {
    headers: {
      "Content-Type": SHARE_TYPE,
      // Kept by the CDN for a day, so a new cover photo shows up without a deployment.
      "Cache-Control": "public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800",
    },
  });
}

async function crop(photo: Buffer, w: number, h: number, focus: { x: number; y: number }) {
  const scale = Math.max(SHARE_SIZE.width / w, SHARE_SIZE.height / h);
  const width = Math.max(SHARE_SIZE.width, Math.round(w * scale));
  const height = Math.max(SHARE_SIZE.height, Math.round(h * scale));
  return sharp(photo)
    .autoOrient()
    .resize(width, height)
    .extract({
      left: Math.round(((width - SHARE_SIZE.width) * focus.x) / 100),
      top: Math.round(((height - SHARE_SIZE.height) * focus.y) / 100),
      ...SHARE_SIZE,
    });
}

async function whole(photo: Buffer) {
  const [backdrop, front] = await Promise.all([
    sharp(photo).autoOrient().resize({ ...SHARE_SIZE, fit: "cover" }).blur(40).modulate({ brightness: 0.5 }).toBuffer(),
    sharp(photo).autoOrient().resize({ ...SHARE_SIZE, fit: "inside" }).toBuffer(),
  ]);
  return sharp(backdrop).composite([{ input: front, gravity: "centre" }]);
}
