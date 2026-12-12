import "server-only";
import { cache } from "react";
import { prisma } from "./db";

export const getSettings = cache(async () => {
  const existing = await prisma.businessSettings.findUnique({ where: { id: 1 } });
  return existing ?? prisma.businessSettings.create({ data: { id: 1 } });
});

export type Settings = Awaited<ReturnType<typeof getSettings>>;
