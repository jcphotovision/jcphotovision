// The public request forms: custom quotes, consultations and collaborations.
// Shared by the form (labels, inputs) and the server action (validation, storage).

export type RequestType = "quote" | "consultation" | "collaboration";
export type RequestField = {
  key: string;
  label: string;
  type: "text" | "textarea" | "select";
  options?: string[];
  placeholder?: string;
  required?: boolean;
  /** Stored in Inquiry.eventDate instead of the details list */
  eventDate?: boolean;
};

export const REQUEST_KIND = { quote: "QUOTE", consultation: "CONSULTATION", collaboration: "COLLABORATION" } as const;

export const REQUEST_COPY: Record<RequestType, { eyebrow: string; title: string; lead: string; messageLabel: string; messagePlaceholder: string; submit: string; thanks: string }> = {
  quote: {
    eyebrow: "Custom quote",
    title: "Request a custom quote.",
    lead: "Tell us about your plans and we'll put together a tailored offer — you can then pick your date and book it online.",
    messageLabel: "Tell us about your plans",
    messagePlaceholder: "The occasion, what you'd like covered, anything special…",
    submit: "Request a quote",
    thanks: "Thank you — your request is on its way. We'll review the details and send your custom offer by email.",
  },
  consultation: {
    eyebrow: "Consultation",
    title: "Let's talk it through.",
    lead: "Not sure which session is right, or planning something bigger? Request a consultation and we'll arrange a time to chat.",
    messageLabel: "What would you like to discuss?",
    messagePlaceholder: "A few words about what you have in mind…",
    submit: "Request a consultation",
    thanks: "Thank you — we'll be in touch shortly to arrange your consultation.",
  },
  collaboration: {
    eyebrow: "Collaborations",
    title: "Let's create together.",
    lead: "Models, brands and creatives — tell us about your idea. Every collaboration is reviewed personally; if it's a fit, you'll receive an offer with collaboration pricing to book your date.",
    messageLabel: "Concept & mood",
    messagePlaceholder: "The idea, the look and feel, references…",
    submit: "Send collaboration request",
    thanks: "Thank you — your collaboration request is in. Every request is reviewed personally and you'll hear back by email.",
  },
};

export const REQUEST_FIELDS: Record<RequestType, RequestField[]> = {
  quote: [
    { key: "eventDate", label: "Date", placeholder: "e.g. June 14, 2027 — or “next spring”", type: "text", eventDate: true },
    { key: "location", label: "Location or venue", type: "text" },
    { key: "guests", label: "Approximate number of guests", type: "text" },
    { key: "coverage", label: "Coverage you have in mind", placeholder: "e.g. ceremony and portraits, about 5 hours", type: "text" },
    { key: "budget", label: "Budget", type: "text" },
  ],
  consultation: [
    { key: "method", label: "How would you like to meet?", type: "select", options: ["Phone call", "Video call", "In person"], required: true },
    { key: "availability", label: "When are you usually free?", placeholder: "e.g. weekday evenings", type: "text" },
    { key: "eventDate", label: "Date of your session or event, if known", type: "text", eventDate: true },
  ],
  collaboration: [
    { key: "portfolio", label: "Instagram or portfolio link", type: "text", required: true },
    { key: "role", label: "You are a…", type: "select", options: ["Model", "Brand or business", "Stylist or makeup artist", "Designer", "Other creative"], required: true },
    { key: "projectType", label: "Type of project", type: "select", options: ["Model portfolio", "Business branding", "Fashion", "Editorial", "Commercial content", "Creative campaign", "Other"], required: true },
    { key: "eventDate", label: "Preferred dates", type: "text", eventDate: true },
    { key: "team", label: "Who else is involved?", placeholder: "Stylist, makeup artist, brand…", type: "text" },
    { key: "usage", label: "Where will the images be used?", type: "text" },
    { key: "compensation", label: "Collaboration terms", type: "select", options: ["Paid", "Trade (TFP)", "Open to discuss"], required: true },
  ],
};

export function isRequestType(v: unknown): v is RequestType {
  return v === "quote" || v === "consultation" || v === "collaboration";
}
