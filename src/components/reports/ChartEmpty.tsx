import { useTranslation } from "react-i18next";
import { BarChart3 } from "lucide-react";

export function ChartEmpty({ message }: { message?: string }) {
  const { t } = useTranslation();
  return (
    <div className="h-48 flex flex-col items-center justify-center text-text-secondary">
      <BarChart3 className="w-8 h-8 mb-2 opacity-50" />
      <p className="text-sm">{message ?? t("reports.empty")}</p>
    </div>
  );
}