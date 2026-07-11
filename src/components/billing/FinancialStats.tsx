import { useTranslation } from "react-i18next";
import { TrendingUp, AlertCircle, CheckCircle2, Receipt } from "lucide-react";
import { useFinancialSummary } from "@/hooks/useBilling";
import { formatLocaleCurrency } from "@/utils/formatLocale";

interface Props {
  activeStatus?: string;
  onStatusFilter?: (status: "overdue" | "unpaid" | "thisMonth" | "all") => void;
}

export function FinancialStats(_props: Props = {}) {
  const { t } = useTranslation();
  const { data, isLoading } = useFinancialSummary(6);

  if (isLoading) {
    return <div className="mb-3 h-11 rounded-xl bg-muted animate-pulse" />;
  }

  const s = data ?? {
    this_month_income: 0,
    total_outstanding: 0,
    overdue_count: 0,
    total_billed: 0,
  } as any;

  const overdue = (s.overdue_count ?? 0) > 0;
  const items = [
    { icon: <TrendingUp className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />, value: formatLocaleCurrency(s.this_month_income ?? 0), label: t("billing.stats.monthIncome") },
    { icon: <AlertCircle className={`h-3.5 w-3.5 ${overdue ? "text-red-600 dark:text-red-400" : "text-muted-foreground"}`} />, value: formatLocaleCurrency(s.total_outstanding ?? 0), label: overdue ? t("billing.stats.overdueCount", { count: s.overdue_count }) : t("billing.stats.totalOutstanding") },
    { icon: <CheckCircle2 className="h-3.5 w-3.5 text-muted-foreground" />, value: `${s.collection_rate ?? 0}%`, label: t("billing.report.collectionRate") },
    { icon: <Receipt className="h-3.5 w-3.5 text-muted-foreground" />, value: formatLocaleCurrency(s.total_billed ?? 0), label: t("billing.stats.totalBilled") },
  ];

  return (
    <div className="mb-3 rounded-xl border border-border bg-card px-3 py-2.5 text-sm flex items-center gap-x-4 gap-y-2 flex-wrap">
      {items.map((it, i) => (
        <div key={i} className="flex items-center gap-1.5">
          {it.icon}
          <span className="font-semibold tabular-nums text-foreground">{it.value}</span>
          <span className="text-xs text-muted-foreground">{it.label}</span>
          {i < items.length - 1 && <span className="text-border hidden sm:inline ml-2">·</span>}
        </div>
      ))}
    </div>
  );
}