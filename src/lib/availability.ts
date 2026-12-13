import "server-only";
import { prisma } from "./db";
import { getSettings } from "./settings";
import {
  addDaysToKey,
  daysInMonth,
  hhmmToMinutes,
  minutesToHhmm,
  dateKeyInTz,
  pad,
  todayKey,
  weekdayOfKey,
  zonedToUtc,
} from "./time";

export type Slot = { time: string; startAt: string };

type Ctx = {
  timezone: string;
  interval: number;
  bufferMs: number;
  earliest: Date;
  firstKey: string;
  lastKey: string;
  rules: { weekday: number; startTime: string; endTime: string }[];
  blocked: Set<string>;
  busy: { startAt: Date; endAt: Date }[];
};

type Scope = {
  /** The service being booked: its own weekly hours apply when it has custom availability. */
  serviceId?: string | null;
  excludeBookingId?: string;
};

/** Weekly hours for a service: its own when it has custom availability, otherwise the studio hours. */
async function rulesFor(serviceId?: string | null) {
  const service = serviceId
    ? await prisma.serviceCategory.findUnique({ where: { id: serviceId }, select: { customAvailability: true } })
    : null;
  return prisma.availabilityRule.findMany({
    where: { isActive: true, serviceId: service?.customAvailability ? serviceId : null },
  });
}

async function buildContext(fromKey: string, toKey: string, { serviceId, excludeBookingId }: Scope = {}): Promise<Ctx> {
  const s = await getSettings();
  const tz = s.timezone;
  const now = new Date();
  const rangeStart = zonedToUtc(addDaysToKey(fromKey, -1), "00:00", tz);
  const rangeEnd = zonedToUtc(addDaysToKey(toKey, 2), "00:00", tz);

  const [rules, blocked, busy] = await Promise.all([
    rulesFor(serviceId),
    prisma.blockedDate.findMany({ where: { date: { gte: fromKey, lte: toKey } } }),
    prisma.booking.findMany({
      where: {
        id: excludeBookingId ? { not: excludeBookingId } : undefined,
        startAt: { lt: rangeEnd },
        endAt: { gt: rangeStart },
        // One photographer: every service shares the same calendar.
        OR: [
          { status: { in: ["CONFIRMED", "COMPLETED", "REQUESTED"] } },
          { status: "PENDING_PAYMENT", holdExpiresAt: { gt: now } },
        ],
      },
      select: { startAt: true, endAt: true },
    }),
  ]);

  const today = todayKey(tz);
  return {
    timezone: tz,
    interval: Math.max(5, s.slotIntervalMinutes),
    bufferMs: s.bufferMinutes * 60_000,
    earliest: new Date(now.getTime() + s.minNoticeHours * 3_600_000),
    firstKey: today,
    lastKey: addDaysToKey(today, s.maxAdvanceDays),
    rules,
    blocked: new Set(blocked.map((b) => b.date)),
    busy,
  };
}

function slotsForDay(ctx: Ctx, dateKey: string, durationMinutes: number): Slot[] {
  if (dateKey < ctx.firstKey || dateKey > ctx.lastKey || ctx.blocked.has(dateKey)) return [];
  const weekday = weekdayOfKey(dateKey);
  const durationMs = durationMinutes * 60_000;
  const slots: Slot[] = [];
  const seen = new Set<string>();

  for (const rule of ctx.rules.filter((r) => r.weekday === weekday)) {
    const open = hhmmToMinutes(rule.startTime);
    const close = hhmmToMinutes(rule.endTime);
    for (let t = open; t + durationMinutes <= close; t += ctx.interval) {
      const time = minutesToHhmm(t);
      if (seen.has(time)) continue;
      const start = zonedToUtc(dateKey, time, ctx.timezone);
      if (start < ctx.earliest) continue;
      const end = new Date(start.getTime() + durationMs);
      const clash = ctx.busy.some(
        (b) => start.getTime() - ctx.bufferMs < b.endAt.getTime() && end.getTime() + ctx.bufferMs > b.startAt.getTime(),
      );
      if (clash) continue;
      seen.add(time);
      slots.push({ time, startAt: start.toISOString() });
    }
  }
  return slots.sort((a, b) => a.time.localeCompare(b.time));
}

/** All open slots for every day of a month ("YYYY-MM"). */
export async function getMonthAvailability(month: string, durationMinutes: number, serviceId?: string | null) {
  const [y, m] = month.split("-").map(Number);
  const first = `${y}-${pad(m)}-01`;
  const last = `${y}-${pad(m)}-${pad(daysInMonth(y, m))}`;
  const ctx = await buildContext(first, last, { serviceId });
  const days: Record<string, Slot[]> = {};
  for (let d = 1; d <= daysInMonth(y, m); d++) {
    const key = `${y}-${pad(m)}-${pad(d)}`;
    const slots = slotsForDay(ctx, key, durationMinutes);
    if (slots.length) days[key] = slots;
  }
  return { timezone: ctx.timezone, firstKey: ctx.firstKey, lastKey: ctx.lastKey, days };
}

/** Server-side re-check that an exact start instant is still bookable. */
export async function isSlotAvailable(startAt: Date, durationMinutes: number, scope: Scope = {}) {
  const s = await getSettings();
  const key = dateKeyInTz(startAt, s.timezone);
  const ctx = await buildContext(key, key, scope);
  return slotsForDay(ctx, key, durationMinutes).some((slot) => slot.startAt === startAt.toISOString());
}
