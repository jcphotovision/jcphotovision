import { formatMoney } from "./money";
import { formatDate, formatDuration, formatTime } from "./time";

// Contract template rendering — pure, shared by the wizard preview and the server snapshot.

export const CONTRACT_PLACEHOLDERS = [
  { key: "business_name", label: "Studio name" },
  { key: "client_name", label: "Client full name" },
  { key: "client_email", label: "Client email" },
  { key: "service_name", label: "Service name" },
  { key: "package_name", label: "Package name" },
  { key: "session_date", label: "Session date" },
  { key: "session_time", label: "Session start time" },
  { key: "duration", label: "Session length" },
  { key: "location", label: "Location preference" },
  { key: "add_ons", label: "Selected add-ons" },
  { key: "total", label: "Total price" },
  { key: "deposit", label: "Deposit due today" },
  { key: "balance", label: "Remaining balance" },
  { key: "today", label: "Date of signing" },
] as const;

export type ContractVars = Partial<Record<(typeof CONTRACT_PLACEHOLDERS)[number]["key"], string>>;

export function renderContract(body: string, vars: ContractVars): string {
  return body.replace(/\{\{\s*([a-z_]+)\s*\}\}/g, (match, key: string) => {
    const v = vars[key as keyof ContractVars];
    return v !== undefined && v !== "" ? v : match.includes("location") ? "To be agreed" : "—";
  });
}

export type ContractBlock =
  | { type: "h"; text: string }
  | { type: "p"; text: string }
  | { type: "ul"; items: string[] };

/** Tiny, safe markdown subset: "## heading", "- bullet", blank-line paragraphs. */
export function parseContract(text: string): ContractBlock[] {
  const blocks: ContractBlock[] = [];
  let para: string[] = [];
  let list: string[] = [];
  const flush = () => {
    if (para.length) blocks.push({ type: "p", text: para.join(" ") });
    if (list.length) blocks.push({ type: "ul", items: list });
    para = [];
    list = [];
  };
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line) {
      flush();
    } else if (line.startsWith("#")) {
      flush();
      blocks.push({ type: "h", text: line.replace(/^#+\s*/, "") });
    } else if (line.startsWith("- ")) {
      if (para.length) {
        blocks.push({ type: "p", text: para.join(" ") });
        para = [];
      }
      list.push(line.slice(2));
    } else {
      if (list.length) {
        blocks.push({ type: "ul", items: list });
        list = [];
      }
      para.push(line);
    }
  }
  flush();
  return blocks;
}

// ─── Variables ─────────────────────────────────────────────────────────


export function buildContractVars(o: {
  businessName: string;
  clientName: string;
  clientEmail: string;
  serviceName?: string | null;
  packageName: string;
  durationMinutes: number;
  durationLabel?: string | null;
  startAt: Date;
  timezone: string;
  currency: string;
  location?: string | null;
  lines: { name: string; quantity: number }[];
  total: number;
  deposit: number;
  signedOn: Date;
}): ContractVars {
  const fmt = (c: number) => formatMoney(c, o.currency);
  return {
    business_name: o.businessName,
    client_name: o.clientName,
    client_email: o.clientEmail,
    service_name: o.serviceName ?? undefined,
    package_name: o.packageName,
    session_date: formatDate(o.startAt, o.timezone),
    session_time: formatTime(o.startAt, o.timezone),
    duration: o.durationLabel?.trim() || formatDuration(o.durationMinutes),
    location: o.location?.trim() || undefined,
    add_ons: o.lines.length ? o.lines.map((l) => (l.quantity > 1 ? `${l.name} × ${l.quantity}` : l.name)).join(", ") : "None",
    total: fmt(o.total),
    deposit: fmt(o.deposit),
    balance: fmt(o.total - o.deposit),
    today: formatDate(o.signedOn, o.timezone),
  };
}
