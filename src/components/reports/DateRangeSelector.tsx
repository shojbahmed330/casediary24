import { useTranslation } from "react-i18next";
import type { RangePreset } from "@/utils/chartHelpers";

const PRESETS: { key: RangePreset; tk: string }[] = [
  { key: "thisMonth", tk: "reports.range.thisMonth" },
  { key: "lastMonth", tk: "reports.range.lastMonth" },
  { key: "last3Months", tk: "reports.range.last3Months" },
  { key: "last6Months", tk: "reports.range.last6Months" },
  { key: "thisYear", tk: "reports.range.thisYear" },
];

export function DateRangeSelector({
  value,
  onChange,
}: {
  value: RangePreset;
  onChange: (v: RangePreset) => void;
}) {
  const { t } = useTranslation();
  return (
    <div className="flex gap-2 overflow-x-auto pb-1 -mx-1 px-1">
      {PRESETS.map((p) => {
        const active = value === p.key;
        return (
          <button
            key={p.key}
            onClick={() => onChange(p.key)}
            className={`shrink-0 h-11 px-4 rounded-full text-xs font-medium border transition ${
              active
                ? "bg-primary text-primary-foreground border-primary shadow-sm"
                : "bg-card border-border text-foreground hover:bg-muted"
            }`}
          >
            {t(p.tk)}
          </button>
        );
      })}
    </div>
  );
}