import { useTranslation } from "react-i18next";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Users, UserPlus, Briefcase, Smartphone } from "lucide-react";
import { Card } from "@/components/cd/Card";
import { KPICard } from "./KPICard";
import { ChartEmpty } from "./ChartEmpty";
import { LoadingSpinner } from "@/components/cd/LoadingSpinner";
import { useClientReport } from "@/hooks/useReports";
import { bnDigits, getBengaliMonthShort } from "@/utils/chartHelpers";

export function ClientsTab({ range }: { range: { start: string; end: string } }) {
  const { t } = useTranslation();
  const cur = useClientReport(range);
  if (cur.isLoading) return <div className="flex justify-center py-12"><LoadingSpinner /></div>;
  const d = cur.data;
  if (!d) return <ChartEmpty />;

  const monthly = (d.monthly_new ?? []).map((m) => ({
    name: getBengaliMonthShort(m.month),
    count: Number(m.count),
  }));

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3">
        <KPICard label={t("reports.clients.total")} value={bnDigits(d.total_clients)} icon={<Users className="w-4 h-4" />} />
        <KPICard label={t("reports.clients.new")} value={bnDigits(d.new_this_period)} icon={<UserPlus className="w-4 h-4" />} accent="success" />
        <KPICard label={t("reports.clients.withCases")} value={bnDigits(d.with_active_cases)} icon={<Briefcase className="w-4 h-4" />} accent="gold" />
        <KPICard label={t("reports.clients.portalEnabled")} value={bnDigits(d.portal_enabled)} icon={<Smartphone className="w-4 h-4" />} accent="muted"
          hint={`${bnDigits(d.retention_rate)}% ${t("reports.clients.retention")}`} />
      </div>

      <Card title={t("reports.clients.growth")}>
        <div className="h-56">
          {monthly.length === 0 ? <ChartEmpty /> : (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={monthly}>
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

      <Card title={t("reports.clients.topByCases")}>
        {d.top_by_cases.length === 0 ? <ChartEmpty /> : (
          <ul className="divide-y divide-border">
            {d.top_by_cases.map((c, i) => (
              <li key={i} className="py-2.5 flex items-center justify-between text-sm">
                <span className="truncate">{c.client_name}</span>
                <span className="text-xs text-text-secondary">
                  {bnDigits(c.case_count)} · <b className="text-foreground">{bnDigits(c.active_cases)} {t("reports.cases.active")}</b>
                </span>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Card title={t("reports.clients.byDistrict")}>
        {d.by_district.length === 0 ? <ChartEmpty /> : (
          <ul className="divide-y divide-border">
            {d.by_district.map((c, i) => (
              <li key={i} className="flex items-center justify-between py-2.5 text-sm">
                <span className="truncate">{c.district}</span>
                <span className="font-medium tabular-nums">{bnDigits(c.count)}</span>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}