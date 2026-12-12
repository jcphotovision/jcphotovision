import type { Metadata } from "next";
import { X } from "lucide-react";
import { ActionForm, SubmitButton } from "@/components/admin/action-form";
import { Card, Field, PageHeader } from "@/components/admin/ui";
import { prisma } from "@/lib/db";
import { getSettings } from "@/lib/settings";
import { formatDateKey, todayKey, tzShortName } from "@/lib/time";
import { addBlockedDate, removeBlockedDate, saveBookingRules, saveWeeklyHours } from "./actions";

export const metadata: Metadata = { title: "Availability" };

const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const ORDER = [1, 2, 3, 4, 5, 6, 0];

export default async function AvailabilityPage() {
  const settings = await getSettings();
  const [rules, blocked] = await Promise.all([
    prisma.availabilityRule.findMany({ where: { isActive: true } }),
    prisma.blockedDate.findMany({ where: { date: { gte: todayKey(settings.timezone) } }, orderBy: { date: "asc" } }),
  ]);
  const byDay = new Map(rules.map((r) => [r.weekday, r]));

  return (
    <>
      <PageHeader
        title="Availability"
        description={`When clients can book you online. Times are in ${settings.timezone.replace("_", " ")} (${tzShortName(settings.timezone)}).`}
      />

      <div className="grid gap-6 lg:grid-cols-[1.3fr_1fr]">
        <Card title="Weekly hours">
          <ActionForm action={saveWeeklyHours}>
            <div className="divide-y divide-hairline">
              {ORDER.map((d) => {
                const r = byDay.get(d);
                return (
                  <div key={d} className="flex flex-wrap items-center gap-4 py-3">
                    <label className="flex w-36 cursor-pointer items-center gap-3 text-[14px] font-medium">
                      <input type="checkbox" name={`open-${d}`} defaultChecked={!!r} className="h-4 w-4 accent-ink" />
                      {DAYS[d]}
                    </label>
                    <div className="flex items-center gap-2 text-[14px] text-muted">
                      <input type="time" name={`start-${d}`} defaultValue={r?.startTime ?? "10:00"} className="field w-32 py-2 text-[14px]" step={900} />
                      <span>to</span>
                      <input type="time" name={`end-${d}`} defaultValue={r?.endTime ?? "18:00"} className="field w-32 py-2 text-[14px]" step={900} />
                    </div>
                  </div>
                );
              })}
            </div>
            <SubmitButton className="mt-5">Save hours</SubmitButton>
          </ActionForm>
        </Card>

        <div className="space-y-6">
          <Card title="Booking rules">
            <ActionForm action={saveBookingRules}>
              <div className="grid grid-cols-2 gap-4">
                <Field label="Start times every" hint="minutes">
                  <input name="slotIntervalMinutes" type="number" className="field" defaultValue={settings.slotIntervalMinutes} />
                </Field>
                <Field label="Buffer between sessions" hint="minutes">
                  <input name="bufferMinutes" type="number" className="field" defaultValue={settings.bufferMinutes} />
                </Field>
                <Field label="Minimum notice" hint="hours before a session">
                  <input name="minNoticeHours" type="number" className="field" defaultValue={settings.minNoticeHours} />
                </Field>
                <Field label="Book up to" hint="days in advance">
                  <input name="maxAdvanceDays" type="number" className="field" defaultValue={settings.maxAdvanceDays} />
                </Field>
                <Field label="Hold during checkout" hint="minutes a slot is reserved while paying" className="col-span-2">
                  <input name="holdMinutes" type="number" className="field" defaultValue={settings.holdMinutes} />
                </Field>
              </div>
              <SubmitButton className="mt-5">Save rules</SubmitButton>
            </ActionForm>
          </Card>

          <Card title="Days off">
            <ActionForm action={addBlockedDate} resetOnSuccess>
              <div className="grid grid-cols-2 gap-3">
                <Field label="From">
                  <input type="date" name="date" className="field py-2 text-[14px]" required />
                </Field>
                <Field label="Until (optional)">
                  <input type="date" name="until" className="field py-2 text-[14px]" />
                </Field>
                <Field label="Reason (private)" className="col-span-2">
                  <input name="reason" className="field py-2 text-[14px]" placeholder="Holiday, travel…" />
                </Field>
              </div>
              <SubmitButton className="btn-sm mt-4" pendingLabel="Adding…">Block dates</SubmitButton>
            </ActionForm>
            {blocked.length > 0 && (
              <ul className="mt-6 divide-y divide-hairline border-t border-hairline">
                {blocked.map((b) => (
                  <li key={b.id} className="flex items-center justify-between gap-3 py-2.5 text-[14px]">
                    <span>
                      {formatDateKey(b.date, "medium")}
                      {b.reason && <span className="ml-2 text-muted">· {b.reason}</span>}
                    </span>
                    <form action={removeBlockedDate.bind(null, b.id)}>
                      <button className="rounded-full p-1 text-muted hover:bg-mist hover:text-ink" aria-label={`Unblock ${b.date}`}>
                        <X className="h-4 w-4" />
                      </button>
                    </form>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      </div>
    </>
  );
}
