import { prisma } from "@/lib/db";
import { getSettings } from "@/lib/settings";
import { SHARE_SIZE, SHARE_TYPE, shareImage } from "@/lib/share-image";

export const dynamic = "force-dynamic";
export const alt = "Photography session by Jcphotovision";
export const size = SHARE_SIZE;
export const contentType = SHARE_TYPE;

/** The service's cover photo, or the home page photo when it has none. */
export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const service = await prisma.serviceCategory.findFirst({ where: { slug, status: { in: ["PUBLISHED", "HIDDEN"] } }, select: { coverImage: true } });
  return shareImage(service?.coverImage ?? (await getSettings()).heroImage);
}
