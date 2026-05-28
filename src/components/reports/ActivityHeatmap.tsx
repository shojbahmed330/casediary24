import { bnDigits } from "@/utils/chartHelpers";

export function ActivityHeatmap({
  data,
  start,
  end,
}: {
  data: Array<{ date: string; count: number }>;
  start: string;
  end: string;
}) {
  const map = new Map(data.map((d) => [d.date, d.count]));
  const max = Math.max(1, ...data.map((d) => d.count));

  const days: { date: string; count: number }[] = [];
  const s = new Date(start);
  const e = new Date(end);
  for (let d = new Date(s); d <= e; d.setDate(d.getDate() + 1)) {
    const key = d.toISOString().slice(0, 10);
    days.push({ date: key, count: map.get(key) ?? 0 });
  }

  // Group into weeks (columns), starting Sunday
  const weeks: ({ date: string; count: number } | null)[][] = [];
  let current: ({ date: string; count: number } | null)[] = Array(new Date(start).getDay()).fill(null);
  for (const day of days) {
    current.push(day);
    if (current.length === 7) {
      weeks.push(current);
      current = [];
    }
  }
  if (current.length) {
    while (current.length < 7) current.push(null);
    weeks.push(current);
  }

  const shade = (c: number) => {
    if (!c) return "bg-muted/40";
    const r = c / max;
    if (r > 0.75) return "bg-primary";
    if (r > 0.5) return "bg-primary/70";
    if (r > 0.25) return "bg-primary/45";
    return "bg-primary/25";
  };

  return (
    <div className="overflow-x-auto">
      <div className="flex gap-1 min-w-fit">
        {weeks.map((w, i) => (
          <div key={i} className="flex flex-col gap-1">
            {w.map((d, j) =>
              d ? (
                <div
                  key={j}
                  title={`${d.date}: ${bnDigits(d.count)}`}
                  className={`w-3 h-3 rounded-sm ${shade(d.count)}`}
                />
              ) : (
                <div key={j} className="w-3 h-3" />
              ),
            )}
          </div>
        ))}
      </div>
    </div>
  );
}