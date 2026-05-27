import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Plus, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/cd/Button";
import { EmptyState } from "@/components/cd/EmptyState";
import { LoadingSpinner } from "@/components/cd/LoadingSpinner";
import { TaskItem } from "@/components/tasks/TaskItem";
import { AddTaskSheet } from "@/components/tasks/AddTaskSheet";
import { TaskDetailSheet } from "@/components/tasks/TaskDetailSheet";
import { useTasksList, useTaskDetail } from "@/hooks/useTasks";
import { localeDigits } from "@/utils/bengaliCalendar";

export function CaseTasksTab({ caseId }: { caseId: string }) {
  const { t } = useTranslation();
  const list = useTasksList({ caseId });
  const [addOpen, setAddOpen] = useState(false);
  const [openId, setOpenId] = useState<string | null>(null);
  const [editId, setEditId] = useState<string | null>(null);
  const { data: editing } = useTaskDetail(editId ?? undefined);

  const rows = list.data?.rows ?? [];
  const done = rows.filter((r) => r.status === "done").length;
  const total = rows.length;

  if (list.isLoading) return <LoadingSpinner />;

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <p className="text-sm font-semibold">
          {t("tasks.case.sectionTitle")}{" "}
          {total > 0 && (
            <span className="text-xs text-muted-foreground">
              ({t("tasks.case.progress", { done: localeDigits(done), total: localeDigits(total) })})
            </span>
          )}
        </p>
        <Button size="sm" onClick={() => { setEditId(null); setAddOpen(true); }}>
          <Plus className="h-4 w-4" />{t("tasks.actions.addTask")}
        </Button>
      </div>

      {rows.length === 0 ? (
        <EmptyState icon={<CheckCircle2 className="h-6 w-6" />} title={t("tasks.empty.title")} description={t("tasks.empty.subtitle")} />
      ) : (
        <div className="space-y-2">
          {rows.map((task) => <TaskItem key={task.id} task={task} onOpen={setOpenId} />)}
        </div>
      )}

      <AddTaskSheet
        open={addOpen}
        onOpenChange={(b) => { setAddOpen(b); if (!b) setEditId(null); }}
        caseId={caseId}
        existing={editing ?? null}
      />
      <TaskDetailSheet
        taskId={openId} open={!!openId}
        onOpenChange={(b) => { if (!b) setOpenId(null); }}
        onEdit={(id) => { setOpenId(null); setEditId(id); setAddOpen(true); }}
      />
    </div>
  );
}