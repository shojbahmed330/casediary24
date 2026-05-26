import { useTranslation } from "react-i18next";
import { AlertTriangle } from "lucide-react";
import { localeDigits } from "@/utils/bengaliCalendar";
import { isFriday } from "@/utils/bangladeshHolidays";
import type { CalendarHearing, CalendarPersonalEvent } from "@/hooks/useCalendar";

const PRIORITY_DOT: Record<string, string> = {
  urgent: "bg-red-500",
  high: "bg-orange-500",
  normal: "bg-primary",
  low: "bg-muted-foreground",
};

export function DateCell({
  date, iso, otherMonth, isSelected, hearings, personal, holidayName, onClick,
}: {
  date: Date;
  iso: string;
  otherMonth: boolean;
  isSelected: boolean;
  hearings: CalendarHearing[];
  personal: CalendarPersonalEvent[];
  holidayName: string | null;
  onClick: () => void;
}) {
  const { t } = useTranslation();
  const today = new Date();
  const isTodayCell =
    date.getFullYear() === today.getFullYear() &&
    date.getMonth() === today.getMonth() &&
    date.getDate() === today.getDate();
  const friday = isFriday(date);
  const hasHoliday = !!holidayName || friday;
  const conflict = hearings.length >= 2;
  const visible = hearings.slice(0, 3);
  const extra = hearings.length - visible.length;

  return (
    <button
      type="button"
      onClick={onClick}
      title={holidayName ?? undefined}
      className={[
        "relative flex flex-col items-center pt-1 pb-1 min-h-[64px] md:min-h-[80px] border border-border/40 transition",
        "active:scale-[0.98]",
        otherMonth ? "opacity-40" : "",
        isTodayCell ? "bg-primary/5" : "bg-card",
        hasHoliday && !isTodayCell ? "bg-red-50/60 dark:bg-red-900/10" : "",
        isSelected ? "ring-2 ring-accent" : "",
        conflict ? "border-orange-400" : "",
      ].join(" ")}
    >
      {conflict && <AlertTriangle className="absolute top-1 right-1 h-3 w-3 text-orange-500" aria-hidden />}
      <span
        className={[
          "inline-flex items-center justify-center text-[13px] font-medium",
          isTodayCell ? "h-7 w-7 rounded-full bg-primary text-primary-foreground" : "",
          !isTodayCell && hasHoliday ? "text-red-600 dark:text-red-400" : "text-foreground",
        ].join(" ")}
      >
        {localeDigits(date.getDate())}
      </span>
      {!otherMonth && (
        <div className="flex items-center gap-[3px] mt-1 flex-wrap justify-center px-1">
          {visible.map((h) => (
            <span
              key={h.id}
              className={`inline-block h-2 w-2 rounded-full ${PRIORITY_DOT[h.case_priority ?? "normal"]} ${
                isTodayCell && h.case_priority === "urgent" ? "animate-pulse" : ""
              }`}
            />
          ))}
          {personal.length > 0 && (
            <span className="inline-block text-accent text-[10px] leading-none">◆</span>
          )}
          {extra > 0 && (
            <span className="text-[9px] text-muted-foreground">{t("calendar.moreCount", { count: extra })}</span>
          )}
        </div>
      )}
    </button>
  );
}