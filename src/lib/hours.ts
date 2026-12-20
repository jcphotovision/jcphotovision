// Weekly opening hours submitted from the dashboard (studio hours or one service's hours).
import { formatHhmm } from "./time";

/** Closing at midnight is stored as "24:00", the end of that day; a time field shows it as 12:00 AM ("00:00"). */
export const MIDNIGHT = "24:00";

const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;
export const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

export function parseWeeklyHours(fd: FormData): { ok: true; rules: { weekday: number; startTime: string; endTime: string }[] } | { ok: false; error: string } {
  const rules: { weekday: number; startTime: string; endTime: string }[] = [];
  for (let d = 0; d < 7; d++) {
    if (fd.get(`open-${d}`) !== "on") continue;
    const startTime = String(fd.get(`start-${d}`) ?? "");
    const end = String(fd.get(`end-${d}`) ?? "");
    const endTime = end === "00:00" ? MIDNIGHT : end;
    if (!TIME.test(startTime) || !TIME.test(end) || startTime >= endTime) {
      return { ok: false, error: `Check the hours for ${WEEKDAYS[d]} — the end must be after the start.` };
    }
    rules.push({ weekday: d, startTime, endTime });
  }
  return { ok: true, rules };
}

/** Weekly hours for clients, Monday first, with equal days in a row joined: "Tuesday – Sunday", "8:00 AM – midnight". */
export function describeHours(rules: { weekday: number; startTime: string; endTime: string }[]): { days: string; hours: string }[] {
  const groups: { from: number; to: number; hours: string }[] = [];
  for (let i = 0; i < 7; i++) {
    const weekday = (i + 1) % 7;
    const hours = rules
      .filter((r) => r.weekday === weekday)
      .sort((a, b) => a.startTime.localeCompare(b.startTime))
      .map((r) => `${formatHhmm(r.startTime)} – ${r.endTime === MIDNIGHT ? "midnight" : formatHhmm(r.endTime)}`)
      .join(", ");
    if (!hours) continue;
    const last = groups.at(-1);
    if (last && last.to === i - 1 && last.hours === hours) last.to = i;
    else groups.push({ from: i, to: i, hours });
  }
  const name = (i: number) => WEEKDAYS[(i + 1) % 7];
  return groups.map((g) => ({ days: g.from === g.to ? name(g.from) : `${name(g.from)} – ${name(g.to)}`, hours: g.hours }));
}
