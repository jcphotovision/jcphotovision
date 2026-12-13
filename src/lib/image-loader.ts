// Custom next/image loader.
// The studio's photos in public/photos come in two sizes: a large copy and a small "-sm"
// copy (see prisma/photos.ts), so small renditions get the small file. Other sources are
// returned as-is (uploads are pre-resized at upload time in phase 3).

type LoaderArgs = { src: string; width: number; quality?: number };

/** Widths up to this many pixels use the small copy (its long edge is 800–1200 px). */
const SMALL_MAX_WIDTH = 828;

export default function imageLoader({ src, width }: LoaderArgs): string {
  if (src.startsWith("/photos/") && src.endsWith(".webp") && !src.endsWith("-sm.webp")) {
    const file = width <= SMALL_MAX_WIDTH ? src.replace(/\.webp$/, "-sm.webp") : src;
    return `${file}?w=${width}`;
  }
  return `${src}${src.includes("?") ? "&" : "?"}w=${width}`;
}
