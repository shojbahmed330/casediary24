import { useTranslation } from "react-i18next";
import { buildMonthGrid, localeDigits } from "@/utils/bengaliCalendar";
import { DateCell } from "./DateCell";
import { useCalendarMonth } from "@/hooks/useCalendar";

const WEEKDAY_KEYS = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"];

export function MonthlyCalendar({
  year, month0, selectedISO, onSelectDate,
}: {
  year: number;
  month0: number;
  selectedISO: string | null;
  onSelectDate: (iso: string) => void;
}) {
  const { t } = useTranslation();
  const { data, isLoading } = useCalendarMonth(year, month0);
  const cells = buildMonthGrid(year, month0);

  return (
    <div className="rounded-xl border border-border bg-card overflow-hidden">
      <div className="grid grid-cols-7 bg-secondary/40 text-[11px]">
        {WEEKDAY_KEYS.map((k) => (
          <div
            key={k}
            className={`text-center py-2 uppercase tracking-wide ${
              k === "fri" ? "text-red-600 dark:text-red-400" : "text-muted-foreground"
            }`}
          >
            {t(`calendar.weekdaysShort.${k}`)}
          </div>
        ))}
      </div>
      <div className="grid grid-cols-7">
        {cells.map((c) => {
          const hearings = data?.byDate?.[c.iso] ?? [];
          const personal = data?.personalByDate?.[c.iso] ?? [];
          const holidayName = data?.holidayMap?.get(c.iso)?.name ?? null;
          return (
            <DateCell
              key={c.iso}
              date={c.date}
              iso={c.iso}
              otherMonth={c.otherMonth}
              isSelected={selectedISO === c.iso}
              hearings={hearings}
              personal={personal}
              holidayName={holidayName}
              onClick={() => onSelectDate(c.iso)}
            />
          );
        })}
      </div>
      {isLoading && (
        <p className="text-center text-xs text-muted-foreground py-2">{t("common.loading")} {localeDigits("...")}</p>
      )}
    </div>
  );
}