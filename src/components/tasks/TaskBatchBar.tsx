import { useTranslation } from "react-i18next";
import { CheckCircle2, Trash2, X, Calendar, Flag } from "lucide-react";
import { toast } from "sonner";
import { useBatchUpdateTasks, useBatchDeleteTasks } from "@/hooks/useTasks";
import { localeDigits } from "@/utils/bengaliCalendar";

export function TaskBatchBar({ selectedIds, onClear }: { selectedIds: string[]; onClear: () => void }) {
  const { t } = useTranslation();
  const update = useBatchUpdateTasks();
  const del = useBatchDeleteTasks();
  if (selectedIds.length === 0) return null;

  const run = async (fn: () => Promise<any>, msg: string) => {
    try { await fn(); toast.success(msg); onClear(); }
    catch (e: any) { toast.error(e.message); }
  };

  return (
    <div className="fixed bottom-[88px] left-1/2 -translate-x-1/2 z-40 bg-primary text-primary-foreground rounded-2xl shadow-2xl px-3 py-2 flex items-center gap-2 max-w-[95vw]">
      <span className="text-xs font-semibold px-2">{localeDigits(selectedIds.length)} {t("tasks.batch.selected")}</span>
      <button onClick={() => run(() => update.mutateAsync({ ids: selectedIds, patch: { status: "done" } }), t("tasks.feedback.completed"))}
        className="p-2 hover:bg-white/10 rounded-lg" title={t("tasks.actions.complete")}>
        <CheckCircle2 className="h-4 w-4" />
      </button>
      <button onClick={() => {
        const date = window.prompt(t("tasks.fields.dueDate"));
        if (date) run(() => update.mutateAsync({ ids: selectedIds, patch: { due_date: date } }), t("tasks.feedback.updated"));
      }} className="p-2 hover:bg-white/10 rounded-lg" title={t("tasks.fields.dueDate")}>
        <Calendar className="h-4 w-4" />
      </button>
      <button onClick={() => {
        const p = window.prompt("urgent / high / normal / low");
        if (p && ["urgent","high","normal","low"].includes(p))
          run(() => update.mutateAsync({ ids: selectedIds, patch: { priority: p as any } }), t("tasks.feedback.updated"));
      }} className="p-2 hover:bg-white/10 rounded-lg" title={t("tasks.fields.priority")}>
        <Flag className="h-4 w-4" />
      </button>
      <button onClick={() => {
        if (window.confirm(t("tasks.batch.confirmDelete", { count: selectedIds.length })))
          run(() => del.mutateAsync(selectedIds), t("tasks.feedback.deleted"));
      }} className="p-2 hover:bg-white/10 rounded-lg" title={t("tasks.actions.delete")}>
        <Trash2 className="h-4 w-4" />
      </button>
      <button onClick={onClear} className="p-2 hover:bg-white/10 rounded-lg" title="close">
        <X className="h-4 w-4" />
      </button>
    </div>
  );
}