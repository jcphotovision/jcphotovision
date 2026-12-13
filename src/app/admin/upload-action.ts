"use server";

import { requireAdmin } from "@/lib/auth";
import { storeUpload, type UploadResult } from "@/lib/uploads";

/** Uploads a photo from the dashboard (see src/lib/uploads.ts). */
export async function uploadPhoto(fd: FormData): Promise<UploadResult> {
  await requireAdmin();
  return storeUpload(fd);
}
