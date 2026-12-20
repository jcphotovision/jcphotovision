import { MIDNIGHT, WEEKDAYS } from "@/lib/hours";

const ORDER = [1, 2, 3, 4, 5, 6, 0];

/** Seven rows of "open? from–to" inputs; read back with parseWeeklyHours(). */
export function WeeklyHoursFields({ rules }: { rules: { weekday: number; startTime: string; endTime: string }[] }) {
  const byDay = new Map(rules.map((r) => [r.weekday, r]));
  return (
    <div className="divide-y divide-hairline">
      {ORDER.map((d) => {
        const r = byDay.get(d);
        return (
          <div key={d} className="flex flex-wrap items-center gap-4 py-3">
            <label className="flex w-36 cursor-pointer items-center gap-3 text-[14px] font-medium">
              <input type="checkbox" name={`open-${d}`} defaultChecked={!!r} className="h-4 w-4 accent-ink" />
              {WEEKDAYS[d]}
            </label>
            <div className="flex items-center gap-2 text-[14px] text-muted">
              <input type="time" name={`start-${d}`} defaultValue={r?.startTime ?? "10:00"} className="field w-32 py-2 text-[14px]" step={900} aria-label={`${WEEKDAYS[d]} from`} />
              <span>to</span>
              <input type="time" name={`end-${d}`} defaultValue={r?.endTime === MIDNIGHT ? "00:00" : (r?.endTime ?? "18:00")} className="field w-32 py-2 text-[14px]" step={900} aria-label={`${WEEKDAYS[d]} to`} />
            </div>
          </div>
        );
      })}
      <p className="pt-3 text-[13px] text-muted">To stay open until midnight, set the end to 12:00 AM.</p>
    </div>
  );
}
