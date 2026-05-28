import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Calendar, X } from "lucide-react";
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
  customRange,
  onCustomChange,
}: {
  value: RangePreset;
  onChange: (v: RangePreset) => void;
  customRange?: { start: string; end: string };
  onCustomChange?: (r: { start: string; end: string }) => void;
}) {
  const { t } = useTranslation();
  const [customOpen, setCustomOpen] = useState(false);
  const [s, setS] = useState(customRange?.start ?? "");
  const [e, setE] = useState(customRange?.end ?? "");

  return (
    <>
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
        {onCustomChange && (
          <button
            onClick={() => setCustomOpen(true)}
            className={`shrink-0 h-11 px-4 rounded-full text-xs font-medium border transition inline-flex items-center gap-1.5 ${
              value === "custom"
                ? "bg-primary text-primary-foreground border-primary shadow-sm"
                : "bg-card border-border text-foreground hover:bg-muted"
            }`}
          >
            <Calendar className="w-3.5 h-3.5" />
            {t("reports.range.custom")}
          </button>
        )}
      </div>

      {customOpen && onCustomChange && (
        <div className="fixed inset-0 z-50 flex items-end md:items-center justify-center">
          <div className="absolute inset-0 bg-black/40" onClick={() => setCustomOpen(false)} />
          <div className="relative bg-card w-full md:max-w-sm rounded-t-2xl md:rounded-2xl p-5 shadow-xl">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold">{t("reports.range.customRange")}</h3>
              <button onClick={() => setCustomOpen(false)} className="w-9 h-9 -m-2 flex items-center justify-center text-text-secondary"><X className="w-5 h-5" /></button>
            </div>
            <div className="space-y-3">
              <label className="block">
                <span className="text-xs text-text-secondary mb-1 block">{t("reports.range.startDate")}</span>
                <input type="date" value={s} onChange={(ev) => setS(ev.target.value)}
                  className="w-full h-11 px-3 rounded-lg border border-border bg-background text-sm" />
              </label>
              <label className="block">
                <span className="text-xs text-text-secondary mb-1 block">{t("reports.range.endDate")}</span>
                <input type="date" value={e} onChange={(ev) => setE(ev.target.value)}
                  className="w-full h-11 px-3 rounded-lg border border-border bg-background text-sm" />
              </label>
              <button
                disabled={!s || !e || s > e}
                onClick={() => {
                  onCustomChange({ start: s, end: e });
                  onChange("custom");
                  setCustomOpen(false);
                }}
                className="w-full h-11 rounded-full bg-primary text-primary-foreground text-sm font-medium disabled:opacity-50"
              >
                {t("reports.range.apply")}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}