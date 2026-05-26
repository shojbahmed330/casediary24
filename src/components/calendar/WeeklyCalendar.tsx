import { Link } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { addDays, isToday, localeDigits, toISODate } from "@/utils/bengaliCalendar";
import { isFriday } from "@/utils/bangladeshHolidays";
import { useCalendarWeek } from "@/hooks/useCalendar";
import { formatLocaleDate, formatTime } from "@/utils/formatLocale";
import { HolidayBanner } from "./HolidayBanner";

const PRIORITY_BAR: Record<string, string> = {
  urgent: "bg-red-500", high: "bg-orange-500", normal: "bg-primary", low: "bg-muted-foreground",
};

export function WeeklyCalendar({ weekStart }: { weekStart: Date }) {
  const { t } = useTranslation();
  const { data, isLoading } = useCalendarWeek(weekStart);
  const days = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));
  const byDate: Record<string, any[]> = {};
  for (const h of data?.hearings ?? []) (byDate[h.date] ||= []).push(h);
  const holidayMap = new Map<string, string>();
  for (const h of data?.holidays ?? []) holidayMap.set(h.date, h.name);

  return (
    <div className="space-y-3">
      {days.map((d) => {
        const iso = toISODate(d);
        const hs = byDate[iso] ?? [];
        const hn = holidayMap.get(iso) ?? null;
        const friday = isFriday(d);
        return (
          <div key={iso} className={`rounded-xl border border-border bg-card p-3 ${isToday(d) ? "ring-1 ring-primary" : ""}`}>
            <div className="flex items-center justify-between mb-2">
              <div>
                <p className={`text-xs ${friday || hn ? "text-red-600" : "text-muted-foreground"}`}>
                  {formatLocaleDate(d, { weekday: "long" })}
                </p>
                <p className="text-sm font-semibold">
                  {localeDigits(d.getDate())} {formatLocaleDate(d, { month: "short" })}
                </p>
              </div>
              {isToday(d) && (
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-primary text-primary-foreground">
                  {t("calendar.today")}
                </span>
              )}
            </div>
            {hn && <div className="mb-2"><HolidayBanner name={hn} /></div>}
            {hs.length === 0 ? (
              <p className="text-xs text-muted-foreground">{t("calendar.noHearings")}</p>
            ) : (
              <div className="space-y-1.5">
                {hs.map((h) => (
                  <Link
                    key={h.id}
                    to="/cases/$caseId"
                    params={{ caseId: h.case_id }}
                    className="flex items-stretch gap-2 rounded-lg border border-border overflow-hidden"
                  >
                    <div className={`w-1 ${PRIORITY_BAR[h.case_priority ?? "normal"]}`} />
                    <div className="flex-1 p-2 min-w-0">
                      <p className="text-sm font-medium truncate">{h.case_title}</p>
                      <p className="text-[11px] text-muted-foreground truncate">
                        {h.court ?? ""}{h.time ? ` · ${formatTime(h.time)}` : ""}
                      </p>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>
        );
      })}
      {isLoading && <p className="text-center text-xs text-muted-foreground">{t("common.loading")}</p>}
    </div>
  );
}