import { useTranslation } from "react-i18next";
import { Card } from "@/components/cd/Card";
import { ChartEmpty } from "./ChartEmpty";
import { ActivityHeatmap } from "./ActivityHeatmap";
import { LoadingSpinner } from "@/components/cd/LoadingSpinner";
import { useTeamReport } from "@/hooks/useReports";
import { bnDigits, formatChartAmount } from "@/utils/chartHelpers";

export function TeamTab({ range }: { range: { start: string; end: string } }) {
  const { t } = useTranslation();
  const cur = useTeamReport(range);
  if (cur.isLoading) return <div className="flex justify-center py-12"><LoadingSpinner /></div>;
  const d = cur.data;
  if (!d) return <ChartEmpty />;

  return (
    <div className="space-y-4">
      <Card title={t("reports.team.members")}>
        {d.members.length === 0 ? <ChartEmpty /> : (
          <ul className="divide-y divide-border">
            {d.members.map((m) => {
              const onTimePct = m.tasks_completed > 0
                ? Math.round((m.tasks_on_time / m.tasks_completed) * 100)
                : 0;
              return (
                <li key={m.user_id} className="py-3">
                  <div className="flex items-center justify-between mb-2">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold truncate">{m.name}</p>
                      <p className="text-[11px] text-text-secondary">{t(`reports.team.role.${m.role}`, { defaultValue: m.role })}</p>
                    </div>
                    <span className="text-xs font-semibold text-emerald-700">{formatChartAmount(Number(m.revenue_collected))}</span>
                  </div>
                  <div className="grid grid-cols-4 gap-2 text-center">
                    <Stat label={t("reports.team.activeCases")} value={bnDigits(m.cases_active)} />
                    <Stat label={t("reports.team.closed")} value={bnDigits(m.cases_closed)} />
                    <Stat label={t("reports.team.tasksDone")} value={bnDigits(m.tasks_completed)} />
                    <Stat label={t("reports.team.onTime")} value={`${bnDigits(onTimePct)}%`} />
                  </div>
                  <div className="grid grid-cols-2 gap-2 mt-2">
                    <Stat label={t("reports.team.hearings")} value={bnDigits(m.hearings_attended)} />
                    <Stat label={t("reports.team.docs")} value={bnDigits(m.docs_uploaded)} />
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </Card>

      <Card title={t("reports.team.activityHeatmap")}>
        {d.activity_heatmap.length === 0 ? <ChartEmpty /> : (
          <ActivityHeatmap data={d.activity_heatmap} start={range.start} end={range.end} />
        )}
      </Card>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="bg-muted/40 rounded-lg py-1.5 px-1">
      <p className="text-[10px] text-text-secondary leading-tight">{label}</p>
      <p className="text-sm font-semibold text-foreground tabular-nums">{value}</p>
    </div>
  );
}