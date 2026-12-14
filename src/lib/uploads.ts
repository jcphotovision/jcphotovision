import "server-only";
import { randomUUID } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { put } from "@vercel/blob";
import { prisma } from "./db";

// Photos uploaded in the dashboard. The browser resizes each photo first (src/lib/prepare-photo.ts)
// and sends a large and a small copy; they are stored side by side as <id>.<ext> and <id>-sm.<ext>,
// which src/lib/image-loader.ts uses to serve the small copy to small images.
// Storage: Vercel Blob when a store is connected (production), else public/uploads on this computer
// (local development only). A connected store gives the project either BLOB_READ_WRITE_TOKEN or, on
// newer projects, BLOB_STORE_ID, which @vercel/blob uses with the deployment's OIDC token.

export const MAX_LARGE_BYTES = 3.4 * 1024 * 1024;
export const MAX_SMALL_BYTES = 1024 * 1024;
const MAX_SIDE = 4000;
const TYPES: Record<string, string> = { "image/webp": "webp", "image/jpeg": "jpg" };

export type UploadResult = { ok: true; url: string; width: number; height: number; filename: string } | { ok: false; message: string };

const fail = (message: string): UploadResult => ({ ok: false, message });

/** True when the bytes start like a file of the given type. */
async function looksLike(file: File, type: string): Promise<boolean> {
  const b = new Uint8Array(await file.slice(0, 12).arrayBuffer());
  if (type === "image/jpeg") return b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff;
  const ascii = (from: number, to: number) => String.fromCharCode(...b.slice(from, to));
  return ascii(0, 4) === "RIFF" && ascii(8, 12) === "WEBP";
}

/** Checks and stores a photo prepared in the browser. Callers must check the user is an admin. */
export async function storeUpload(fd: FormData): Promise<UploadResult> {
  const large = fd.get("large");
  const small = fd.get("small");
  if (!(large instanceof File) || !(small instanceof File)) return fail("No photo was received. Please try again.");
  const ext = TYPES[large.type];
  if (!ext || small.type !== large.type) return fail("Photos are sent as WebP or JPEG; please try again.");
  if (large.size > MAX_LARGE_BYTES || small.size > MAX_SMALL_BYTES) return fail("That photo is too large to upload.");
  if (!(await looksLike(large, large.type)) || !(await looksLike(small, small.type))) return fail("That file isn't a photo.");
  const width = Number(fd.get("width"));
  const height = Number(fd.get("height"));
  const sizeOk = (n: number) => Number.isInteger(n) && n >= 1 && n <= MAX_SIDE;
  if (!sizeOk(width) || !sizeOk(height)) return fail("That photo's size couldn't be read.");
  const filename = String(fd.get("filename") ?? "").replace(/[^\w .()-]/g, "").trim().slice(0, 120) || "Photo";

  const id = `${Date.now().toString(36)}-${randomUUID().slice(0, 8)}`;
  const names = [`${id}.${ext}`, `${id}-sm.${ext}`];
  let url: string;
  try {
    if (process.env.BLOB_READ_WRITE_TOKEN || process.env.BLOB_STORE_ID) {
      const options = { access: "public" as const, contentType: large.type, addRandomSuffix: false, cacheControlMaxAge: 60 * 60 * 24 * 365 };
      const [stored] = await Promise.all([put(`uploads/${names[0]}`, large, options), put(`uploads/${names[1]}`, small, options)]);
      url = stored.url;
    } else if (process.env.VERCEL) {
      return fail("Photo uploads aren't switched on yet: connect a Vercel Blob store to this project (see docs/DEPLOY.md).");
    } else {
      const dir = path.join(process.cwd(), "public", "uploads");
      await mkdir(dir, { recursive: true });
      await Promise.all([
        writeFile(path.join(dir, names[0]), Buffer.from(await large.arrayBuffer())),
        writeFile(path.join(dir, names[1]), Buffer.from(await small.arrayBuffer())),
      ]);
      url = `/uploads/${names[0]}`;
    }
  } catch (error) {
    console.error("Photo upload failed", error);
    return fail("The photo couldn't be saved. Please try again.");
  }

  await prisma.upload.create({ data: { id, url, filename, width, height, sizeBytes: large.size } });
  return { ok: true, url, width, height, filename };
}
