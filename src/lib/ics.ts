/** iCalendar (.ics) file for a booking — used by the download link and as an email attachment. */

type IcsBooking = {
  reference: string;
  packageName: string;
  startAt: Date;
  endAt: Date;
  location: string | null;
};

type IcsSettings = { businessName: string; email: string };

function icsDate(d: Date) {
  return d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
}

function esc(s: string) {
  return s.replace(/[\\;,]/g, (m) => `\\${m}`).replace(/\r?\n/g, "\\n");
}

export function bookingIcs(booking: IcsBooking, settings: IcsSettings): string {
  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    `PRODID:-//${esc(settings.businessName)}//Bookings//EN`,
    "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    `UID:${booking.reference}@jasmine-gallery`,
    `DTSTAMP:${icsDate(new Date())}`,
    `DTSTART:${icsDate(booking.startAt)}`,
    `DTEND:${icsDate(booking.endAt)}`,
    `SUMMARY:${esc(`${booking.packageName} with ${settings.businessName}`)}`,
    `DESCRIPTION:${esc(`Booking ${booking.reference}. Questions? ${settings.email}`)}`,
    booking.location ? `LOCATION:${esc(booking.location)}` : "",
    "END:VEVENT",
    "END:VCALENDAR",
  ]
    .filter(Boolean)
    .join("\r\n");
}
