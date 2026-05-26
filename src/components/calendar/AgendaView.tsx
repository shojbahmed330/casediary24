import { useEffect, useMemo, useRef } from "react";
import { Link } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { useAgendaFeed, useHolidays } from "@/hooks/useCalendar";
import { addDays, isToday, localeDigits } from "@/utils/bengaliCalendar";
import { formatLocaleDate, formatTime } from "@/utils/formatLocale";
import { HolidayBanner } from "./HolidayBanner";

type Filter = "all" | "mine" | "pending" | "completed" | "urgent";
const FILTERS: Filter[] = ["all", "mine", "pending", "completed", "urgent"];
const PRIORITY_BAR: Record<string, string> = {
  urgent: "bg-red-500", high: "bg-orange-500", normal: "bg-primary", low: "bg-muted-foreground",
};

export function AgendaView({
  filter, onFilterChange,
}: {
  filter: Filter;
  onFilterChange: (f: Filter) => void;
}) {
  const { t } = useTranslation();
  const today = useMemo(() => new Date(), []);
  const { data, fetchNextPage, hasNextPage, isLoading, isFetchingNextPage } = useAgendaFeed(today, filter);
  const { data: holidays } = useHolidays(today.getFullYear());

  const sentinelRef = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    const el = sentinelRef.current;
    if (!el) return;
    const io = new IntersectionObserver((entries) => {
      if (entries[0].isIntersecting && hasNextPage && !isFetchingNextPage) fetchNextPage();
    });
    io.observe(el); return () => io.disconnect();
  }, [hasNextPage, isFetchingNextPage, fetchNextPage]);

  const items: any[] = (data?.pages ?? []).flat() as any[];
  const grouped = useMemo(() => {
    const map: Record<string, any[]> = {};
    for (const h of items) (map[(h as any).hearing_date] ||= []).push(h);
    return map;
  }, [items]);
  const dates = Object.keys(grouped).sort();

  return (
    <div>
      <div className="flex gap-2 overflow-x-auto pb-2 -mx-4 px-4">
        {FILTERS.map((f) => (
          <button
            key={f}
            type="button"
            onClick={() => onFilterChange(f)}
            className={`shrink-0 px-3 h-9 rounded-full text-sm border transition ${
              filter === f ? "bg-primary text-primary-foreground border-primary" : "bg-card text-foreground border-border"
            }`}
          >
            {t(`calendar.agendaFilters.${f}`)}
          </button>
        ))}
      </div>

      {isLoading && <p className="text-center text-sm text-muted-foreground py-6">{t("common.loading")}</p>}
      {!isLoading && dates.length === 0 && (
        <p className="text-center text-sm text-muted-foreground py-6">{t("calendar.noUpcoming")}</p>
      )}

      <div className="space-y-3">
        {dates.map((iso) => {
          const d = new Date(iso);
          const hn = holidays?.get(iso)?.name ?? null;
          const todayLabel = isToday(d) ? t("calendar.today") :
            iso === addDays(new Date(), 1).toISOString().slice(0, 10) ? t("calendar.tomorrow") :
            "";
          return (
            <div key={iso}>
              <div className="flex items-baseline gap-2 mt-2 mb-1.5">
                {todayLabel && <span className="text-sm font-bold text-primary">{todayLabel} —</span>}
                <span className="text-sm font-semibold">
                  {formatLocaleDate(d, { day: "numeric", month: "long", year: "numeric", weekday: "long" })}
                </span>
              </div>
              {hn && <div className="mb-2"><HolidayBanner name={hn} /></div>}
              <div className="space-y-2">
                {grouped[iso].map((h: any) => {
                  const c = h.cases;
                  return (
                    <Link
                      key={h.id}
                      to="/cases/$caseId"
                      params={{ caseId: c.id }}
                      className="flex items-stretch gap-2 rounded-xl border border-border bg-card overflow-hidden active:scale-[0.99]"
                    >
                      <div className="w-[52px] shrink-0 flex flex-col items-center justify-center py-2 border-r border-border">
                        <span className={`text-lg font-bold leading-none ${isToday(d) ? "text-primary" : ""}`}>
                          {localeDigits(d.getDate())}
                        </span>
                        <span className="text-[10px] text-muted-foreground mt-0.5">
                          {formatLocaleDate(d, { month: "short" })}
                        </span>
                      </div>
                      <div className={`w-[3px] ${PRIORITY_BAR[c.priority ?? "normal"]}`} />
                      <div className="flex-1 min-w-0 p-2.5">
                        <p className="text-sm font-semibold truncate">{c.case_title}</p>
                        <p className="text-[11px] text-muted-foreground truncate">
                          {c.case_number ? `${t("cases.caseNo")}: ${c.case_number}` : ""}
                          {h.court_name ? ` · 🏛️ ${h.court_name}` : ""}
                        </p>
                        <div className="flex items-center justify-between mt-1">
                          <span className="text-[11px] text-text-secondary truncate">
                            {c.clients?.full_name ? `👤 ${c.clients.full_name}` : ""}
                          </span>
                          <span className="text-[11px] text-accent-foreground">
                            {h.hearing_time ? `🕐 ${formatTime(h.hearing_time)}` : t("calendar.noTime")}
                          </span>
                        </div>
                      </div>
                    </Link>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      <div ref={sentinelRef} className="h-8" />
      {isFetchingNextPage && (
        <p className="text-center text-xs text-muted-foreground py-2">{t("calendar.loadingMore")}</p>
      )}
    </div>
  );
}