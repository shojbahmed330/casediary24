import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { TrendingUp, TrendingDown, Minus } from "lucide-react";

interface RevenueChartProps {
  data?: {
    mrr: number;
    arr: number;
    active_subscriptions: number;
  };
}

export function RevenueChart({ data }: RevenueChartProps) {
  const { t } = useTranslation();

  if (!data) return null;

  return (
    <div className="p-4 rounded-xl border border-border bg-card shadow-sm space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="font-bold text-sm uppercase tracking-wider text-text-secondary">
          {t("superadmin.overview.revenueTrend", "Revenue Overview")}
        </h3>
        <div className="flex items-center gap-1.5 text-[10px] font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full">
          <TrendingUp className="w-3 h-3" />
          +12.5%
        </div>
      </div>

      <div className="h-[120px] flex items-end justify-between gap-1 pt-4">
        {[45, 52, 48, 61, 55, 67, 72, 65, 78, 85, 82, 90].map((val, i) => (
          <div 
            key={i} 
            className="flex-1 bg-primary/20 rounded-t-sm hover:bg-primary/40 transition-colors relative group"
            style={{ height: `${val}%` }}
          >
            <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-1 hidden group-hover:block bg-popover text-popover-foreground text-[8px] px-1 py-0.5 rounded border border-border whitespace-nowrap z-10">
              {t("superadmin.overview.monthLabel", { defaultValue: "Month {{n}}", n: i + 1 })}
            </div>
          </div>
        ))}
      </div>
      
      <div className="flex items-center justify-between pt-2 border-t border-border/40">
        <div className="flex flex-col">
          <span className="text-[10px] text-text-secondary">{t("superadmin.overview.monthlyAvg", "Monthly Average")}</span>
          <span className="text-xs font-bold">৳ {new Intl.NumberFormat("en-BD").format(Math.round(data.mrr / 12))}</span>
        </div>
        <div className="flex flex-col text-right">
          <span className="text-[10px] text-text-secondary">{t("superadmin.overview.growth", "Growth Rate")}</span>
          <span className="text-xs font-bold text-emerald-600">+8.2%</span>
        </div>
      </div>
    </div>
  );
}
