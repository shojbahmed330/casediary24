// Chart helper utilities for reports

const BN_DIGITS = ["০","১","২","৩","৪","৫","৬","৭","৮","৯"];
const toBn = (s: string | number) => String(s).replace(/\d/g, (d) => BN_DIGITS[+d]);

const BN_MONTHS_SHORT = ["জান","ফেব","মার্চ","এপ্রি","মে","জুন","জুলা","আগ","সেপ","অক্টো","নভে","ডিসে"];
const BN_MONTHS_FULL = ["জানুয়ারি","ফেব্রুয়ারি","মার্চ","এপ্রিল","মে","জুন","জুলাই","আগস্ট","সেপ্টেম্বর","অক্টোবর","নভেম্বর","ডিসেম্বর"];
const BN_WEEKDAYS = ["রবিবার","সোমবার","মঙ্গলবার","বুধবার","বৃহস্পতিবার","শুক্রবার","শনিবার"];
const BN_WEEKDAYS_SHORT = ["রবি","সোম","মঙ্গল","বুধ","বৃহঃ","শুক্র","শনি"];

export function bnDigits(s: string | number) {
  return toBn(s);
}

export function formatChartAmount(amount: number): string {
  if (!amount) return "৳০";
  const n = Math.abs(amount);
  if (n >= 10000000) return `৳${toBn((n / 10000000).toFixed(1))} কোটি`;
  if (n >= 100000) return `৳${toBn((n / 100000).toFixed(1))} লাখ`;
  if (n >= 1000) return `৳${toBn((n / 1000).toFixed(1))} হাজার`;
  return `৳${toBn(Math.round(n))}`;
}

export function formatFullAmount(amount: number): string {
  return `৳${toBn(Math.round(amount).toLocaleString("en-IN"))}`;
}

export function getBengaliMonth(monthStr: string): string {
  const [y, m] = monthStr.split("-");
  return `${BN_MONTHS_FULL[+m - 1] ?? m} ${toBn(y)}`;
}

export function getBengaliMonthShort(monthStr: string): string {
  const [, m] = monthStr.split("-");
  return BN_MONTHS_SHORT[+m - 1] ?? m;
}

export function getBengaliWeekday(dow: number): string {
  return BN_WEEKDAYS[dow] ?? "";
}

export function getBengaliWeekdayShort(dow: number): string {
  return BN_WEEKDAYS_SHORT[dow] ?? "";
}

export const STATUS_COLORS: Record<string, string> = {
  active: "#2E5EAA",
  pending: "#D97706",
  hearing: "#1B3A6B",
  judgement_pending: "#7C3AED",
  won: "#16A34A",
  lost: "#DC2626",
  settled: "#0D9488",
  withdrawn: "#6B7280",
};

export function getStatusColor(status: string): string {
  return STATUS_COLORS[status] ?? "#6B7280";
}

export const PAYMENT_METHOD_COLORS: Record<string, string> = {
  bkash: "#E2136E",
  nagad: "#F37021",
  cash: "#16A34A",
  bank: "#2E5EAA",
  card: "#7C3AED",
  other: "#6B7280",
};

export function getPaymentMethodColor(method: string): string {
  return PAYMENT_METHOD_COLORS[method?.toLowerCase()] ?? "#6B7280";
}

export const CHART_PALETTE = [
  "#1B3A6B","#C9A84C","#16A34A","#DC2626","#7C3AED","#0D9488","#D97706","#2E5EAA","#6B7280","#0EA5E9",
];

export interface Comparison {
  change: number;
  direction: "up" | "down" | "flat";
  formatted: string;
}

export function generateComparison(current: number, previous: number): Comparison {
  if (!previous) return { change: 0, direction: "flat", formatted: "—" };
  const pct = ((current - previous) / previous) * 100;
  const dir: "up" | "down" | "flat" = pct > 0.5 ? "up" : pct < -0.5 ? "down" : "flat";
  const sign = pct > 0 ? "+" : "";
  return { change: pct, direction: dir, formatted: `${sign}${toBn(pct.toFixed(1))}%` };
}

export type RangePreset = "thisMonth" | "lastMonth" | "last3Months" | "last6Months" | "thisYear" | "custom";

export function computeRange(preset: RangePreset, now = new Date()): { start: string; end: string } {
  const y = now.getFullYear();
  const m = now.getMonth();
  const iso = (d: Date) => d.toISOString().slice(0, 10);
  switch (preset) {
    case "thisMonth":
      return { start: iso(new Date(y, m, 1)), end: iso(new Date(y, m + 1, 0)) };
    case "lastMonth":
      return { start: iso(new Date(y, m - 1, 1)), end: iso(new Date(y, m, 0)) };
    case "last3Months":
      return { start: iso(new Date(y, m - 2, 1)), end: iso(new Date(y, m + 1, 0)) };
    case "last6Months":
      return { start: iso(new Date(y, m - 5, 1)), end: iso(new Date(y, m + 1, 0)) };
    case "thisYear":
      return { start: iso(new Date(y, 0, 1)), end: iso(new Date(y, 11, 31)) };
    default:
      return { start: iso(new Date(y, m, 1)), end: iso(new Date(y, m + 1, 0)) };
  }
}

export function computePreviousRange(start: string, end: string): { start: string; end: string } {
  const s = new Date(start);
  const e = new Date(end);
  const diffMs = e.getTime() - s.getTime();
  const prevEnd = new Date(s.getTime() - 86400000);
  const prevStart = new Date(prevEnd.getTime() - diffMs);
  const iso = (d: Date) => d.toISOString().slice(0, 10);
  return { start: iso(prevStart), end: iso(prevEnd) };
}
