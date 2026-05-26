import { useTranslation } from "react-i18next";
import { formatTime } from "@/utils/formatLocale";
import { HolidayBanner } from "./HolidayBanner";

export function ConflictWarning({
  conflictCount, existing, isHoliday, holidayName, override, onOverrideChange,
}: {
  conflictCount: number;
  existing: { case_title: string; court: string | null; time: string | null }[];
  isHoliday: boolean;
  holidayName: string | null;
  override: boolean;
  onOverrideChange: (b: boolean) => void;
}) {
  const { t } = useTranslation();

  if (!isHoliday && conflictCount === 0) {
    return (
      <p className="text-xs text-emerald-700 dark:text-emerald-400 mt-1">
        ✓ {t("calendar.conflict.none")}
      </p>
    );
  }

  return (
    <div className="space-y-2 mt-2">
      {isHoliday && holidayName && <HolidayBanner name={holidayName} />}
      {conflictCount > 0 && (
        <div
          className={`rounded-xl border p-3 ${
            conflictCount >= 2
              ? "border-red-300 bg-red-50 dark:bg-red-900/20"
              : "border-amber-300 bg-amber-50 dark:bg-amber-900/20"
          }`}
        >
          <p className="text-sm font-semibold mb-1">
            {conflictCount >= 2
              ? `🚨 ${t("calendar.conflict.multipleTitle")}`
              : `⚠️ ${t("calendar.conflict.title")}`}
          </p>
          <p className="text-xs text-foreground mb-2">
            {t("calendar.conflict.descCount", { count: conflictCount })}
          </p>
          <ul className="space-y-1">
            {existing.map((e, i) => (
              <li key={i} className="text-xs bg-card border border-border rounded-lg p-2">
                <p className="font-medium truncate">{e.case_title}</p>
                <p className="text-muted-foreground">
                  {e.court ?? ""}{e.time ? ` · ${formatTime(e.time)}` : ""}
                </p>
              </li>
            ))}
          </ul>
          <label className="flex items-center gap-2 mt-2 text-xs cursor-pointer">
            <input
              type="checkbox"
              checked={override}
              onChange={(e) => onOverrideChange(e.target.checked)}
              className="h-4 w-4"
            />
            {t("calendar.conflict.addAnyway")}
          </label>
        </div>
      )}
    </div>
  );
}