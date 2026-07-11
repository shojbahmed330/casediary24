import { useTranslation } from "react-i18next";
import { TrendingUp, AlertCircle, CheckCircle2, Receipt, ChevronDown } from "lucide-react";
import { useFinancialSummary } from "@/hooks/useBilling";
import { formatLocaleCurrency } from "@/utils/formatLocale";

function Sk() {
  return <div className="animate-pulse bg-muted rounded-xl h-24" />;
}

interface Props {
  activeStatus?: string;
  onStatusFilter?: (status: "overdue" | "unpaid" | "thisMonth" | "all") => void;
}

export function FinancialStats({ activeStatus, onStatusFilter }: Props = {}) {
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

  // B3: tokenized, dark-mode safe, tap-to-filter cards
  type Tone = "success" | "danger" | "primary" | "accent";
  const TONE: Record<Tone, { bg: string; icon: string; ring: string }> = {
    success: { bg: "bg-emerald-500/10 dark:bg-emerald-500/15", icon: "text-emerald-700 dark:text-emerald-400", ring: "ring-emerald-500/40" },
    danger:  { bg: "bg-red-500/10 dark:bg-red-500/15",       icon: "text-red-600 dark:text-red-400",         ring: "ring-red-500/40" },
    primary: { bg: "bg-primary/10",                            icon: "text-primary",                            ring: "ring-primary/40" },
    accent:  { bg: "bg-accent/15",                             icon: "text-accent-foreground",                  ring: "ring-accent/50" },
  };

  const cards: Array<{
    tone: Tone;
    icon: React.ReactNode;
    value: string;
    label: string;
    sub?: string;
    pulse?: boolean;
    drill?: "overdue" | "unpaid" | "thisMonth" | "all";
  }> = [
    {
      tone: "success",
      icon: <TrendingUp className="h-4 w-4" />,
      value: formatLocaleCurrency(s.this_month_income ?? 0),
      label: t("billing.stats.monthIncome"),
      drill: "thisMonth",
    },
    {
      tone: s.overdue_count > 0 ? "danger" : "primary",
      icon: <AlertCircle className="h-4 w-4" />,
      value: formatLocaleCurrency(s.total_outstanding ?? 0),
      label: t("billing.stats.totalOutstanding"),
      sub: s.overdue_count > 0
        ? t("billing.stats.overdueCount", { count: s.overdue_count })
        : t("billing.stats.allPaid"),
      pulse: s.overdue_count > 0,
      drill: s.overdue_count > 0 ? "overdue" : "unpaid",
    },
    {
      tone: "primary",
      icon: <CheckCircle2 className="h-4 w-4" />,
      value: `${s.collection_rate ?? 0}%`,
      label: t("billing.report.collectionRate"),
    },
    {
      tone: "accent",
      icon: <Receipt className="h-4 w-4" />,
      value: formatLocaleCurrency(s.total_billed ?? 0),
      label: t("billing.stats.totalBilled"),
    },
  ];

  return (
    <div className="mb-4">
      {/* BL1: only the two decision-driving stats up front; secondary metrics collapse. */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {cards.slice(0, 2).map((c, i) => renderCard(c, i, TONE, activeStatus, onStatusFilter))}
        <div className="hidden lg:contents">
          {cards.slice(2).map((c, i) => renderCard(c, i + 2, TONE, activeStatus, onStatusFilter))}
        </div>
      </div>
      <details className="lg:hidden mt-2 group">
        <summary className="list-none flex items-center justify-center gap-1 py-2 text-xs font-medium text-primary min-h-[44px] cursor-pointer">
          <span>{t("common.showMore", { defaultValue: "আরও দেখুন" })}</span>
          <ChevronDown className="h-4 w-4 transition-transform group-open:rotate-180" />
        </summary>
        <div className="grid grid-cols-2 gap-3 mt-2">
          {cards.slice(2).map((c, i) => renderCard(c, i + 2, TONE, activeStatus, onStatusFilter))}
        </div>
      </details>
    </div>
  );
}

function renderCard(
  c: any,
  i: number,
  TONE: any,
  activeStatus?: string,
  onStatusFilter?: (s: any) => void,
) {
        const tone = TONE[c.tone];
        const interactive = !!c.drill && !!onStatusFilter;
        const active = interactive && activeStatus === c.drill;
        return (
          <button
            key={i}
            type="button"
            disabled={!interactive}
            onClick={() => interactive && onStatusFilter!(c.drill!)}
            className={`relative rounded-xl bg-card border border-border p-3 text-left transition shadow-[var(--shadow-card)] ${interactive ? "active:scale-[0.98] hover:shadow-md" : "cursor-default"} ${active ? `ring-2 ${tone.ring}` : ""}`}
          >
            <div className={`h-9 w-9 rounded-full flex items-center justify-center mb-2 ${tone.bg} ${tone.icon}`}>
              {c.icon}
              {c.pulse && (
                <span className="absolute top-2 right-2 h-2 w-2 rounded-full bg-red-500 animate-pulse" />
              )}
            </div>
            <p className="text-lg font-bold leading-tight tabular-nums">{c.value}</p>
            <p className="text-[11px] text-muted-foreground mt-1">{c.label}</p>
            {c.sub && (
              <p className={`text-[10px] mt-0.5 font-medium ${c.pulse ? "text-red-600 dark:text-red-400" : "text-emerald-700 dark:text-emerald-400"}`}>
                {c.sub}
              </p>
            )}
          </button>
        );
}