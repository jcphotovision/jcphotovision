// Custom next/image loader.
// The studio's photos (public/photos) and photos uploaded in the dashboard (Vercel Blob, or
// public/uploads in local development) each come in two sizes: a large copy and a small "-sm"
// copy beside it (see prisma/photos.ts and src/lib/uploads.ts), so small renditions get the
// small file. Other sources are returned as-is.

type LoaderArgs = { src: string; width: number; quality?: number };

/** Widths up to this many pixels use the small copy (its long edge is 800–1200 px). */
const SMALL_MAX_WIDTH = 828;

/** Photos that have a "-sm" copy beside them; captures the name without its extension. */
const SIZED = /^((?:\/photos\/|\/uploads\/|https:\/\/[a-z0-9-]+\.public\.blob\.vercel-storage\.com\/uploads\/)[\w.-]+?)(\.webp|\.jpg)$/i;

export default function imageLoader({ src, width }: LoaderArgs): string {
  const sized = src.match(SIZED);
  if (sized && !sized[1].endsWith("-sm")) {
    const file = width <= SMALL_MAX_WIDTH ? `${sized[1]}-sm${sized[2]}` : src;
    return `${file}?w=${width}`;
  }
  return `${src}${src.includes("?") ? "&" : "?"}w=${width}`;
}
