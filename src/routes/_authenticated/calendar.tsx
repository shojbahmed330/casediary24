import { useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { ChevronLeft, ChevronRight, Plus, Bell, CalendarPlus } from "lucide-react";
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

export const Route = createFileRoute("/_authenticated/calendar")({
  head: () => ({ meta: [{ title: i18n.t("pages.calendar.metaTitle") }] }),
  component: CalendarPage,
});

type View = "monthly" | "weekly" | "agenda";
const VIEW_STORAGE = "casediary_calendar_view";

function CalendarPage() {
  const { t } = useTranslation();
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

  const goPrev = () => setCursor((c) => new Date(c.getFullYear(), c.getMonth() - 1, 1));
  const goNext = () => setCursor((c) => new Date(c.getFullYear(), c.getMonth() + 1, 1));
  const goToday = () => setCursor(new Date());
  const goWeek = (d: Date) => setCursor(d);
  const goMonth = (y: number, m: number) => setCursor(new Date(y, m, 1));

  const selectedHearings = selectedISO ? (monthData?.byDate?.[selectedISO] ?? []) : [];
  const selectedPersonal = selectedISO ? (monthData?.personalByDate?.[selectedISO] ?? []) : [];
  const selectedHoliday = selectedISO ? (monthData?.holidayMap?.get(selectedISO)?.name ?? null) : null;

  return (
    <div className="space-y-3">
      {/* Header */}
      <div className="flex items-center justify-between gap-2">
        <button onClick={goPrev} className="p-2 rounded-lg hover:bg-secondary" aria-label="prev">
          <ChevronLeft className="h-5 w-5" />
        </button>
        <button
          onClick={() => setWheelOpen(true)}
          onDoubleClick={goToday}
          className="flex-1 text-center text-base font-semibold hover:bg-secondary/50 rounded-lg py-1"
          title={t("calendar.wheelPicker.title")}
        >
          {formatLocaleDate(cursor, { month: "long", year: "numeric" })}
        </button>
        <button onClick={goNext} className="p-2 rounded-lg hover:bg-secondary" aria-label="next">
          <ChevronRight className="h-5 w-5" />
        </button>
        <Button size="sm" onClick={() => setHearingSheet({ open: true })}>
          <Plus className="h-4 w-4" />
        </Button>
      </div>

      {/* Stats */}
      <div className="flex gap-2 overflow-x-auto -mx-4 px-4 pb-1">
        <StatPill color="bg-primary/10 text-primary" label={t("calendar.stats.month")} value={stats?.month ?? 0} />
        <StatPill color="bg-accent/15 text-accent-foreground" label={t("calendar.stats.week")} value={stats?.week ?? 0} />
        <StatPill
          color={stats && stats.today > 0 ? "bg-red-100 text-red-700" : "bg-muted text-muted-foreground"}
          label={t("calendar.stats.today")}
          value={stats?.today ?? 0}
        />
        <StatPill color="bg-orange-100 text-orange-700" label={t("calendar.stats.adjourned")} value={stats?.adjourned ?? 0} />
      </div>

      {/* View switcher */}
      <div className="flex items-center gap-1 rounded-full bg-secondary p-1">
        {(["monthly", "weekly", "agenda"] as View[]).map((v) => (
          <button
            key={v}
            onClick={() => setView(v)}
            className={`flex-1 h-9 text-sm rounded-full transition ${
              view === v ? "bg-card text-foreground shadow-sm font-semibold" : "text-muted-foreground"
            }`}
          >
            {t(`calendar.views.${v}`)}
          </button>
        ))}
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

      <div className="flex items-center justify-between mt-2">
        <a href="/calendar/reminders" className="inline-flex items-center gap-1 text-sm text-primary">
          <Bell className="h-4 w-4" /> {t("calendar.reminders.openPage")}
        </a>
        <button onClick={() => setSyncOpen(true)} className="inline-flex items-center gap-1 text-sm text-primary">
          <CalendarPlus className="h-4 w-4" /> {t("calendar.sync.title", "Sync to Google Calendar")}
        </button>
      </div>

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

function StatPill({ color, label, value }: { color: string; label: string; value: number }) {
  return (
    <div className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-medium ${color}`}>
      {label}: {localeDigits(value)}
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
