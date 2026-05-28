import { useTranslation } from "react-i18next";
import { Link } from "@tanstack/react-router";
import { Bar, BarChart, CartesianGrid, Cell, Line, LineChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis, Legend } from "recharts";
import { Banknote, TrendingUp, AlertCircle, Percent } from "lucide-react";
import { Card } from "@/components/cd/Card";
import { KPICard } from "./KPICard";
import { ChartEmpty } from "./ChartEmpty";
import { LoadingSpinner } from "@/components/cd/LoadingSpinner";
import { useFinancialReport } from "@/hooks/useReports";
import {
  bnDigits,
  formatChartAmount,
  formatFullAmount,
  generateComparison,
  getBengaliMonthShort,
  getPaymentMethodColor,
} from "@/utils/chartHelpers";

export function FinancialTab({
  range,
  prevRange,
}: {
  range: { start: string; end: string };
  prevRange: { start: string; end: string };
}) {
  const { t } = useTranslation();
  const cur = useFinancialReport(range);
  const prev = useFinancialReport(prevRange);

  if (cur.isLoading) return <div className="flex justify-center py-12"><LoadingSpinner /></div>;
  const d = cur.data;
  if (!d) return <ChartEmpty />;
  const p = prev.data;

  const monthly = (d.monthly_breakdown ?? []).map((m) => ({
    name: getBengaliMonthShort(m.month_label),
    billed: Number(m.billed),
    collected: Number(m.collected),
  }));

  const methods = (d.by_payment_method ?? []).map((m) => ({
    name: t(`reports.method.${m.method}`, { defaultValue: m.method }),
    value: Number(m.amount),
    color: getPaymentMethodColor(m.method),
  }));

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3">
        <KPICard
          label={t("reports.fin.billed")}
          value={formatChartAmount(d.total_billed)}
          icon={<Banknote className="w-4 h-4" />}
          accent="primary"
          comparison={p ? generateComparison(d.total_billed, p.total_billed) : undefined}
        />
        <KPICard
          label={t("reports.fin.collected")}
          value={formatChartAmount(d.total_collected)}
          icon={<TrendingUp className="w-4 h-4" />}
          accent="success"
          comparison={p ? generateComparison(d.total_collected, p.total_collected) : undefined}
        />
        <KPICard
          label={t("reports.fin.outstanding")}
          value={formatChartAmount(d.total_outstanding)}
          icon={<AlertCircle className="w-4 h-4" />}
          accent="danger"
          hint={t("reports.fin.overdueCount", { val: bnDigits(d.overdue_count) }) as string}
        />
        <KPICard
          label={t("reports.fin.collectionRate")}
          value={`${bnDigits(d.collection_rate)}%`}
          icon={<Percent className="w-4 h-4" />}
          accent="gold"
        />
      </div>

      <Card title={t("reports.fin.billedVsCollected")}>
        <div className="h-64">
          {monthly.length === 0 ? <ChartEmpty /> : (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={monthly} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
                <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} tickFormatter={(v) => formatChartAmount(v)} width={60} />
                <Tooltip formatter={(v: number) => formatFullAmount(v)} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar dataKey="billed" name={t("reports.fin.billed")} fill="#1B3A6B" radius={[4,4,0,0]} />
                <Bar dataKey="collected" name={t("reports.fin.collected")} fill="#C9A84C" radius={[4,4,0,0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
      </Card>

      <Card title={t("reports.fin.cashFlow")}>
        <div className="h-56">
          {monthly.length === 0 ? <ChartEmpty /> : (
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={monthly} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
                <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} tickFormatter={(v) => formatChartAmount(v)} width={60} />
                <Tooltip formatter={(v: number) => formatFullAmount(v)} />
                <Line type="monotone" dataKey="collected" stroke="#16A34A" strokeWidth={2} dot={{ r: 3 }} />
              </LineChart>
            </ResponsiveContainer>
          )}
        </div>
      </Card>

      <Card title={t("reports.fin.byMethod")}>
        <div className="h-64">
          {methods.length === 0 ? <ChartEmpty /> : (
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={methods} dataKey="value" nameKey="name" innerRadius={50} outerRadius={90} paddingAngle={2}>
                  {methods.map((m, i) => <Cell key={i} fill={m.color} />)}
                </Pie>
                <Tooltip formatter={(v: number) => formatFullAmount(v)} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
              </PieChart>
            </ResponsiveContainer>
          )}
        </div>
      </Card>

      <Card title={t("reports.fin.topClients")}>
        {d.top_clients_by_payment.length === 0 ? <ChartEmpty /> : (
          <ul className="divide-y divide-border">
            {d.top_clients_by_payment.map((c, i) => (
              <li key={i} className="flex items-center justify-between py-2.5 text-sm">
                <span className="flex items-center gap-2 truncate">
                  <span className="w-6 h-6 rounded-full bg-primary/10 text-primary text-xs flex items-center justify-center font-medium shrink-0">
                    {bnDigits(i + 1)}
                  </span>
                  <span className="truncate">{c.client_name}</span>
                </span>
                <span className="font-medium tabular-nums">{formatFullAmount(Number(c.total_paid))}</span>
              </li>
            ))}
          </ul>
        )}
      </Card>

      {d.overdue_list.length > 0 && (
        <Card title={t("reports.fin.overdueInvoices")}>
          <ul className="divide-y divide-border">
            {d.overdue_list.slice(0, 10).map((o) => (
              <li key={o.invoice_id}>
                <Link
                  to="/billing/$invoiceId"
                  params={{ invoiceId: o.invoice_id }}
                  className="py-2.5 flex items-center justify-between gap-3 hover:bg-muted/50 -mx-2 px-2 rounded-md"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium truncate">{o.client_name}</p>
                    <p className="text-[11px] text-text-secondary">
                      {o.invoice_number ?? "—"} · {t("reports.fin.daysOverdue", { days: bnDigits(o.days_overdue) })}
                    </p>
                  </div>
                  <span className="text-sm font-semibold text-red-600 tabular-nums shrink-0">{formatFullAmount(Number(o.amount))}</span>
                </Link>
              </li>
            ))}
          </ul>
        </Card>
      )}
    </div>
  );
}