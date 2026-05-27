import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { Plus, Search } from "lucide-react";
import i18n from "@/i18n";
import { PageHeader } from "@/components/cd/PageHeader";
import { EmptyState } from "@/components/cd/EmptyState";
import { Button } from "@/components/cd/Button";
import { TaskItem } from "@/components/tasks/TaskItem";
import { TaskKanban } from "@/components/tasks/TaskKanban";
import { TaskTimeline } from "@/components/tasks/TaskTimeline";
import { TaskBatchBar } from "@/components/tasks/TaskBatchBar";
import { AddTaskSheet } from "@/components/tasks/AddTaskSheet";
import { TaskDetailSheet } from "@/components/tasks/TaskDetailSheet";
import {
  useTasksList, useTaskKanban, useTaskBoardSummary, useTaskDetail, type TaskFilter,
} from "@/hooks/useTasks";
import { localeDigits } from "@/utils/bengaliCalendar";

export const Route = createFileRoute("/_authenticated/tasks")({
  head: () => ({ meta: [{ title: i18n.t("tasks.page.metaTitle") }] }),
  component: TasksPage,
});

type View = "list" | "kanban" | "timeline";

function TasksPage() {
  const { t } = useTranslation();
  const [view, setView] = useState<View>("list");
  const [filter, setFilter] = useState<TaskFilter>({ scope: "all" });
  const [search, setSearch] = useState("");
  const [addOpen, setAddOpen] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [openId, setOpenId] = useState<string | null>(null);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  const toggleSelect = (id: string) =>
    setSelectedIds((s) => s.includes(id) ? s.filter((x) => x !== id) : [...s, id]);
  const selectionActive = selectedIds.length > 0;

  const effective = { ...filter, search };
  const list = useTasksList(effective);
  const kanban = useTaskKanban(effective);
  const { data: summary } = useTaskBoardSummary();
  const { data: editing } = useTaskDetail(editId ?? undefined);

  const groups = list.data?.byGroup;
  const groupKeys: Array<keyof NonNullable<typeof groups>> = ["overdue", "today", "tomorrow", "thisWeek", "later", "noDueDate"];
  const groupColors: Record<string, string> = {
    overdue: "text-red-600", today: "text-amber-600", tomorrow: "text-blue-600",
    thisWeek: "text-primary", later: "text-muted-foreground", noDueDate: "text-muted-foreground",
  };

  const isEmpty = list.data?.rows.length === 0;

  return (
    <div className="space-y-4">
      <PageHeader
        title={t("tasks.page.title")}
        subtitle={t("tasks.page.subtitle")}
        action={<Button size="sm" onClick={() => { setEditId(null); setAddOpen(true); }}><Plus className="h-4 w-4" /></Button>}
      />

      {/* Stats strip */}
      <div className="flex gap-2 overflow-x-auto -mx-4 px-4 pb-1">
        <StatCard color="bg-primary/10 text-primary" value={summary?.todo ?? 0} label={t("tasks.status.todo")} onClick={() => setFilter({ scope: "all" })} />
        <StatCard color="bg-amber-100 text-amber-700" value={summary?.in_progress ?? 0} label={t("tasks.status.inProgress")} />
        <StatCard color={summary && summary.due_today > 0 ? "bg-red-100 text-red-700" : "bg-secondary text-muted-foreground"} value={summary?.due_today ?? 0} label={t("tasks.stats.dueToday")} onClick={() => setFilter({ scope: "dueToday" })} />
        <StatCard color="bg-emerald-100 text-emerald-700" value={summary?.done_today ?? 0} label={t("tasks.stats.doneToday")} />
      </div>

      {/* Search */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <input
          value={search} onChange={(e) => setSearch(e.target.value)}
          placeholder={t("tasks.search.placeholder")}
          className="w-full h-11 pl-9 pr-3 rounded-xl border border-border bg-card text-sm"
        />
      </div>

      {/* Filter chips */}
      <div className="flex gap-2 overflow-x-auto -mx-4 px-4 pb-1">
        {(["all", "myTasks", "assignedByMe", "overdue", "dueToday", "dueTomorrow", "noDueDate"] as const).map((s) => {
          const active = filter.scope === (s === "all" ? "all" : s);
          return (
            <button key={s} onClick={() => setFilter({ scope: s as any })}
              className={`shrink-0 px-3 h-8 rounded-full text-xs border ${active ? "bg-primary text-primary-foreground border-primary" : "bg-card border-border text-muted-foreground"}`}>
              {t(s === "all" ? "tasks.filter.all" : `tasks.filter.${s}`)}
            </button>
          );
        })}
      </div>

      {/* View toggle */}
      <div className="flex items-center gap-1 rounded-full bg-secondary p-1">
        {(["list", "kanban", "timeline"] as View[]).map((v) => (
          <button key={v} onClick={() => setView(v)}
            className={`flex-1 h-9 text-sm rounded-full transition ${view === v ? "bg-card shadow-sm font-semibold" : "text-muted-foreground"}`}>
            {t(`tasks.views.${v}`)}
          </button>
        ))}
      </div>

      {/* Body */}
      {list.isLoading ? (
        <p className="text-center text-sm text-muted-foreground">{t("common.loading")}</p>
      ) : isEmpty ? (
        <EmptyState icon={null} title={t("tasks.empty.title")} description={t("tasks.empty.subtitle")} />
      ) : view === "kanban" ? (
        <TaskKanban board={kanban.board} onOpen={setOpenId} />
      ) : view === "timeline" ? (
        <TaskTimeline rows={list.data?.rows ?? []} onOpen={setOpenId} />
      ) : (
        <div className="space-y-4">
          {groupKeys.map((g) => {
            const items = groups?.[g] ?? [];
            if (items.length === 0) return null;
            return (
              <section key={g}>
                <div className="flex items-center justify-between mb-2">
                  <h3 className={`text-sm font-bold ${groupColors[g]}`}>{t(`tasks.groups.${g}`)}</h3>
                  <span className="text-xs text-muted-foreground">{localeDigits(items.length)}</span>
                </div>
                <div className="space-y-2">
                  {items.map((task) => (
                    <TaskItem
                      key={task.id} task={task} onOpen={setOpenId}
                      selected={selectedIds.includes(task.id)}
                      onToggleSelect={toggleSelect}
                      selectionActive={selectionActive}
                    />
                  ))}
                </div>
              </section>
            );
          })}
        </div>
      )}

      <AddTaskSheet open={addOpen} onOpenChange={(b) => { setAddOpen(b); if (!b) setEditId(null); }} existing={editing ?? null} />
      <TaskDetailSheet
        taskId={openId} open={!!openId}
        onOpenChange={(b) => { if (!b) setOpenId(null); }}
        onEdit={(id) => { setOpenId(null); setEditId(id); setAddOpen(true); }}
      />
      <TaskBatchBar selectedIds={selectedIds} onClear={() => setSelectedIds([])} />
    </div>
  );
}

function StatCard({ color, value, label, onClick }: { color: string; value: number; label: string; onClick?: () => void }) {
  return (
    <button onClick={onClick} className={`shrink-0 rounded-2xl px-4 py-3 text-left ${color}`}>
      <p className="text-xl font-bold leading-none">{localeDigits(value)}</p>
      <p className="text-[11px] mt-1 whitespace-nowrap">{label}</p>
    </button>
  );
}
