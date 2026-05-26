import i18n from "@/i18n";

const BN_DIGITS = ["০","১","২","৩","৪","৫","৬","৭","৮","৯"];

export function toBengaliDigits(input: string | number): string {
  return String(input).replace(/\d/g, (d) => BN_DIGITS[Number(d)]);
}

/** Locale-aware digit conversion (Bengali → digits when lang=bn, otherwise plain). */
export function localeDigits(input: string | number): string {
  const lang = (i18n.language || "bn").split("-")[0];
  if (lang === "bn") return toBengaliDigits(input);
  return String(input);
}

export function toISODate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function fromISODate(s: string): Date {
  const [y, m, d] = s.split("-").map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

export function addDays(d: Date, n: number): Date {
  const r = new Date(d); r.setDate(r.getDate() + n); return r;
}

export function startOfMonth(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), 1);
}
export function endOfMonth(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth() + 1, 0);
}
export function startOfWeek(d: Date): Date {
  // Sunday-first to match Bangladesh court conventions
  const r = new Date(d);
  r.setDate(r.getDate() - r.getDay());
  r.setHours(0, 0, 0, 0);
  return r;
}

/** Returns 42 cells covering the month grid (6×7), starting Sunday. */
export function buildMonthGrid(year: number, month0: number): { date: Date; iso: string; otherMonth: boolean }[] {
  const first = new Date(year, month0, 1);
  const gridStart = startOfWeek(first);
  return Array.from({ length: 42 }, (_, i) => {
    const d = addDays(gridStart, i);
    return { date: d, iso: toISODate(d), otherMonth: d.getMonth() !== month0 };
  });
}

export function isSameDay(a: Date, b: Date): boolean {
  return a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate();
}

export function isToday(d: Date): boolean {
  return isSameDay(d, new Date());
}