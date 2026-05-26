/** Helpers around the court_holidays table data (loaded via useHolidays). */

export type HolidayMap = Map<string, { name: string; type: string }>;

export function makeHolidayMap(rows: { date?: string; holiday_date?: string; name?: string; holiday_name_bn?: string; type?: string; holiday_type?: string }[] | null | undefined): HolidayMap {
  const m: HolidayMap = new Map();
  for (const r of rows ?? []) {
    const date = (r.date ?? r.holiday_date) as string;
    if (!date) continue;
    m.set(date, {
      name: (r.name ?? r.holiday_name_bn ?? "") as string,
      type: (r.type ?? r.holiday_type ?? "national") as string,
    });
  }
  return m;
}

/** Friday is the weekly court holiday in Bangladesh. */
export function isFriday(d: Date): boolean {
  return d.getDay() === 5;
}

export function isHoliday(d: Date, map: HolidayMap): boolean {
  // Friday is always a court holiday
  if (isFriday(d)) return true;
  const iso = d.toISOString().slice(0, 10);
  return map.has(iso);
}

export function getHolidayName(d: Date, map: HolidayMap): string | null {
  const iso = d.toISOString().slice(0, 10);
  return map.get(iso)?.name ?? null;
}