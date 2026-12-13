// Pure helpers for services and packages — shared by the website, the booking wizard and the dashboard.
import { formatDuration } from "./time";

export type BookingModeValue = "INSTANT" | "APPROVAL";
export type DepositTypeValue = "PERCENT" | "FIXED";
export type ServiceStatusValue = "DRAFT" | "PUBLISHED" | "HIDDEN" | "ARCHIVED";
export type ServiceModeValue = "BOOKABLE" | "CONSULTATION_ONLY" | "QUOTE_ONLY";

export const SERVICE_STATUS: Record<ServiceStatusValue, { label: string; hint: string }> = {
  DRAFT: { label: "Draft", hint: "Only you can see it (use Preview)" },
  PUBLISHED: { label: "Published", hint: "Listed on the website and bookable" },
  HIDDEN: { label: "Hidden", hint: "Not listed, but bookable through its direct link" },
  ARCHIVED: { label: "Archived", hint: "Retired — kept for past bookings" },
};

export const SERVICE_MODE: Record<ServiceModeValue, { label: string; hint: string }> = {
  BOOKABLE: { label: "Packages", hint: "Clients pick a package and book online" },
  CONSULTATION_ONLY: { label: "Consultation only", hint: "No packages — clients request a consultation" },
  QUOTE_ONLY: { label: "Custom quote only", hint: "No packages — clients request a quote" },
};

/** Statuses a client can book from (Hidden = direct link only). */
export const BOOKABLE_STATUSES: ServiceStatusValue[] = ["PUBLISHED", "HIDDEN"];

type SaleFields = {
  price: number;
  salePrice: number | null;
  saleStartsAt: Date | string | null;
  saleEndsAt: Date | string | null;
};

/** A promotional price is live when it is lower than the price and inside its window. */
export function saleIsLive(p: SaleFields, now = new Date()): boolean {
  if (p.salePrice == null || p.salePrice >= p.price) return false;
  if (p.saleStartsAt && new Date(p.saleStartsAt) > now) return false;
  if (p.saleEndsAt && new Date(p.saleEndsAt) <= now) return false;
  return true;
}

export function effectivePrice(p: SaleFields, now = new Date()): number {
  return saleIsLive(p, now) ? p.salePrice! : p.price;
}

export function durationText(p: { durationMinutes: number; durationLabel?: string | null }): string {
  return p.durationLabel?.trim() || formatDuration(p.durationMinutes);
}

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

/** Only the allowances the studio has filled in — blank fields are never shown. */
export function allowanceLines(p: {
  editedImages: number | null;
  outfitChanges: number | null;
  backdropChanges: number | null;
  locationCount: number | null;
}): string[] {
  const lines: string[] = [];
  if (p.editedImages != null) lines.push(plural(p.editedImages, "edited image", "edited images"));
  if (p.outfitChanges != null) lines.push(p.outfitChanges === 0 ? "No outfit changes" : plural(p.outfitChanges, "outfit change", "outfit changes"));
  if (p.backdropChanges != null) lines.push(p.backdropChanges === 0 ? "One backdrop" : plural(p.backdropChanges, "backdrop change", "backdrop changes"));
  if (p.locationCount != null) lines.push(plural(p.locationCount, "location", "locations"));
  return lines;
}

/** The deposit a package actually uses: its own, or the studio default. */
export function resolveDeposit(
  p: { useDefaultDeposit: boolean; depositType: DepositTypeValue; depositValue: number },
  studio: { defaultDepositType: DepositTypeValue; defaultDepositValue: number },
): { depositType: DepositTypeValue; depositValue: number } {
  return p.useDefaultDeposit
    ? { depositType: studio.defaultDepositType, depositValue: studio.defaultDepositValue }
    : { depositType: p.depositType, depositValue: p.depositValue };
}

export function resolveBookingMode(pkgMode: BookingModeValue | null | undefined, serviceMode: BookingModeValue): BookingModeValue {
  return pkgMode ?? serviceMode;
}

// ─── Questionnaires ────────────────────────────────────────────────────

export type QuestionType = "short" | "long" | "choice" | "yesno" | "date";
export type Question = { id: string; label: string; type: QuestionType; options?: string[]; required: boolean };
export type QuestionnaireForm = { id: string; name: string; intro: string | null; questions: Question[] };
/** questionnaireId → questionId → answer */
export type Answers = Record<string, Record<string, string>>;

export const QUESTION_TYPES: { value: QuestionType; label: string }[] = [
  { value: "short", label: "Short answer" },
  { value: "long", label: "Paragraph" },
  { value: "choice", label: "Multiple choice" },
  { value: "yesno", label: "Yes / No" },
  { value: "date", label: "Date" },
];

/** Read the stored JSON defensively — anything malformed is dropped. */
export function parseQuestions(json: unknown): Question[] {
  if (!Array.isArray(json)) return [];
  const types = new Set(QUESTION_TYPES.map((t) => t.value));
  return json.flatMap((q): Question[] => {
    if (!q || typeof q !== "object") return [];
    const { id, label, type, options, required } = q as Record<string, unknown>;
    if (typeof id !== "string" || typeof label !== "string" || !label.trim() || !types.has(type as QuestionType)) return [];
    const opts = Array.isArray(options) ? options.filter((o): o is string => typeof o === "string" && o.trim() !== "") : undefined;
    if (type === "choice" && !opts?.length) return [];
    return [{ id, label: label.trim(), type: type as QuestionType, options: type === "choice" ? opts : undefined, required: required === true }];
  });
}

/** First unanswered required question, if any. */
export function missingAnswer(forms: QuestionnaireForm[], answers: Answers): { form: string; question: string } | null {
  for (const f of forms)
    for (const q of f.questions)
      if (q.required && !answers[f.id]?.[q.id]?.trim()) return { form: f.name, question: q.label };
  return null;
}
