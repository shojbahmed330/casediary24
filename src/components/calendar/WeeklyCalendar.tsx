import { Link } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { addDays, isToday, localeDigits, toISODate } from "@/utils/bengaliCalendar";
import { isFriday } from "@/utils/bangladeshHolidays";
import { useCalendarWeek } from "@/hooks/useCalendar";
import { formatLocaleDate, formatTime } from "@/utils/formatLocale";
import { HolidayBanner } from "./HolidayBanner";
import { useSwipe } from "@/hooks/useSwipe";

const PRIORITY_BAR: Record<string, string> = {
  urgent: "bg-red-500", high: "bg-orange-500", normal: "bg-primary", low: "bg-muted-foreground",
};

// Desktop time grid: 08:00 → 18:00 (10 hours of court working day).
const GRID_START_HOUR = 8;
const GRID_END_HOUR = 18;
const HOURS = Array.from({ length: GRID_END_HOUR - GRID_START_HOUR }, (_, i) => GRID_START_HOUR + i);

function hourOf(time: string | null): number | null {
  if (!time) return null;
  const [hh] = time.split(":").map(Number);
  return isNaN(hh) ? null : hh;
}

export function WeeklyCalendar({
  weekStart,
  onWeekChange,
}: {
  weekStart: Date;
  onWeekChange?: (next: Date) => void;
}) {
  const { t } = useTranslation();
  const { data, isLoading } = useCalendarWeek(weekStart);
  const days = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));
  const byDate: Record<string, any[]> = {};
  for (const h of data?.hearings ?? []) (byDate[h.date] ||= []).push(h);
  const holidayMap = new Map<string, string>();
  for (const h of data?.holidays ?? []) holidayMap.set(h.date, h.name);

  const swipeRef = useSwipe<HTMLDivElement>({
    enabled: !!onWeekChange,
    onLeft: () => onWeekChange?.(addDays(weekStart, 7)),
    onRight: () => onWeekChange?.(addDays(weekStart, -7)),
  });

  return (
    <div ref={swipeRef} className="space-y-3">
      {onWeekChange && (
        <p className="md:hidden text-[11px] text-center text-muted-foreground">
          {t("calendar.swipeHint")}
        </p>
      )}

      {/* MOBILE: card-list view */}
      <div className="space-y-3 md:hidden">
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
      </div>

      {/* DESKTOP: hour-grid view */}
      <div className="hidden md:block rounded-xl border border-border bg-card overflow-hidden">
        {/* Day header */}
        <div className="grid" style={{ gridTemplateColumns: "60px repeat(7, minmax(0, 1fr))" }}>
          <div className="border-b border-r border-border bg-secondary/40" />
          {days.map((d) => {
            const iso = toISODate(d);
            const hn = holidayMap.get(iso) ?? null;
            const friday = isFriday(d);
            return (
              <div
                key={iso}
                className={`border-b border-r border-border p-2 text-center ${
                  isToday(d) ? "bg-primary/10" : "bg-secondary/40"
                }`}
              >
                <p className={`text-[11px] ${friday || hn ? "text-red-600" : "text-muted-foreground"}`}>
                  {formatLocaleDate(d, { weekday: "short" })}
                </p>
                <p className="text-sm font-semibold">{localeDigits(d.getDate())}</p>
                {hn && <p className="text-[10px] text-red-600 truncate" title={hn}>{hn}</p>}
              </div>
            );
          })}
        </div>

        {/* All-day row */}
        <div className="grid border-b border-border" style={{ gridTemplateColumns: "60px repeat(7, minmax(0, 1fr))" }}>
          <div className="text-[10px] uppercase text-muted-foreground p-2 border-r border-border">
            {t("calendar.desktopGrid.allDay")}
          </div>
          {days.map((d) => {
            const iso = toISODate(d);
            const hs = (byDate[iso] ?? []).filter((h: any) => !h.time);
            return (
              <div key={iso} className="border-r border-border p-1 min-h-[36px]">
                {hs.map((h: any) => (
                  <Link
                    key={h.id}
                    to="/cases/$caseId"
                    params={{ caseId: h.case_id }}
                    className="block truncate rounded-md bg-primary/15 text-primary text-[11px] px-1.5 py-0.5 mb-0.5"
                    title={h.case_title}
                  >
                    {h.case_title}
                  </Link>
                ))}
              </div>
            );
          })}
        </div>

        {/* Hour rows */}
        {HOURS.map((hr) => (
          <div
            key={hr}
            className="grid border-b border-border last:border-b-0"
            style={{ gridTemplateColumns: "60px repeat(7, minmax(0, 1fr))" }}
          >
            <div className="text-[11px] text-muted-foreground p-2 border-r border-border">
              {String(hr).padStart(2, "0")}:00
            </div>
            {days.map((d) => {
              const iso = toISODate(d);
              const hs = (byDate[iso] ?? []).filter((h: any) => hourOf(h.time) === hr);
              return (
                <div key={iso} className="border-r border-border min-h-[56px] p-1 space-y-1">
                  {hs.map((h: any) => (
                    <Link
                      key={h.id}
                      to="/cases/$caseId"
                      params={{ caseId: h.case_id }}
                      className="flex items-stretch gap-1 rounded-md border border-border bg-card hover:bg-secondary/50 transition overflow-hidden"
                    >
                      <div className={`w-1 ${PRIORITY_BAR[h.case_priority ?? "normal"]}`} />
                      <div className="flex-1 px-1.5 py-1 min-w-0">
                        <p className="text-[11px] font-medium truncate">{h.case_title}</p>
                        <p className="text-[10px] text-muted-foreground truncate">
                          {h.time ? formatTime(h.time) : ""}
                          {h.court ? ` · ${h.court}` : ""}
                        </p>
                      </div>
                    </Link>
                  ))}
                </div>
              );
            })}
          </div>
        ))}
      </div>

      {isLoading && <p className="text-center text-xs text-muted-foreground">{t("common.loading")}</p>}
    </div>
  );
}
