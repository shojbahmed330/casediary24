import { useTranslation } from "react-i18next";

export function HolidayBanner({ name }: { name: string }) {
  const { t } = useTranslation();
  return (
    <div className="flex items-center gap-2 rounded-xl border border-red-300/60 bg-red-50 dark:bg-red-900/20 px-3 py-2 text-sm text-red-700 dark:text-red-300">
      <span className="text-base">🏖️</span>
      <span className="font-medium">{name}</span>
      <span className="text-xs opacity-80">— {t("calendar.courtClosed")}</span>
    </div>
  );
}