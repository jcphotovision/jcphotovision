import type { InquiryKind, InquiryStatus } from "@prisma/client";

export const KIND: Record<InquiryKind, { label: string; plural: string; tone: "neutral" | "gold" | "ink" | "warning" }> = {
  GENERAL: { label: "Message", plural: "Messages", tone: "neutral" },
  QUOTE: { label: "Quote request", plural: "Quotes", tone: "gold" },
  CONSULTATION: { label: "Consultation", plural: "Consultations", tone: "ink" },
  COLLABORATION: { label: "Collaboration", plural: "Collaborations", tone: "warning" },
};

export const STATUS: Record<InquiryStatus, string> = {
  NEW: "New",
  REPLIED: "Replied",
  APPROVED: "Offer sent",
  DECLINED: "Declined",
  ARCHIVED: "Archived",
};
