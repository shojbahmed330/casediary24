import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import i18n from "@/i18n";
import { PageHeader } from "@/components/cd/PageHeader";
import { Card } from "@/components/cd/Card";
import { FinancialStats } from "@/components/billing/FinancialStats";
import { useFinancialSummary } from "@/hooks/useBilling";
import { formatLocaleCurrency } from "@/utils/formatLocale";

export const Route = createFileRoute("/_authenticated/reports")({
  head: () => ({ meta: [{ title: i18n.t("pages.reports.metaTitle") }] }),
  component: Page,
});

function Page() {
  const { t } = useTranslation();
  const [months, setMonths] = useState(6);
  const { data } = useFinancialSummary(months);

  const incomeData = (data?.monthly_income ?? []).map((m) => ({ month: m.month, amount: Number(m.amount) }));
  const billedData = (data?.monthly_billed ?? []).map((m) => ({ month: m.month, amount: Number(m.amount) }));

  return (
    <div className="pb-12">
      <PageHeader title={t("billing.report.title")} subtitle={t("pages.reports.subtitle")} />

      <div className="flex gap-2 mb-4">
        {[
          { v: 3, k: "range3" },
          { v: 6, k: "range6" },
          { v: 12, k: "range12" },
        ].map((r) => (
          <button
            key={r.v}
            onClick={() => setMonths(r.v)}
            className={`px-3 h-9 rounded-full text-xs font-medium border ${months === r.v ? "bg-primary text-primary-foreground border-primary" : "bg-card border-border"}`}
          >
            {t(`billing.report.${r.k}`)}
          </button>
        ))}
      </div>

      <FinancialStats />

      <Card title={t("billing.report.incomeByMonth")} className="mb-4">
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={incomeData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="month" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} />
              <Tooltip formatter={(v: number) => formatLocaleCurrency(v)} />
              <Bar dataKey="amount" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Card>

      <Card title={t("billing.report.billed")} className="mb-4">
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={billedData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="month" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} />
              <Tooltip formatter={(v: number) => formatLocaleCurrency(v)} />
              <Bar dataKey="amount" fill="hsl(var(--accent))" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card title={t("billing.report.topClients")}>
          <ul className="divide-y divide-border">
            {(data?.income_by_client ?? []).map((c, i) => (
              <li key={i} className="py-2 flex justify-between text-sm">
                <span className="truncate">{c.name}</span>
                <span className="font-medium">{formatLocaleCurrency(Number(c.amount))}</span>
              </li>
            ))}
            {!data?.income_by_client?.length && <li className="text-sm text-muted-foreground py-2">—</li>}
          </ul>
        </Card>
        <Card title={t("billing.report.incomeByCase")}>
          <ul className="divide-y divide-border">
            {(data?.income_by_case ?? []).map((c, i) => (
              <li key={i} className="py-2 flex justify-between text-sm">
                <span className="truncate">{c.case_title}</span>
                <span className="font-medium">{formatLocaleCurrency(Number(c.amount))}</span>
              </li>
            ))}
            {!data?.income_by_case?.length && <li className="text-sm text-muted-foreground py-2">—</li>}
          </ul>
        </Card>
      </div>
    </div>
  );
}
