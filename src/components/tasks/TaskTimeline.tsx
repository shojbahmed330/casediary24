import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { ChevronLeft, ChevronRight } from "lucide-react";
import type { TaskRow } from "@/hooks/useTasks";
import { useUpdateTask } from "@/hooks/useTasks";
import { Avatar } from "@/components/cd/Avatar";
import { addDays, toISODate } from "@/utils/bengaliCalendar";
import { formatLocaleDate } from "@/utils/formatLocale";

function startOfWeek(d: Date) {
  const x = new Date(d);
  const day = x.getDay(); // 0..6 (Sun..Sat)
  x.setDate(x.getDate() - day);
  x.setHours(0, 0, 0, 0);
  return x;
}

const PRIORITY_BG: Record<string, string> = {
  urgent: "bg-red-500", high: "bg-orange-500", normal: "bg-primary", low: "bg-muted-foreground",
};

export function TaskTimeline({ rows, onOpen }: { rows: TaskRow[]; onOpen: (id: string) => void }) {
  const { t } = useTranslation();
  const update = useUpdateTask();
  const [weekStart, setWeekStart] = useState(() => startOfWeek(new Date()));

  const days = useMemo(() => Array.from({ length: 7 }, (_, i) => addDays(weekStart, i)), [weekStart]);
  const dayKeys = days.map(toISODate);

  // Group rows by assignee
  const groups = useMemo(() => {
    const map = new Map<string, { name: string; avatar: string | null; rows: TaskRow[] }>();
    for (const r of rows) {
      const k = r.assignee?.id ?? "__unassigned__";
      const name = r.assignee?.full_name ?? t("tasks.unassigned");
      const avatar = r.assignee?.avatar_url ?? null;
      if (!map.has(k)) map.set(k, { name, avatar, rows: [] });
      map.get(k)!.rows.push(r);
    }
    return Array.from(map.entries());
  }, [rows, t]);

  const onDrop = (e: React.DragEvent, dayISO: string) => {
    e.preventDefault();
    const id = e.dataTransfer.getData("text/task-id");
    if (id) update.mutate({ id, patch: { due_date: dayISO } });
  };

  const weekEnd = addDays(weekStart, 6);

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <button onClick={() => setWeekStart((d) => addDays(d, -7))} className="p-2 rounded-lg hover:bg-secondary"><ChevronLeft className="h-4 w-4" /></button>
        <p className="text-sm font-semibold">
          {formatLocaleDate(weekStart, { day: "numeric", month: "short" })} — {formatLocaleDate(weekEnd, { day: "numeric", month: "short" })}
        </p>
        <button onClick={() => setWeekStart((d) => addDays(d, 7))} className="p-2 rounded-lg hover:bg-secondary"><ChevronRight className="h-4 w-4" /></button>
      </div>

      <div className="overflow-x-auto -mx-4 px-4">
        <div className="min-w-[700px]">
          {/* Day header */}
          <div className="grid grid-cols-[140px_repeat(7,minmax(80px,1fr))] gap-1 mb-2">
            <div />
            {days.map((d) => (
              <div key={toISODate(d)} className="text-center text-[11px] text-muted-foreground">
                <div className="font-semibold">{formatLocaleDate(d, { weekday: "short" })}</div>
                <div>{formatLocaleDate(d, { day: "numeric", month: "short" })}</div>
              </div>
            ))}
          </div>

          {/* Rows */}
          {groups.length === 0 ? (
            <p className="text-center text-sm text-muted-foreground py-8">{t("tasks.timeline.noTasks")}</p>
          ) : groups.map(([key, g]) => (
            <div key={key} className="grid grid-cols-[140px_repeat(7,minmax(80px,1fr))] gap-1 mb-2">
              <div className="flex items-center gap-2 text-xs">
                <Avatar name={g.name} src={g.avatar ?? undefined} size="sm" />
                <span className="truncate">{g.name}</span>
              </div>
              {dayKeys.map((dk) => {
                const dayTasks = g.rows.filter((r) => r.due_date === dk);
                return (
                  <div key={dk}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={(e) => onDrop(e, dk)}
                    className="min-h-[64px] rounded-lg border border-dashed border-border bg-card p-1 space-y-1">
                    {dayTasks.map((t2) => (
                      <button key={t2.id} onClick={() => onOpen(t2.id)}
                        draggable
                        onDragStart={(e) => e.dataTransfer.setData("text/task-id", t2.id)}
                        className="block w-full text-left text-[10px] leading-tight rounded-md bg-secondary px-1.5 py-1 hover:bg-muted">
                        <span className={`inline-block h-1.5 w-1.5 rounded-full mr-1 ${PRIORITY_BG[t2.priority] ?? "bg-gray-400"}`} />
                        <span className="truncate inline-block max-w-[90%] align-middle">{t2.title}</span>
                      </button>
                    ))}
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}