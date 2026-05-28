import type { ReactNode } from "react";
import { ArrowDown, ArrowUp, Minus } from "lucide-react";
import type { Comparison } from "@/utils/chartHelpers";

export function KPICard({
  label,
  value,
  icon,
  accent = "primary",
  comparison,
  hint,
}: {
  label: string;
  value: ReactNode;
  icon?: ReactNode;
  accent?: "primary" | "gold" | "success" | "danger" | "muted";
  comparison?: Comparison;
  hint?: string;
}) {
  const accentBg = {
    primary: "bg-primary/10 text-primary",
    gold: "bg-[#C9A84C]/15 text-[#8a6f1f]",
    success: "bg-emerald-100 text-emerald-700",
    danger: "bg-red-100 text-red-700",
    muted: "bg-muted text-foreground/70",
  }[accent];

  return (
    <div className="bg-card rounded-xl shadow-[var(--shadow-card)] p-4 min-h-[100px] flex flex-col gap-2">
      <div className="flex items-start justify-between gap-2">
        <span className="text-xs text-text-secondary leading-tight">{label}</span>
        {icon && (
          <span className={`shrink-0 w-9 h-9 rounded-lg flex items-center justify-center ${accentBg}`}>
            {icon}
          </span>
        )}
      </div>
      <div className="text-[22px] font-semibold text-foreground leading-tight">{value}</div>
      <div className="flex items-center justify-between gap-2 mt-auto">
        {hint && <span className="text-[11px] text-text-secondary">{hint}</span>}
        {comparison && comparison.direction !== "flat" && (
          <span
            className={`inline-flex items-center gap-0.5 text-[11px] font-medium ${
              comparison.direction === "up" ? "text-emerald-600" : "text-red-600"
            }`}
          >
            {comparison.direction === "up" ? (
              <ArrowUp className="w-3 h-3" />
            ) : comparison.direction === "down" ? (
              <ArrowDown className="w-3 h-3" />
            ) : (
              <Minus className="w-3 h-3" />
            )}
            {comparison.formatted}
          </span>
        )}
      </div>
    </div>
  );
}