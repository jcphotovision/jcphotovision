import "server-only";
import type { Prisma, ServiceStatus } from "@prisma/client";
import { type QuestionnaireForm, allowanceLines, durationText, effectivePrice, parseQuestions, resolveDeposit, saleIsLive } from "./catalog";
import { prisma } from "./db";
import type { Settings } from "./settings";
import { splitLines } from "./utils";

export type RequestType = "quote" | "consultation" | "collaboration";

export const REQUEST_LABEL: Record<RequestType, string> = {
  quote: "Request a custom quote",
  consultation: "Request a consultation",
  collaboration: "Request a collaboration",
};

const serviceInclude = {
  packages: {
    where: { isActive: true },
    orderBy: { sortOrder: "asc" },
    include: {
      addOns: { where: { isActive: true }, select: { id: true } },
      questionnaires: { where: { isActive: true }, select: { id: true } },
      contractTemplate: { select: { body: true } },
    },
  },
  addOns: { where: { isActive: true }, select: { id: true } },
  questionnaires: { where: { isActive: true }, select: { id: true } },
  contractTemplate: { select: { body: true } },
} satisfies Prisma.ServiceCategoryInclude;

type ServiceRow = Prisma.ServiceCategoryGetPayload<{ include: typeof serviceInclude }>;

export function serviceRequests(s: Pick<ServiceRow, "mode" | "allowQuoteRequests" | "allowConsultationRequests" | "allowCollaborationRequests">) {
  const types: RequestType[] = [];
  if (s.allowQuoteRequests || s.mode === "QUOTE_ONLY") types.push("quote");
  if (s.allowConsultationRequests || s.mode === "CONSULTATION_ONLY") types.push("consultation");
  if (s.allowCollaborationRequests) types.push("collaboration");
  return types.map((type) => ({ type, label: REQUEST_LABEL[type] }));
}

/**
 * Services for the website, shaped for the booking wizard and the services pages.
 * `statuses` decides what is visible: Published by default; pages that are reached by a
 * direct link also allow Hidden, and the studio's preview allows Drafts.
 */
export async function loadServices(settings: Settings, where: Prisma.ServiceCategoryWhereInput, statuses: ServiceStatus[] = ["PUBLISHED"]) {
  const now = new Date();
  const [rows, defaultTemplate] = await Promise.all([
    prisma.serviceCategory.findMany({ where: { ...where, status: { in: statuses } }, orderBy: { sortOrder: "asc" }, include: serviceInclude }),
    prisma.contractTemplate.findFirst({ where: { isDefault: true }, select: { body: true } }),
  ]);
  return rows.map((s) => shapeService(s, settings, now, defaultTemplate?.body ?? null));
}

function shapeService(s: ServiceRow, settings: Settings, now: Date, defaultContract: string | null) {
  const bookable = s.mode === "BOOKABLE";
  const packages = bookable
    ? s.packages.map((p) => {
        const deposit = resolveDeposit(p, settings);
        return {
          id: p.id,
          slug: p.slug,
          name: p.name,
          subtitle: p.subtitle,
          description: p.description,
          price: p.price,
          salePrice: saleIsLive(p, now) ? p.salePrice : null,
          saleLabel: p.saleLabel,
          saleEndsAt: saleIsLive(p, now) ? p.saleEndsAt : null,
          durationMinutes: p.durationMinutes,
          duration: durationText(p),
          durationLabel: p.durationLabel,
          depositType: deposit.depositType,
          depositValue: deposit.depositValue,
          coverImage: p.coverImage,
          isFeatured: p.isFeatured,
          highlights: [...allowanceLines(p), ...splitLines(p.inclusions)],
          addOnIds: [...new Set([...s.addOns, ...p.addOns].map((a) => a.id))],
          questionnaireIds: [...new Set([...s.questionnaires, ...p.questionnaires].map((q) => q.id))],
          bookingMode: p.bookingMode ?? s.bookingMode,
          contractBody: p.contractTemplate?.body ?? s.contractTemplate?.body ?? defaultContract,
        };
      })
    : [];
  const prices = s.packages.map((p) => effectivePrice(p, now));
  return {
    id: s.id,
    slug: s.slug,
    name: s.name,
    tagline: s.tagline,
    description: s.description,
    coverImage: s.coverImage,
    status: s.status,
    mode: s.mode,
    bookingMode: s.bookingMode,
    fromPrice: bookable && prices.length ? Math.min(...prices) : null,
    requests: serviceRequests(s),
    packages,
  };
}

export type PublicService = ReturnType<typeof shapeService>;

export async function loadQuestionnaires(ids: string[]): Promise<QuestionnaireForm[]> {
  if (!ids.length) return [];
  const rows = await prisma.questionnaire.findMany({ where: { id: { in: ids }, isActive: true } });
  return rows.map((q) => ({ id: q.id, name: q.name, intro: q.intro, questions: parseQuestions(q.questions) })).filter((q) => q.questions.length > 0);
}
