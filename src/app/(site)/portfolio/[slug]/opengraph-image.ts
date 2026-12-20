import { prisma } from "@/lib/db";
import { getSettings } from "@/lib/settings";
import { SHARE_SIZE, SHARE_TYPE, shareImage } from "@/lib/share-image";

export const dynamic = "force-dynamic";
export const alt = "Portrait collection by Jcphotovision";
export const size = SHARE_SIZE;
export const contentType = SHARE_TYPE;

/** The collection's cover photo. */
export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const collection = await prisma.portfolioCollection.findFirst({ where: { slug, isPublished: true }, select: { coverImage: true } });
  return shareImage(collection?.coverImage ?? (await getSettings()).heroImage);
}
