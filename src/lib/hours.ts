// Weekly opening hours submitted from the dashboard (studio hours or one service's hours).
const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;
export const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

export function parseWeeklyHours(fd: FormData): { ok: true; rules: { weekday: number; startTime: string; endTime: string }[] } | { ok: false; error: string } {
  const rules: { weekday: number; startTime: string; endTime: string }[] = [];
  for (let d = 0; d < 7; d++) {
    if (fd.get(`open-${d}`) !== "on") continue;
    const startTime = String(fd.get(`start-${d}`) ?? "");
    const endTime = String(fd.get(`end-${d}`) ?? "");
    if (!TIME.test(startTime) || !TIME.test(endTime) || startTime >= endTime) {
      return { ok: false, error: `Check the hours for ${WEEKDAYS[d]} — the end must be after the start.` };
    }
    rules.push({ weekday: d, startTime, endTime });
  }
  return { ok: true, rules };
}
