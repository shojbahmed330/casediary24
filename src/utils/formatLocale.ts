import i18n from "@/i18n";

const LOCALE_MAP: Record<string, string> = {
  bn: "bn-BD",
  en: "en-US",
  hi: "hi-IN",
  es: "es-ES",
  fa: "fa-IR",
  de: "de-DE",
};

export function currentLocale(): string {
  const lang = (i18n.language || "en").split("-")[0];
  return LOCALE_MAP[lang] ?? "en-US";
}

export function formatLocaleDate(
  date: Date | string,
  opts: Intl.DateTimeFormatOptions = { day: "numeric", month: "short", year: "numeric" },
): string {
  const d = typeof date === "string" ? new Date(date) : date;
  return new Intl.DateTimeFormat(currentLocale(), opts).format(d);
}

export function formatLocaleNumber(n: number): string {
  return new Intl.NumberFormat(currentLocale()).format(n);
}

export function formatLocaleCurrency(amount: number, currency = "BDT"): string {
  try {
    return new Intl.NumberFormat(currentLocale(), {
      style: "currency",
      currency,
      maximumFractionDigits: 0,
    }).format(amount);
  } catch {
    return `৳${formatLocaleNumber(amount)}`;
  }
}

export function dayMonth(date: Date | string): { day: string; month: string } {
  const d = typeof date === "string" ? new Date(date) : date;
  return {
    day: new Intl.DateTimeFormat(currentLocale(), { day: "numeric" }).format(d),
    month: new Intl.DateTimeFormat(currentLocale(), { month: "short" }).format(d),
  };
}

export function formatTime(time: string | null | undefined): string {
  if (!time) return "";
  const [hh, mm] = time.split(":").map(Number);
  const d = new Date();
  d.setHours(hh || 0, mm || 0, 0, 0);
  return new Intl.DateTimeFormat(currentLocale(), { hour: "numeric", minute: "2-digit" }).format(d);
}

/** Greeting key for time-of-day. */
export function greetingKey(d = new Date()): "morning" | "noon" | "evening" | "night" {
  const h = d.getHours();
  if (h >= 5 && h < 12) return "morning";
  if (h >= 12 && h < 17) return "noon";
  if (h >= 17 && h < 20) return "evening";
  return "night";
}

export function relativeTime(date: Date | string): string {
  const d = typeof date === "string" ? new Date(date) : date;
  const diffMs = Date.now() - d.getTime();
  const sec = Math.round(diffMs / 1000);
  const min = Math.round(sec / 60);
  const hr = Math.round(min / 60);
  const day = Math.round(hr / 24);
  const rtf = new Intl.RelativeTimeFormat(currentLocale(), { numeric: "auto" });
  if (Math.abs(sec) < 60) return rtf.format(-sec, "second");
  if (Math.abs(min) < 60) return rtf.format(-min, "minute");
  if (Math.abs(hr) < 24) return rtf.format(-hr, "hour");
  if (Math.abs(day) < 30) return rtf.format(-day, "day");
  return formatLocaleDate(d);
}

export function daysUntil(date: Date | string): number {
  const d = typeof date === "string" ? new Date(date) : date;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const target = new Date(d);
  target.setHours(0, 0, 0, 0);
  return Math.round((target.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
}