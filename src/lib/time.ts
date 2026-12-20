// Timezone helpers built on Intl — safe to import from client and server.
// All availability is defined as wall-clock time in the business timezone,
// converted to UTC instants for storage.

function partsInTz(date: Date, timeZone: string) {
  const dtf = new Intl.DateTimeFormat("en-US", {
    timeZone,
    hourCycle: "h23",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
  const p: Record<string, string> = {};
  for (const part of dtf.formatToParts(date)) p[part.type] = part.value;
  return {
    year: Number(p.year),
    month: Number(p.month),
    day: Number(p.day),
    hour: Number(p.hour) % 24,
    minute: Number(p.minute),
    second: Number(p.second),
  };
}

/** Offset of `timeZone` from UTC at the given instant, in ms. */
function tzOffsetMs(date: Date, timeZone: string): number {
  const p = partsInTz(date, timeZone);
  const asUtc = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second);
  return asUtc - Math.floor(date.getTime() / 1000) * 1000;
}

/** Convert a wall-clock date + time in `timeZone` to a UTC Date. */
export function zonedToUtc(dateKey: string, time: string, timeZone: string): Date {
  const [y, m, d] = dateKey.split("-").map(Number);
  const [hh, mm] = time.split(":").map(Number);
  const guess = Date.UTC(y, m - 1, d, hh, mm);
  const offset1 = tzOffsetMs(new Date(guess), timeZone);
  let result = guess - offset1;
  const offset2 = tzOffsetMs(new Date(result), timeZone);
  if (offset2 !== offset1) result = guess - offset2;
  return new Date(result);
}

/** "YYYY-MM-DD" of the instant as seen in `timeZone`. */
export function dateKeyInTz(date: Date, timeZone: string): string {
  const p = partsInTz(date, timeZone);
  return `${p.year}-${pad(p.month)}-${pad(p.day)}`;
}

/** "HH:mm" of the instant as seen in `timeZone`. */
export function timeKeyInTz(date: Date, timeZone: string): string {
  const p = partsInTz(date, timeZone);
  return `${pad(p.hour)}:${pad(p.minute)}`;
}

export function todayKey(timeZone: string): string {
  return dateKeyInTz(new Date(), timeZone);
}

export function addDaysToKey(dateKey: string, days: number): string {
  const [y, m, d] = dateKey.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + days));
  return `${dt.getUTCFullYear()}-${pad(dt.getUTCMonth() + 1)}-${pad(dt.getUTCDate())}`;
}

/** 0 = Sunday … 6 = Saturday */
export function weekdayOfKey(dateKey: string): number {
  const [y, m, d] = dateKey.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay();
}

export function daysInMonth(year: number, month1: number): number {
  return new Date(Date.UTC(year, month1, 0)).getUTCDate();
}

export function hhmmToMinutes(t: string): number {
  const [h, m] = t.split(":").map(Number);
  return h * 60 + m;
}

export function minutesToHhmm(mins: number): string {
  return `${pad(Math.floor(mins / 60))}:${pad(mins % 60)}`;
}

export function pad(n: number): string {
  return String(n).padStart(2, "0");
}

// ─── Display ───────────────────────────────────────────────────────────

export function formatDate(date: Date, timeZone: string, style: "long" | "medium" | "short" = "long") {
  const opts: Intl.DateTimeFormatOptions =
    style === "long"
      ? { weekday: "long", month: "long", day: "numeric", year: "numeric" }
      : style === "medium"
        ? { weekday: "short", month: "short", day: "numeric", year: "numeric" }
        : { month: "short", day: "numeric", year: "numeric" };
  return new Intl.DateTimeFormat("en-US", { ...opts, timeZone }).format(date);
}

export function formatTime(date: Date, timeZone: string) {
  return new Intl.DateTimeFormat("en-US", { hour: "numeric", minute: "2-digit", timeZone }).format(date);
}

/** Format a wall-clock "HH:mm" as "9:30 AM" (no timezone math). */
export function formatHhmm(t: string) {
  const mins = hhmmToMinutes(t);
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  const suffix = h % 24 >= 12 ? "PM" : "AM"; // "24:00" is midnight
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${pad(m)} ${suffix}`;
}

export function formatDateKey(dateKey: string, style: "long" | "medium" = "long") {
  const [y, m, d] = dateKey.split("-").map(Number);
  return formatDate(new Date(Date.UTC(y, m - 1, d, 12)), "UTC", style);
}

export function tzShortName(timeZone: string, at = new Date()): string {
  const part = new Intl.DateTimeFormat("en-US", { timeZone, timeZoneName: "short" })
    .formatToParts(at)
    .find((p) => p.type === "timeZoneName");
  return part?.value ?? timeZone;
}

export function formatDuration(minutes: number): string {
  if (minutes < 60) return `${minutes} min`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  const hours = `${h} ${h === 1 ? "hour" : "hours"}`;
  return m ? `${hours} ${m} min` : hours;
}
