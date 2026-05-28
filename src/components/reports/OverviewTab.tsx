import { useTranslation } from "react-i18next";
import { Briefcase, Users, Banknote, Gavel } from "lucide-react";
import { KPICard } from "./KPICard";
import { LoadingSpinner } from "@/components/cd/LoadingSpinner";
import { useCaseReport, useClientReport, useFinancialReport, useHearingReport } from "@/hooks/useReports";
import { bnDigits, formatChartAmount, generateComparison } from "@/utils/chartHelpers";

export function OverviewTab({
  range,
  prevRange,
}: {
  range: { start: string; end: string };
  prevRange: { start: string; end: string };
}) {
  const { t } = useTranslation();
  const fin = useFinancialReport(range);
  const finPrev = useFinancialReport(prevRange);
  const cas = useCaseReport(range);
  const casPrev = useCaseReport(prevRange);
  const hea = useHearingReport(range);
  const cli = useClientReport(range);

  if (fin.isLoading || cas.isLoading || hea.isLoading || cli.isLoading)
    return <div className="flex justify-center py-12"><LoadingSpinner /></div>;

  return (
    <div className="grid grid-cols-2 gap-3">
      <KPICard
        label={t("reports.fin.collected")}
        value={formatChartAmount(fin.data?.total_collected ?? 0)}
        icon={<Banknote className="w-4 h-4" />}
        accent="success"
        comparison={fin.data && finPrev.data ? generateComparison(fin.data.total_collected, finPrev.data.total_collected) : undefined}
      />
      <KPICard
        label={t("reports.cases.active")}
        value={bnDigits(cas.data?.active_cases ?? 0)}
        icon={<Briefcase className="w-4 h-4" />}
        accent="primary"
        comparison={cas.data && casPrev.data ? generateComparison(cas.data.active_cases, casPrev.data.active_cases) : undefined}
      />
      <KPICard
        label={t("reports.hearings.upcoming")}
        value={bnDigits(hea.data?.upcoming ?? 0)}
        icon={<Gavel className="w-4 h-4" />}
        accent="gold"
      />
      <KPICard
        label={t("reports.clients.total")}
        value={bnDigits(cli.data?.total_clients ?? 0)}
        icon={<Users className="w-4 h-4" />}
        accent="muted"
        hint={`+${bnDigits(cli.data?.new_this_period ?? 0)} ${t("reports.clients.new")}`}
      />
      <KPICard
        label={t("reports.fin.outstanding")}
        value={formatChartAmount(fin.data?.total_outstanding ?? 0)}
        icon={<Banknote className="w-4 h-4" />}
        accent="danger"
      />
      <KPICard
        label={t("reports.cases.winRate")}
        value={`${bnDigits(cas.data?.win_rate ?? 0)}%`}
        icon={<Briefcase className="w-4 h-4" />}
        accent="success"
      />
    </div>
  );
}