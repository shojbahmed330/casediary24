import { useEffect, useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { ChevronLeft, ChevronRight, Plus, Bell, CalendarPlus, CalendarDays, WifiOff, CalendarRange, Clock, AlertCircle, RotateCcw } from "lucide-react";
import i18n from "@/i18n";
import { Button } from "@/components/cd/Button";
import { MonthlyCalendar } from "@/components/calendar/MonthlyCalendar";
import { WeeklyCalendar } from "@/components/calendar/WeeklyCalendar";
import { AgendaView } from "@/components/calendar/AgendaView";
import { DayDetailSheet } from "@/components/calendar/DayDetailSheet";
import { AddPersonalEventSheet } from "@/components/calendar/AddPersonalEventSheet";
import { AddHearingSheet } from "@/components/cases/AddHearingSheet";
import { WheelMonthYearPicker } from "@/components/calendar/WheelMonthYearPicker";
import { CalendarSyncSheet } from "@/components/calendar/CalendarSyncSheet";
import { useCalendarMonth, useCalendarStats } from "@/hooks/useCalendar";
import { addDays, localeDigits, startOfWeek } from "@/utils/bengaliCalendar";
import { formatLocaleDate } from "@/utils/formatLocale";
import { useOnlineStatus } from "@/hooks/useOnlineStatus";

export const Route = createFileRoute("/_authenticated/calendar")({
  head: () => ({ meta: [{ title: i18n.t("pages.calendar.metaTitle") }] }),
  component: CalendarPage,
});

type View = "monthly" | "weekly" | "agenda";
const VIEW_STORAGE = "casediary_calendar_view";

function CalendarPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [cursor, setCursor] = useState<Date>(() => new Date());
  const [view, setView] = useState<View>(() => {
    if (typeof window === "undefined") return "agenda";
    return ((localStorage.getItem(VIEW_STORAGE) as View) ?? (window.innerWidth >= 768 ? "monthly" : "agenda"));
  });
  useEffect(() => { if (typeof window !== "undefined") localStorage.setItem(VIEW_STORAGE, view); }, [view]);

  const [agendaFilter, setAgendaFilter] = useState<"all" | "mine" | "pending" | "completed" | "urgent">("all");
  const [selectedISO, setSelectedISO] = useState<string | null>(null);
  const [hearingSheet, setHearingSheet] = useState<{ open: boolean; date?: string }>({ open: false });
  const [eventSheet, setEventSheet] = useState<{ open: boolean; date?: string }>({ open: false });
  const [wheelOpen, setWheelOpen] = useState(false);
  const [syncOpen, setSyncOpen] = useState(false);

  const year = cursor.getFullYear();
  const month0 = cursor.getMonth();

  const { data: monthData } = useCalendarMonth(year, month0);
  const { data: stats } = useCalendarStats(year, month0);
  const { isOnline } = useOnlineStatus();

  const goPrev = () => setCursor((c) => new Date(c.getFullYear(), c.getMonth() - 1, 1));
  const goNext = () => setCursor((c) => new Date(c.getFullYear(), c.getMonth() + 1, 1));
  const goToday = () => setCursor(new Date());
  const goWeek = (d: Date) => setCursor(d);
  const goMonth = (y: number, m: number) => setCursor(new Date(y, m, 1));

  const selectedHearings = selectedISO ? (monthData?.byDate?.[selectedISO] ?? []) : [];
  const selectedPersonal = selectedISO ? (monthData?.personalByDate?.[selectedISO] ?? []) : [];
  const selectedHoliday = selectedISO ? (monthData?.holidayMap?.get(selectedISO)?.name ?? null) : null;

  return (
    <div className="space-y-3 pb-28">
      {/* CAL12: offline cached banner */}
      {!isOnline && (
        <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-amber-500/10 border border-amber-500/30 text-amber-700 dark:text-amber-300 text-xs">
          <WifiOff className="h-3.5 w-3.5 shrink-0" />
          <span className="flex-1">{t("calendar.offlineCached", { defaultValue: "You're offline — showing cached events." })}</span>
        </div>
      )}

      {/* Header */}
      <div className="flex items-center justify-between gap-1">
        <button onClick={goPrev} className="h-11 w-11 rounded-lg hover:bg-secondary flex items-center justify-center" aria-label={t("common.prev", { defaultValue: "Previous" })}>
          <ChevronLeft className="h-5 w-5" />
        </button>
        <button
          onClick={() => setWheelOpen(true)}
          className="flex-1 h-11 text-center text-base font-semibold hover:bg-secondary/50 rounded-lg"
          title={t("calendar.wheelPicker.title")}
        >
          {formatLocaleDate(cursor, { month: "long", year: "numeric" })}
        </button>
        <button onClick={goNext} className="h-11 w-11 rounded-lg hover:bg-secondary flex items-center justify-center" aria-label={t("common.next", { defaultValue: "Next" })}>
          <ChevronRight className="h-5 w-5" />
        </button>
        {/* CAL1: explicit Today button */}
        <button
          onClick={goToday}
          className="h-11 px-3 rounded-lg border border-border bg-card text-xs font-semibold hover:bg-secondary inline-flex items-center gap-1"
          aria-label={t("calendar.today", { defaultValue: "Today" })}
        >
          <CalendarDays className="h-4 w-4" />
          <span className="hidden xs:inline">{t("calendar.today", { defaultValue: "Today" })}</span>
        </button>
        {/* CAL10: header icon buttons for Reminders + Sync */}
        <button
          onClick={() => navigate({ to: "/calendar/reminders" })}
          className="h-11 w-11 rounded-lg hover:bg-secondary flex items-center justify-center text-primary"
          aria-label={t("calendar.reminders.openPage")}
        >
          <Bell className="h-5 w-5" />
        </button>
        {/* CAL-S1: Sync is a one-time setup — hide on mobile, keep on tablet/desktop. */}
        <button
          onClick={() => setSyncOpen(true)}
          className="hidden md:inline-flex h-11 w-11 rounded-lg hover:bg-secondary items-center justify-center text-primary"
          aria-label={t("calendar.sync.title", { defaultValue: "Sync" })}
        >
          <CalendarPlus className="h-5 w-5" />
        </button>
      </div>

      {/* Compact inline stats strip */}
      <div className="rounded-xl border border-border bg-card px-3 py-2 text-sm flex items-center gap-x-4 gap-y-2 flex-wrap">
        <Stat icon={<CalendarRange className="h-3.5 w-3.5 text-muted-foreground" />} value={stats?.month ?? 0} label={t("calendar.stats.month")} />
        <span className="text-border hidden sm:inline">·</span>
        <Stat icon={<Clock className="h-3.5 w-3.5 text-muted-foreground" />} value={stats?.week ?? 0} label={t("calendar.stats.week")} />
        <span className="text-border hidden sm:inline">·</span>
        <Stat
          icon={<AlertCircle className={`h-3.5 w-3.5 ${stats && stats.today > 0 ? "text-red-600 dark:text-red-400" : "text-muted-foreground"}`} />}
          value={stats?.today ?? 0}
          label={t("calendar.stats.today")}
          highlight={!!stats && stats.today > 0}
        />
        <span className="text-border hidden sm:inline">·</span>
        <Stat icon={<RotateCcw className="h-3.5 w-3.5 text-muted-foreground" />} value={stats?.adjourned ?? 0} label={t("calendar.stats.adjourned")} />
      </div>

      {/* CAL-V1: default view (Agenda on mobile) visually leads; other two are secondary. */}
      <div className="flex items-center gap-1 rounded-full bg-secondary p-1">
        {(["agenda", "monthly", "weekly"] as View[]).map((v) => (
          <button
            key={v}
            onClick={() => setView(v)}
            className={`flex-1 h-11 text-sm rounded-full transition active:scale-95 ${
              view === v ? "bg-card text-foreground shadow-sm font-semibold" : "text-muted-foreground"
            }`}
            aria-pressed={view === v}
          >
            {t(`calendar.views.${v}`)}
          </button>
        ))}
        <button
          onClick={() => setSyncOpen(true)}
          className="md:hidden ml-1 h-11 w-11 rounded-full inline-flex items-center justify-center text-muted-foreground hover:bg-card"
          aria-label={t("calendar.sync.title", { defaultValue: "Sync" })}
        >
          <CalendarPlus className="h-4 w-4" />
        </button>
      </div>

      {/* Body */}
      {view === "monthly" && (
        <MonthlyCalendar
          year={year}
          month0={month0}
          selectedISO={selectedISO}
          onSelectDate={(iso) => setSelectedISO(iso)}
          onMonthChange={goMonth}
        />
      )}
      {view === "weekly" && (
        <WeeklyCalendar weekStart={startOfWeek(cursor)} onWeekChange={goWeek} />
      )}
      {view === "agenda" && <AgendaView filter={agendaFilter} onFilterChange={setAgendaFilter} />}

      <DayDetailSheet
        open={!!selectedISO}
        onOpenChange={(b) => { if (!b) setSelectedISO(null); }}
        dateISO={selectedISO}
        hearings={selectedHearings}
        personal={selectedPersonal}
        holidayName={selectedHoliday}
        onAddHearing={(d) => { setSelectedISO(null); setHearingSheet({ open: true, date: d }); }}
        onAddEvent={(d) => { setSelectedISO(null); setEventSheet({ open: true, date: d }); }}
      />

      <AddPersonalEventSheet
        open={eventSheet.open}
        onOpenChange={(b) => setEventSheet({ open: b, date: eventSheet.date })}
        defaultDateISO={eventSheet.date}
      />

      {/* AddHearingSheet needs a caseId — without it, we cannot add an unattached hearing. */}
      {hearingSheet.open && (
        <UnattachedHearingHint
          dateISO={hearingSheet.date}
          onClose={() => setHearingSheet({ open: false })}
        />
      )}

      <WheelMonthYearPicker
        open={wheelOpen}
        onOpenChange={setWheelOpen}
        year={year}
        month0={month0}
        onApply={goMonth}
      />

      <CalendarSyncSheet open={syncOpen} onClose={() => setSyncOpen(false)} />
    </div>
  );
}

function Stat({ icon, value, label, highlight }: { icon: React.ReactNode; value: number; label: string; highlight?: boolean }) {
  return (
    <div className="flex items-center gap-1.5">
      {icon}
      <span className={`font-semibold tabular-nums ${highlight ? "text-red-600 dark:text-red-400" : "text-foreground"}`}>{localeDigits(value)}</span>
      <span className="text-xs text-muted-foreground">{label}</span>
    </div>
  );
}

/** AddHearingSheet from Step 5 requires a caseId. Surface a friendly hint instead. */
function UnattachedHearingHint({ dateISO, onClose }: { dateISO?: string; onClose: () => void }) {
  const { t } = useTranslation();
  return (
    <div className="fixed inset-0 z-50 flex items-end md:items-center justify-center bg-black/50 p-3" onClick={onClose}>
      <div className="bg-card rounded-xl p-4 max-w-sm w-full" onClick={(e) => e.stopPropagation()}>
        <p className="font-semibold mb-1">{t("calendar.addHearingHere")}</p>
        <p className="text-sm text-muted-foreground">
          {dateISO ? formatLocaleDate(dateISO, { day: "numeric", month: "long" }) + " — " : ""}
          {t("calendar.openCaseToAddHearing")}
        </p>
        <div className="flex justify-end gap-2 mt-3">
          <Button variant="ghost" onClick={onClose}>{t("cases.cancel")}</Button>
          <a href="/cases" className="inline-flex items-center justify-center h-10 px-4 rounded-lg bg-primary text-primary-foreground text-sm">
            {t("calendar.goToCases")}
          </a>
        </div>
      </div>
    </div>
  );
}

// Keep AddHearingSheet import referenced to ensure tree-shake doesn't drop type changes elsewhere.
void AddHearingSheet;
