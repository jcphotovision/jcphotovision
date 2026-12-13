// Runs in the browser: turns a chosen photo into the large and small copies the dashboard
// uploads (see src/lib/uploads.ts). Resizing here keeps uploads small and fast, even from a phone.

const LARGE_SIDE = 2400;
const SMALL_SIDE = 1000;
const MAX_INPUT_BYTES = 60 * 1024 * 1024;
const MAX_LARGE_BYTES = 3.3 * 1024 * 1024;

export type PreparedPhoto = { large: Blob; small: Blob; width: number; height: number; type: string };

function toBlob(canvas: HTMLCanvasElement, type: string, quality: number): Promise<Blob> {
  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("The photo couldn't be prepared."))), type, quality),
  );
}

function draw(bitmap: ImageBitmap, maxSide: number): HTMLCanvasElement {
  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("The photo couldn't be prepared.");
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  return canvas;
}

export async function preparePhoto(file: File): Promise<PreparedPhoto> {
  if (file.size > MAX_INPUT_BYTES) throw new Error("That file is over 60 MB. Please choose a smaller photo.");
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  } catch {
    throw new Error("This browser can't open that file. Choose a JPEG, PNG or WebP photo (iPhone photos are converted automatically in Safari).");
  }
  try {
    const big = draw(bitmap, LARGE_SIDE);
    // WebP where the browser can encode it, JPEG otherwise.
    let type = "image/webp";
    let large = await toBlob(big, type, 0.82);
    if (large.type !== type) {
      type = "image/jpeg";
      large = await toBlob(big, type, 0.85);
    }
    for (const quality of [0.72, 0.6]) {
      if (large.size <= MAX_LARGE_BYTES) break;
      large = await toBlob(big, type, quality);
    }
    if (large.size > MAX_LARGE_BYTES) throw new Error("That photo is too detailed to upload. Please try a different one.");
    const small = await toBlob(draw(bitmap, SMALL_SIDE), type, 0.8);
    return { large, small, width: big.width, height: big.height, type };
  } finally {
    bitmap.close();
  }
}
