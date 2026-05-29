import { formatLocaleNumber } from "@/utils/formatLocale";

export function UsageMeter({
  label,
  used,
  max,
  format = "count",
  unit,
}: {
  label: string;
  used: number;
  max: number;
  format?: "count" | "bytes";
  unit?: string;
}) {
  const pct = Math.min(100, max > 0 ? Math.round((used / max) * 100) : 0);
  const color = pct >= 90 ? "bg-red-500" : pct >= 70 ? "bg-amber-500" : "bg-emerald-500";
  const fmt = (n: number) =>
    format === "bytes" ? `${(n / 1024 / 1024 / 1024).toFixed(2)} GB` : formatLocaleNumber(n);
  const maxFmt = format === "bytes" ? `${max} GB` : formatLocaleNumber(max);

  return (
    <div>
      <div className="flex items-baseline justify-between mb-1.5">
        <span className="text-xs font-medium text-foreground">{label}</span>
        <span className="text-xs tabular-nums text-text-secondary">
          <b className="text-foreground">{fmt(used)}</b> / {maxFmt} {unit ?? ""}
        </span>
      </div>
      <div className="h-2 rounded-full bg-muted overflow-hidden">
        <div className={`h-full ${color} transition-all`} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}