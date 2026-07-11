import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { Plus, Search, WifiOff, ListChecks, List, LayoutGrid, GitBranch } from "lucide-react";
import i18n from "@/i18n";
import { PageHeader } from "@/components/cd/PageHeader";
import { Button } from "@/components/cd/Button";
import { FirstRunTip } from "@/components/cd/FirstRunTip";
import { TaskItem } from "@/components/tasks/TaskItem";
import { TaskKanban } from "@/components/tasks/TaskKanban";
import { TaskTimeline } from "@/components/tasks/TaskTimeline";
import { TaskBatchBar } from "@/components/tasks/TaskBatchBar";
import { AddTaskSheet } from "@/components/tasks/AddTaskSheet";
import { TaskDetailSheet } from "@/components/tasks/TaskDetailSheet";
import { TasksFilterSheet } from "@/components/tasks/TasksFilterSheet";
import {
  useTasksList, useTaskKanban, useTaskBoardSummary, useTaskDetail, type TaskFilter,
} from "@/hooks/useTasks";
import { localeDigits } from "@/utils/bengaliCalendar";
import { useOnlineStatus } from "@/hooks/useOnlineStatus";

export const Route = createFileRoute("/_authenticated/tasks")({
  head: () => ({ meta: [{ title: i18n.t("tasks.page.metaTitle") }] }),
  component: TasksPage,
});

type View = "list" | "kanban" | "timeline";

function TasksPage() {
  const { t } = useTranslation();
  const { isOnline } = useOnlineStatus();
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
    overdue: "text-red-600 dark:text-red-400",
    today: "text-amber-700 dark:text-amber-300",
    tomorrow: "text-blue-600 dark:text-blue-400",
    thisWeek: "text-primary",
    later: "text-muted-foreground",
    noDueDate: "text-muted-foreground",
  };

  const isEmpty = list.data?.rows.length === 0;

  return (
    <div className="space-y-4 pb-28">
      <PageHeader
        title={t("tasks.page.title")}
        subtitle={t("tasks.page.subtitle")}
        action={<Button size="sm" onClick={() => { setEditId(null); setAddOpen(true); }}><Plus className="h-4 w-4" /></Button>}
      />

      {/* T9: offline cached banner */}
      {!isOnline && (
        <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-amber-500/10 border border-amber-500/30 text-amber-700 dark:text-amber-300 text-xs">
          <WifiOff className="h-3.5 w-3.5 shrink-0" />
          <span className="flex-1">{t("clients.offlineCached", { defaultValue: "You're offline — showing cached data." })}</span>
          {list.dataUpdatedAt ? (
            <span className="opacity-70 tabular-nums">
              {new Date(list.dataUpdatedAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
            </span>
          ) : null}
        </div>
      )}

      <FirstRunTip
        id="tasks-intro-v1"
        title={t("coach.tasks.title", { defaultValue: "Delegate work with tasks" })}
        body={t("coach.tasks.body", { defaultValue: "Create tasks for yourself or teammates — who, what, and by when, all tracked here." })}
      />

      {/* T1: tokenized 2x2 bento stats with tap-to-filter drilldowns */}
      <div className="grid grid-cols-2 gap-2">
        <StatBox tone="primary" value={summary?.todo ?? 0} label={t("tasks.status.todo")} onClick={() => setFilter({ scope: "all" })} active={filter.scope === "all"} />
        <StatBox tone="warning" value={summary?.in_progress ?? 0} label={t("tasks.status.inProgress")} />
        <StatBox tone="danger" value={summary?.due_today ?? 0} label={t("tasks.stats.dueToday")} pulse={(summary?.due_today ?? 0) > 0} onClick={() => setFilter({ scope: "dueToday" })} active={filter.scope === "dueToday"} />
        <StatBox tone="success" value={summary?.done_today ?? 0} label={t("tasks.stats.doneToday")} />
      </div>

      {/* T3: sticky search + T2: filter sheet */}
      <div className="sticky top-0 z-20 -mx-4 px-4 pt-2 pb-2 bg-background/95 backdrop-blur-sm border-b border-border/40">
        <div className="flex items-center gap-2">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <input
              value={search} onChange={(e) => setSearch(e.target.value)}
              placeholder={t("tasks.search.placeholder")}
              className="w-full h-10 pl-9 pr-3 rounded-full border border-border bg-card text-sm"
            />
          </div>
          <TasksFilterSheet
            scope={(filter.scope ?? "all") as any}
            onScope={(s) => setFilter({ scope: s as any })}
          />
        </div>

        {/* T2: only 3 quick chips remain inline */}
        <div className="flex gap-2 overflow-x-auto mt-2 -mx-4 px-4 pb-0.5">
          {(["all", "mine", "overdue"] as const).map((s) => {
            const active = filter.scope === s;
            return (
              <button key={s} onClick={() => setFilter({ scope: s as any })}
                className={`shrink-0 px-3 h-8 rounded-full text-xs font-medium border transition ${active ? "bg-primary text-primary-foreground border-primary" : "bg-card border-border text-muted-foreground"}`}>
                {t(s === "mine" ? "tasks.filter.myTasks" : `tasks.filter.${s}`)}
              </button>
            );
          })}
        </div>
      </div>

      {/* TL1: list is default; kanban/timeline become compact icon-only options. */}
      <div className="flex items-center justify-end">
        <div className="inline-flex border border-border rounded-full overflow-hidden bg-card">
          {([
            ["list", List] as const,
            ["kanban", LayoutGrid] as const,
            ["timeline", GitBranch] as const,
          ]).map(([v, Icon]) => (
            <button
              key={v}
              onClick={() => setView(v as View)}
              aria-label={t(`tasks.views.${v}`)}
              aria-pressed={view === v}
              className={`h-11 w-11 inline-flex items-center justify-center transition active:scale-95 ${view === v ? "bg-primary text-primary-foreground" : "text-muted-foreground"}`}
            >
              <Icon className="h-4 w-4" />
            </button>
          ))}
        </div>
      </div>

      {/* Body */}
      {list.isLoading ? (
        <p className="text-center text-sm text-muted-foreground">{t("common.loading")}</p>
      ) : isEmpty ? (
        <TasksEmpty onAdd={() => { setEditId(null); setAddOpen(true); }} />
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
                <div className="sticky top-[120px] z-10 flex items-center justify-between mb-2 py-1 -mx-4 px-4 bg-background/95 backdrop-blur-sm">
                  <h3 className={`text-sm font-bold ${groupColors[g]}`}>{t(`tasks.groups.${g}`)}</h3>
                  <span className="text-xs text-muted-foreground tabular-nums">{localeDigits(items.length)}</span>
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

type Tone = "primary" | "warning" | "danger" | "success" | "muted";
const TONE: Record<Tone, { bg: string; text: string; ring: string; pulse: string }> = {
  primary: { bg: "bg-primary/10", text: "text-primary", ring: "ring-primary/40", pulse: "bg-primary/40" },
  warning: { bg: "bg-amber-500/10 dark:bg-amber-500/15", text: "text-amber-700 dark:text-amber-300", ring: "ring-amber-500/40", pulse: "bg-amber-500/40" },
  danger:  { bg: "bg-red-500/10 dark:bg-red-500/15", text: "text-red-600 dark:text-red-400", ring: "ring-red-500/40", pulse: "bg-red-500/40" },
  success: { bg: "bg-emerald-500/10 dark:bg-emerald-500/15", text: "text-emerald-700 dark:text-emerald-400", ring: "ring-emerald-500/40", pulse: "bg-emerald-500/40" },
  muted:   { bg: "bg-secondary", text: "text-muted-foreground", ring: "ring-border", pulse: "bg-muted-foreground/30" },
};
function StatBox({ value, label, tone = "primary", onClick, active, pulse }: {
  value: number; label: string; tone?: Tone; onClick?: () => void; active?: boolean; pulse?: boolean;
}) {
  const c = TONE[tone];
  return (
    <button
      onClick={onClick}
      disabled={!onClick}
      className={`relative rounded-2xl px-4 py-3 text-left transition ${c.bg} ${c.text} ${active ? `ring-2 ${c.ring}` : ""} ${onClick ? "active:scale-[0.98] hover:brightness-105" : "cursor-default"}`}
    >
      {pulse && (
        <span className={`absolute top-2 right-2 h-2 w-2 rounded-full ${c.pulse} animate-pulse`} />
      )}
      <p className="text-2xl font-bold leading-none tabular-nums">{localeDigits(value)}</p>
      <p className="text-[11px] mt-1 whitespace-nowrap opacity-90">{label}</p>
    </button>
  );
}

function TasksEmpty({ onAdd }: { onAdd: () => void }) {
  const { t } = useTranslation();
  return (
    <div className="flex flex-col items-center justify-center text-center py-16 px-4">
      <div className="relative w-28 h-28 mb-5">
        <div className="absolute inset-0 rounded-full bg-gradient-to-br from-primary/15 via-primary/5 to-transparent" />
        <div className="absolute inset-3 rounded-full bg-card border border-border flex items-center justify-center">
          <ListChecks className="h-12 w-12 text-primary" />
        </div>
      </div>
      <h3 className="text-lg font-semibold text-foreground">{t("tasks.empty.title")}</h3>
      <p className="text-sm text-muted-foreground mt-2 max-w-sm">{t("tasks.empty.subtitle")}</p>
      <Button className="mt-5" onClick={onAdd}>
        <Plus className="h-4 w-4 mr-1" />
        {t("tasks.actions.addTask")}
      </Button>
    </div>
  );
}
