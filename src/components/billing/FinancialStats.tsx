import { useTranslation } from "react-i18next";
import { TrendingUp, AlertCircle, CheckCircle2, Receipt } from "lucide-react";
import { useFinancialSummary } from "@/hooks/useBilling";
import { formatLocaleCurrency } from "@/utils/formatLocale";

function Sk() {
  return <div className="animate-pulse bg-muted rounded-xl h-24" />;
}

export function FinancialStats() {
  const { t } = useTranslation();
  const { data, isLoading } = useFinancialSummary(6);

  if (isLoading) {
    return (
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-4">
        {[0, 1, 2, 3].map((i) => <Sk key={i} />)}
      </div>
    );
  }

  const s = data ?? {
    this_month_income: 0,
    total_outstanding: 0,
    overdue_count: 0,
    total_billed: 0,
  } as any;

  const cards = [
    {
      icon: <TrendingUp className="h-4 w-4 text-emerald-600" />,
      bg: "bg-emerald-50",
      value: formatLocaleCurrency(s.this_month_income ?? 0),
      label: t("billing.stats.monthIncome"),
    },
    {
      icon: <AlertCircle className={`h-4 w-4 ${s.overdue_count > 0 ? "text-destructive" : "text-muted-foreground"}`} />,
      bg: s.overdue_count > 0 ? "bg-red-50" : "bg-muted/40",
      value: formatLocaleCurrency(s.total_outstanding ?? 0),
      label: t("billing.stats.totalOutstanding"),
      sub: s.overdue_count > 0
        ? t("billing.stats.overdueCount", { count: s.overdue_count })
        : t("billing.stats.allPaid"),
      alert: s.overdue_count > 0,
    },
    {
      icon: <CheckCircle2 className="h-4 w-4 text-primary" />,
      bg: "bg-primary/10",
      value: `${s.collection_rate ?? 0}%`,
      label: t("billing.report.collectionRate"),
    },
    {
      icon: <Receipt className="h-4 w-4 text-accent" />,
      bg: "bg-accent/10",
      value: formatLocaleCurrency(s.total_billed ?? 0),
      label: t("billing.stats.totalBilled"),
    },
  ];

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-4">
      {cards.map((c, i) => (
        <div key={i} className="rounded-xl bg-card p-3 shadow-[var(--shadow-card)]">
          <div className={`h-9 w-9 rounded-full flex items-center justify-center mb-2 ${c.bg}`}>{c.icon}</div>
          <p className="text-lg font-bold leading-tight">{c.value}</p>
          <p className="text-[11px] text-muted-foreground mt-1">{c.label}</p>
          {c.sub && <p className={`text-[10px] mt-0.5 font-medium ${c.alert ? "text-destructive" : "text-emerald-600"}`}>{c.sub}</p>}
        </div>
      ))}
    </div>
  );
}