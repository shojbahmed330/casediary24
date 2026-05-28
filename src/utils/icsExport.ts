/** Generate an iCalendar (.ics) feed for hearings & events.
 *  Compatible with Google Calendar (Add by URL), Apple Calendar, Outlook. */

interface ICSEvent {
  uid: string;
  title: string;
  description?: string;
  location?: string;
  startISO: string;      // ISO datetime
  durationMins?: number; // default 60
  rrule?: string;        // e.g. "FREQ=WEEKLY;COUNT=10"
}

function toICSDate(iso: string): string {
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, "0");
  return (
    d.getUTCFullYear().toString() +
    pad(d.getUTCMonth() + 1) +
    pad(d.getUTCDate()) + "T" +
    pad(d.getUTCHours()) +
    pad(d.getUTCMinutes()) + "00Z"
  );
}

function escape(text: string): string {
  return text.replace(/[\\;,]/g, (m) => "\\" + m).replace(/\n/g, "\\n");
}

export function buildICS(calendarName: string, events: ICSEvent[]): string {
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//CaseDiary//Hearings//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    `X-WR-CALNAME:${escape(calendarName)}`,
  ];
  for (const e of events) {
    const start = toICSDate(e.startISO);
    const endDate = new Date(new Date(e.startISO).getTime() + (e.durationMins ?? 60) * 60_000);
    const end = toICSDate(endDate.toISOString());
    lines.push(
      "BEGIN:VEVENT",
      `UID:${e.uid}@casediary`,
      `DTSTAMP:${toICSDate(new Date().toISOString())}`,
      `DTSTART:${start}`,
      `DTEND:${end}`,
      `SUMMARY:${escape(e.title)}`,
    );
    if (e.description) lines.push(`DESCRIPTION:${escape(e.description)}`);
    if (e.location) lines.push(`LOCATION:${escape(e.location)}`);
    if (e.rrule) lines.push(`RRULE:${e.rrule}`);
    lines.push("END:VEVENT");
  }
  lines.push("END:VCALENDAR");
  return lines.join("\r\n");
}

export function downloadICS(filename: string, ics: string) {
  const blob = new Blob([ics], { type: "text/calendar;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}