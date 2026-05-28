import { useTranslation } from "react-i18next";
import { Link } from "@tanstack/react-router";
import { Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis, Legend } from "recharts";
import { Briefcase, Trophy, Clock, ListChecks } from "lucide-react";
import { Card } from "@/components/cd/Card";
import { KPICard } from "./KPICard";
import { ChartEmpty } from "./ChartEmpty";
import { LoadingSpinner } from "@/components/cd/LoadingSpinner";
import { useCaseReport } from "@/hooks/useReports";
import { bnDigits, generateComparison, getBengaliMonthShort, getStatusColor } from "@/utils/chartHelpers";

export function CasesTab({
  range,
  prevRange,
}: {
  range: { start: string; end: string };
  prevRange: { start: string; end: string };
}) {
  const { t } = useTranslation();
  const cur = useCaseReport(range);
  const prev = useCaseReport(prevRange);
  if (cur.isLoading) return <div className="flex justify-center py-12"><LoadingSpinner /></div>;
  const d = cur.data;
  if (!d) return <ChartEmpty />;
  const p = prev.data;

  const byStatus = (d.by_status ?? []).map((s) => ({
    name: t(`reports.status.${s.status}`, { defaultValue: s.status }),
    value: Number(s.count),
    color: getStatusColor(s.status),
  }));
  const byType = (d.by_case_type ?? []).map((s) => ({
    name: s.type,
    count: Number(s.count),
    won: Number(s.won),
  }));
  const monthly = (d.monthly_new_cases ?? []).map((m) => ({
    name: getBengaliMonthShort(m.month),
    count: Number(m.count),
  }));

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3">
        <KPICard label={t("reports.cases.total")} value={bnDigits(d.total_cases)} icon={<Briefcase className="w-4 h-4" />}
          comparison={p ? generateComparison(d.total_cases, p.total_cases) : undefined} />
        <KPICard label={t("reports.cases.active")} value={bnDigits(d.active_cases)} icon={<ListChecks className="w-4 h-4" />} accent="gold" />
        <KPICard label={t("reports.cases.winRate")} value={`${bnDigits(d.win_rate)}%`} icon={<Trophy className="w-4 h-4" />} accent="success" />
        <KPICard label={t("reports.cases.avgDuration")} value={`${bnDigits(d.avg_case_duration_days)} ${t("reports.cases.days")}`} icon={<Clock className="w-4 h-4" />} accent="muted" />
      </div>

      <Card title={t("reports.cases.byStatus")}>
        <div className="h-64">
          {byStatus.length === 0 ? <ChartEmpty /> : (
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={byStatus} dataKey="value" nameKey="name" innerRadius={45} outerRadius={90} paddingAngle={2}>
                  {byStatus.map((s, i) => <Cell key={i} fill={s.color} />)}
                </Pie>
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: 12 }} />
              </PieChart>
            </ResponsiveContainer>
          )}
        </div>
      </Card>

      <Card title={t("reports.cases.byType")}>
        <div className="h-64">
          {byType.length === 0 ? <ChartEmpty /> : (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={byType} layout="vertical" margin={{ top: 8, right: 8, left: 60, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
                <XAxis type="number" tick={{ fontSize: 11 }} />
                <YAxis type="category" dataKey="name" tick={{ fontSize: 11 }} width={80} />
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar dataKey="count" name={t("reports.cases.total")} fill="#1B3A6B" radius={[0,4,4,0]} />
                <Bar dataKey="won" name={t("reports.status.won")} fill="#16A34A" radius={[0,4,4,0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
      </Card>

      <Card title={t("reports.cases.monthly")}>
        <div className="h-56">
          {monthly.length === 0 ? <ChartEmpty /> : (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={monthly}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
                <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="count" fill="#C9A84C" radius={[4,4,0,0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
      </Card>

      <Card title={t("reports.cases.byLawyer")}>
        {d.by_lawyer.length === 0 ? <ChartEmpty /> : (
          <ul className="divide-y divide-border">
            {d.by_lawyer.map((l) => (
              <li key={l.lawyer_name}>
                <Link
                  to="/cases"
                  search={{ assignee: l.lawyer_name } as never}
                  className="block py-2.5 hover:bg-muted/50 -mx-2 px-2 rounded-md"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium truncate">{l.lawyer_name}</span>
                    <span className="text-xs text-text-secondary">{bnDigits(l.total)} {t("reports.cases.total")}</span>
                  </div>
                  <div className="flex gap-3 mt-1 text-[11px] text-text-secondary">
                    <span>{t("reports.cases.active")}: <b className="text-foreground">{bnDigits(l.active)}</b></span>
                    <span className="text-emerald-600">{t("reports.status.won")}: <b>{bnDigits(l.won)}</b></span>
                    <span className="text-red-600">{t("reports.status.lost")}: <b>{bnDigits(l.lost)}</b></span>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}