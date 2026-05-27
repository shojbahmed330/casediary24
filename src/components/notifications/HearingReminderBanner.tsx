import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { Calendar, X } from "lucide-react";
import { useTodayAndTomorrowHearings } from "@/hooks/useCalendar";
import { formatTime } from "@/utils/formatLocale";
import { toISODate, addDays } from "@/utils/bengaliCalendar";
import { showHearingReminderToast } from "@/utils/showToast";

const STORAGE_KEY = "casediary_dismissed_hearings";
const SPOKE_KEY = "casediary_spoke_hearings";

function getDismissed(): Set<string> {
  if (typeof window === "undefined") return new Set();
  try { return new Set(JSON.parse(sessionStorage.getItem(STORAGE_KEY) || "[]")); }
  catch { return new Set(); }
}

export function HearingReminderBanner() {
  const { t } = useTranslation();
  const { data } = useTodayAndTomorrowHearings();
  const [dismissed, setDismissed] = useState<Set<string>>(() => new Set());

  useEffect(() => { setDismissed(getDismissed()); }, []);

  const todayISO = toISODate(new Date());
  const tomISO = toISODate(addDays(new Date(), 1));
  const items = (data ?? []).filter((h: any) => !dismissed.has(h.id));
  const firstToday: any = items.find((h: any) => h.hearing_date === todayISO);

  useEffect(() => {
    if (!firstToday || typeof window === "undefined") return;
    const spoke = sessionStorage.getItem(SPOKE_KEY);
    if (spoke === firstToday.id) return;
    sessionStorage.setItem(SPOKE_KEY, firstToday.id);
    showHearingReminderToast({
      caseTitle: firstToday.cases?.case_title ?? "",
      court: firstToday.court_name ?? "",
      date: firstToday.hearing_time ? formatTime(firstToday.hearing_time) : todayISO,
      url: firstToday.case_id ? `/cases/${firstToday.case_id}` : undefined,
      speak: true,
    });
  }, [firstToday, todayISO]);

  if (items.length === 0) return null;

  const first: any = items[0];
  const isToday = first.hearing_date === todayISO;
  const isTom = first.hearing_date === tomISO;
  if (!isToday && !isTom) return null;

  const dismiss = (id: string) => {
    const next = new Set(dismissed); next.add(id);
    if (typeof window !== "undefined") sessionStorage.setItem(STORAGE_KEY, JSON.stringify([...next]));
    setDismissed(next);
  };

  return (
    <div className="bg-primary text-primary-foreground rounded-b-xl shadow-sm">
      <div className="px-3 py-2.5 flex items-center gap-3">
        <Calendar className="h-5 w-5 text-accent shrink-0" />
        <div className="flex-1 min-w-0">
          <p className="text-sm font-medium truncate">
            {isToday ? `⚖️ ${t("calendar.banner.today")}` : `📅 ${t("calendar.banner.tomorrow")}`}: {first.cases?.case_title}
          </p>
          <p className="text-[11px] opacity-80 truncate">
            {first.court_name ?? ""}{first.hearing_time ? ` · ${formatTime(first.hearing_time)}` : ""}
            {items.length > 1 && ` · +${items.length - 1} ${t("calendar.banner.more")}`}
          </p>
        </div>
        <Link
          to="/calendar"
          className="text-xs border border-accent text-accent rounded-md px-2 py-1"
        >
          {t("calendar.banner.view")}
        </Link>
        <button
          type="button"
          onClick={() => dismiss(first.id)}
          className="text-primary-foreground/80 hover:text-primary-foreground"
          aria-label="dismiss"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}