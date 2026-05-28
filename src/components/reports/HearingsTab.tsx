import { useTranslation } from "react-i18next";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis, Legend } from "recharts";
import { Gavel, CheckCircle2, RotateCcw, CalendarClock } from "lucide-react";
import { Card } from "@/components/cd/Card";
import { KPICard } from "./KPICard";
import { ChartEmpty } from "./ChartEmpty";
import { ActivityHeatmap } from "./ActivityHeatmap";
import { LoadingSpinner } from "@/components/cd/LoadingSpinner";
import { useHearingReport } from "@/hooks/useReports";
import { bnDigits, getBengaliMonthShort, getBengaliWeekdayShort } from "@/utils/chartHelpers";

export function HearingsTab({ range }: { range: { start: string; end: string } }) {
  const { t } = useTranslation();
  const cur = useHearingReport(range);
  if (cur.isLoading) return <div className="flex justify-center py-12"><LoadingSpinner /></div>;
  const d = cur.data;
  if (!d) return <ChartEmpty />;

  const monthly = (d.monthly_hearings ?? []).map((m) => ({
    name: getBengaliMonthShort(m.month),
    completed: Number(m.completed),
    adjourned: Number(m.adjourned),
  }));
  const dow = (d.by_day_of_week ?? []).map((x) => ({
    name: getBengaliWeekdayShort(x.day_num),
    count: Number(x.count),
  }));

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3">
        <KPICard label={t("reports.hearings.total")} value={bnDigits(d.total_hearings)} icon={<Gavel className="w-4 h-4" />} />
        <KPICard label={t("reports.hearings.completed")} value={bnDigits(d.completed)} icon={<CheckCircle2 className="w-4 h-4" />} accent="success" />
        <KPICard label={t("reports.hearings.adjourned")} value={bnDigits(d.adjourned)} icon={<RotateCcw className="w-4 h-4" />} accent="danger"
          hint={`${bnDigits(d.adjournment_rate)}%`} />
        <KPICard label={t("reports.hearings.upcoming")} value={bnDigits(d.upcoming)} icon={<CalendarClock className="w-4 h-4" />} accent="gold" />
      </div>

      <Card title={t("reports.hearings.monthly")}>
        <div className="h-64">
          {monthly.length === 0 ? <ChartEmpty /> : (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={monthly}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
                <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar dataKey="completed" name={t("reports.hearings.completed")} stackId="a" fill="#16A34A" />
                <Bar dataKey="adjourned" name={t("reports.hearings.adjourned")} stackId="a" fill="#DC2626" />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
      </Card>

      <Card title={t("reports.hearings.byDay")}>
        <div className="h-56">
          {dow.length === 0 ? <ChartEmpty /> : (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={dow}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
                <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="count" fill="#1B3A6B" radius={[4,4,0,0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
      </Card>

      <Card title={t("reports.hearings.heatmap")}>
        {d.heatmap.length === 0 ? <ChartEmpty /> : (
          <ActivityHeatmap data={d.heatmap} start={range.start} end={range.end} />
        )}
      </Card>

      <Card title={t("reports.hearings.byCourt")}>
        {d.by_court.length === 0 ? <ChartEmpty /> : (
          <ul className="divide-y divide-border">
            {d.by_court.map((c, i) => (
              <li key={i} className="flex items-center justify-between py-2.5 text-sm">
                <span className="truncate">{c.court}</span>
                <span className="font-medium tabular-nums">{bnDigits(c.count)}</span>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}