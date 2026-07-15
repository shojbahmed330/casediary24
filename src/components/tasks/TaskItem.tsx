import { useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { MoreVertical, Scale, Repeat } from "lucide-react";
import type { TaskRow } from "@/hooks/useTasks";
import { useCompleteTask, useUpdateTask, useDeleteTask } from "@/hooks/useTasks";
import { localeDigits } from "@/utils/bengaliCalendar";
import { formatLocaleDate } from "@/utils/formatLocale";

const PRIORITY_RING: Record<string, string> = {
  urgent: "border-red-500", high: "border-orange-500", normal: "border-primary", low: "border-muted-foreground",
};
const PRIORITY_DOT: Record<string, string> = {
  urgent: "bg-red-500", high: "bg-orange-500", normal: "bg-primary", low: "bg-muted-foreground",
};
// T4: thicker, color-blind-friendly left bar
const PRIORITY_BAR: Record<string, string> = {
  urgent: "bg-red-500",
  high: "bg-orange-500",
  normal: "bg-primary",
  low: "bg-muted-foreground/50",
};

export function TaskItem({
  task, onOpen, selected, onToggleSelect, selectionActive,
}: {
  task: TaskRow;
  onOpen: (id: string) => void;
  selected?: boolean;
  onToggleSelect?: (id: string) => void;
  selectionActive?: boolean;
}) {
  const { t } = useTranslation();
  const complete = useCompleteTask();
  const update = useUpdateTask();
  const del = useDeleteTask();
  const [menu, setMenu] = useState(false);
  const pressTimer = useRef<number | null>(null);

  const done = task.status === "done";
  const today = new Date().toISOString().slice(0, 10);
  const tomorrow = new Date(Date.now() + 86400000).toISOString().slice(0, 10);

  let dueLabel: { text: string; cls: string } | null = null;
  if (!task.due_date) dueLabel = { text: t("tasks.noDueDate"), cls: "text-muted-foreground" };
  else if (task.due_date < today) {
    const days = Math.floor((Date.parse(today) - Date.parse(task.due_date)) / 86400000);
    dueLabel = { text: t("tasks.time.daysOverdue", { count: days }), cls: "text-red-600 font-semibold" };
  } else if (task.due_date === today) dueLabel = { text: t("tasks.time.today"), cls: "text-amber-600" };
  else if (task.due_date === tomorrow) dueLabel = { text: t("tasks.time.tomorrow"), cls: "text-blue-600" };
  else dueLabel = { text: formatLocaleDate(task.due_date, { day: "numeric", month: "short" }), cls: "text-muted-foreground" };

  const toggleComplete = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (done) update.mutate({ id: task.id, patch: { status: "todo" } });
    else complete.mutate(task.id);
  };

  const startLongPress = () => {
    if (!onToggleSelect) return;
    pressTimer.current = window.setTimeout(() => onToggleSelect(task.id), 500);
  };
  const cancelLongPress = () => {
    if (pressTimer.current) { window.clearTimeout(pressTimer.current); pressTimer.current = null; }
  };

  const handleClick = () => {
    if (selectionActive && onToggleSelect) onToggleSelect(task.id);
    else onOpen(task.id);
  };

  return (
    <div
      className={`relative flex items-start gap-3 rounded-xl border ${selected ? "border-primary bg-primary/5" : "border-border bg-card"} min-h-[64px] pl-4 pr-3 py-3 hover:shadow-sm transition cursor-pointer overflow-hidden ${done ? "opacity-60" : ""}`}
      onClick={handleClick}
      onPointerDown={startLongPress}
      onPointerUp={cancelLongPress}
      onPointerLeave={cancelLongPress}
      onContextMenu={(e) => { if (onToggleSelect) { e.preventDefault(); onToggleSelect(task.id); } }}
    >
      {/* T4: 6px priority bar with urgent corner ribbon */}
      <span className={`absolute left-0 top-0 bottom-0 w-1.5 ${PRIORITY_BAR[task.priority]}`} aria-hidden />
      {task.priority === "urgent" && (
        <span className="absolute top-0 right-0 w-0 h-0 border-t-[22px] border-l-[22px] border-t-red-500 border-l-transparent" aria-hidden />
      )}
      <button
        type="button"
        onClick={toggleComplete}
        className={`mt-0.5 h-6 w-6 rounded-full border-2 flex-shrink-0 flex items-center justify-center transition ${PRIORITY_RING[task.priority]} ${done ? "bg-primary border-primary" : "bg-card"}`}
        aria-label={t("tasks.actions.complete")}
      >
        {done && <svg className="h-3.5 w-3.5 text-primary-foreground" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M16.7 5.3a1 1 0 010 1.4l-8 8a1 1 0 01-1.4 0l-4-4a1 1 0 011.4-1.4L8 12.6l7.3-7.3a1 1 0 011.4 0z" /></svg>}
      </button>

      <div className="flex-1 min-w-0 space-y-1">
        <p className={`text-[15px] font-semibold leading-snug ${done ? "line-through text-muted-foreground" : "text-foreground"}`}>
          {task.title}
        </p>

        <div className="flex items-center gap-2 text-[11px] flex-wrap">
          <span className={`inline-flex items-center gap-1 ${PRIORITY_DOT[task.priority] === "bg-primary" ? "text-primary" : ""}`}>
            <span className={`h-2 w-2 rounded-full ${PRIORITY_DOT[task.priority]}`} />
            {t(`tasks.priority.${task.priority}`)}
          </span>
          {task.category && (
            <span className="rounded-full bg-secondary px-2 py-0.5 text-muted-foreground">
              {t(`tasks.category.${task.category.replace(/_([a-z])/g, (_m, c) => c.toUpperCase())}`, { defaultValue: task.category })}
            </span>
          )}
          {task.is_recurring && <Repeat className="h-3 w-3 text-primary" />}
        </div>

        {task.case && (
          <Link
            to="/cases/$caseId"
            params={{ caseId: task.case.id }}
            onClick={(e) => e.stopPropagation()}
            className="inline-flex items-center gap-1 text-[12px] text-accent-foreground"
          >
            <Scale className="h-3 w-3" /> {task.case.case_title}
          </Link>
        )}

        <div className="flex items-center justify-between text-[12px]">
          <span className="text-muted-foreground truncate">
            {task.assignee ? task.assignee.full_name : t("tasks.unassigned")}
          </span>
          <span className={dueLabel.cls}>{dueLabel.text}</span>
        </div>

        {typeof task.subtasks_count === "number" && task.subtasks_count > 0 && (
          <div className="space-y-0.5">
            <div className="h-1 bg-secondary rounded-full overflow-hidden">
              <div className="h-full bg-primary" style={{ width: `${((task.subtasks_done ?? 0) / task.subtasks_count) * 100}%` }} />
            </div>
            <p className="text-[10px] text-muted-foreground">
              {t("tasks.subtasks.progress", { done: localeDigits(task.subtasks_done ?? 0), total: localeDigits(task.subtasks_count) })}
            </p>
          </div>
        )}
      </div>

      <div className="relative" onClick={(e) => e.stopPropagation()}>
        <button onClick={() => setMenu((m) => !m)} className="min-h-11 min-w-11 inline-flex items-center justify-center rounded-lg hover:bg-secondary" aria-label="menu">
          <MoreVertical className="h-4 w-4 text-muted-foreground" />
        </button>
        {menu && (
          <>
            <div className="fixed inset-0 z-30" onClick={() => setMenu(false)} />
            <div className="absolute right-0 top-8 z-40 w-44 rounded-xl border border-border bg-card shadow-lg py-1 text-sm">
              <button onClick={() => { setMenu(false); onOpen(task.id); }} className="w-full text-left px-3 py-2 hover:bg-secondary">
                {t("tasks.actions.edit")}
              </button>
              <button
                onClick={() => { setMenu(false); del.mutate(task.id); }}
                className="w-full text-left px-3 py-2 hover:bg-secondary text-red-600"
              >
                {t("tasks.actions.delete")}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
