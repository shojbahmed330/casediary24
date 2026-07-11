import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Button } from "@/components/cd/Button";
import { Input } from "@/components/cd/Input";
import { VoiceToText } from "@/components/voice/VoiceToText";
import { useAddTask, useUpdateTask, type TaskRow } from "@/hooks/useTasks";
import { useFirmLawyers } from "@/hooks/useClients";
import { addDays, toISODate } from "@/utils/bengaliCalendar";

const PRIORITIES = ["urgent", "high", "normal", "low"] as const;
const CATEGORIES = [
  "general", "research", "drafting", "court_prep", "client_meeting",
  "documentation", "follow_up", "administrative", "deadline", "other",
];
const QUICK = [
  { key: "today", offset: 0 },
  { key: "tomorrow", offset: 1 },
  { key: "nextWeek", offset: 7 },
  { key: "nextMonth", offset: 30 },
];

export function AddTaskSheet({
  open, onOpenChange, caseId, parentTaskId, existing,
}: {
  open: boolean;
  onOpenChange: (b: boolean) => void;
  caseId?: string;
  parentTaskId?: string;
  existing?: TaskRow | null;
}) {
  const { t } = useTranslation();
  const add = useAddTask();
  const update = useUpdateTask();
  const { data: lawyers } = useFirmLawyers();
  const [expanded, setExpanded] = useState(false);
  const [form, setForm] = useState<Partial<TaskRow>>({});

  useEffect(() => {
    if (!open) return;
    setForm(existing ?? {
      title: "",
      priority: "normal",
      category: "general",
      status: "todo",
      case_id: caseId ?? null,
      parent_task_id: parentTaskId ?? null,
    });
    setExpanded(!!existing);
  }, [open, existing, caseId, parentTaskId]);

  const set = <K extends keyof TaskRow>(k: K, v: TaskRow[K] | null) => setForm((f) => ({ ...f, [k]: v }));

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title?.trim()) return;
    try {
      if (existing?.id) {
        await update.mutateAsync({ id: existing.id, patch: form });
        toast.success(t("tasks.feedback.updated"));
      } else {
        await add.mutateAsync(form);
        toast.success(t("tasks.feedback.created"));
      }
      onOpenChange(false);
    } catch (err: any) {
      console.error(err); toast.error(t("common.feedback.saveFailed"));
    }
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="bottom" className="h-[88vh] overflow-y-auto p-0 rounded-t-2xl">
        <SheetHeader className="sticky top-0 bg-card z-10 px-4 py-3 border-b">
          <SheetTitle>{existing ? t("tasks.actions.edit") : t("tasks.actions.addTask")}</SheetTitle>
        </SheetHeader>
        <form onSubmit={onSubmit} className="p-4 space-y-4 pb-24">
          <Input
            label={t("tasks.fields.title") + " *"}
            value={form.title ?? ""}
            onChange={(e) => set("title", e.target.value)}
            placeholder={t("tasks.form.titlePlaceholder")}
            autoFocus
          />
          <VoiceToText onTranscript={(txt) => set("title", txt)} />

          {/* Quick date pills */}
          <div>
            <label className="block text-[13px] font-medium mb-1.5">{t("tasks.fields.dueDate")}</label>
            <div className="flex flex-wrap gap-2 mb-2">
              {QUICK.map((p) => {
                const iso = toISODate(addDays(new Date(), p.offset));
                const active = form.due_date === iso;
                return (
                  <button
                    key={p.key} type="button"
                    onClick={() => set("due_date", iso)}
                    className={`px-3 h-9 rounded-full text-sm border ${active ? "bg-primary text-primary-foreground border-primary" : "bg-card border-border"}`}
                  >
                    {t(`tasks.quickAdd.${p.key}`)}
                  </button>
                );
              })}
              {form.due_date && (
                <button type="button" onClick={() => set("due_date", null)} className="px-3 h-9 rounded-full text-sm border bg-card border-border text-muted-foreground">
                  ✕ {t("tasks.quickAdd.clear")}
                </button>
              )}
            </div>
            <Input type="date" value={form.due_date ?? ""} onChange={(e) => set("due_date", e.target.value || null)} />
          </div>

          {/* Priority */}
          <div>
            <label className="block text-[13px] font-medium mb-1.5">{t("tasks.fields.priority")}</label>
            <div className="flex flex-wrap gap-2">
              {PRIORITIES.map((p) => (
                <button key={p} type="button" onClick={() => set("priority", p)}
                  className={`px-3 h-9 rounded-full text-sm border ${form.priority === p ? "bg-primary text-primary-foreground border-primary" : "bg-card border-border"}`}>
                  {t(`tasks.priority.${p}`)}
                </button>
              ))}
            </div>
          </div>

          {/* Assignee */}
          <div>
            <label className="block text-[13px] font-medium mb-1.5">{t("tasks.fields.assignedTo")}</label>
            <select value={form.assigned_to ?? ""} onChange={(e) => set("assigned_to", e.target.value || null)}
              className="w-full h-12 rounded-xl border border-border bg-card px-3 text-sm">
              <option value="">{t("tasks.unassigned")}</option>
              {(lawyers ?? []).map((l: any) => <option key={l.id} value={l.id}>{l.full_name}</option>)}
            </select>
          </div>

          {!expanded && (
            <button type="button" onClick={() => setExpanded(true)} className="text-sm text-primary">
              + {t("tasks.form.moreOptions")}
            </button>
          )}

          {expanded && (
            <>
              <div>
                <label className="block text-[13px] font-medium mb-1.5">{t("tasks.fields.description")}</label>
                <textarea rows={3} value={form.description ?? ""} onChange={(e) => set("description", e.target.value)}
                  placeholder={t("tasks.description.placeholder")}
                  className="w-full rounded-xl border border-border bg-card p-3 text-sm" />
                <VoiceToText onTranscript={(txt) => set("description", txt)} className="mt-2" />
              </div>

              <div>
                <label className="block text-[13px] font-medium mb-1.5">{t("tasks.fields.category")}</label>
                <div className="flex flex-wrap gap-2">
                  {CATEGORIES.map((c) => {
                    const k = c.replace(/_([a-z])/g, (_m, ch) => ch.toUpperCase());
                    return (
                      <button key={c} type="button" onClick={() => set("category", c)}
                        className={`px-3 h-8 rounded-full text-xs border ${form.category === c ? "bg-primary text-primary-foreground border-primary" : "bg-card border-border"}`}>
                        {t(`tasks.category.${k}`, { defaultValue: c })}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="flex items-center gap-2 text-sm">
                  <input type="checkbox" checked={!!form.is_recurring} onChange={(e) => set("is_recurring", e.target.checked)} />
                  {t("tasks.recurring.makeRecurring")}
                </label>
                {form.is_recurring && (
                  <div className="mt-2 space-y-2">
                    <select value={form.recurrence_rule ?? "weekly"} onChange={(e) => set("recurrence_rule", e.target.value)}
                      className="w-full h-12 rounded-xl border border-border bg-card px-3 text-sm">
                      {["daily", "weekly", "biweekly", "monthly"].map((r) => (
                        <option key={r} value={r}>{t(`tasks.recurring.${r}`)}</option>
                      ))}
                    </select>
                    <Input type="date" placeholder={t("tasks.recurring.endByDate")}
                      value={form.recurrence_end_date ?? ""} onChange={(e) => set("recurrence_end_date", e.target.value || null)} />
                  </div>
                )}
              </div>
            </>
          )}

          <div className="fixed bottom-0 left-0 right-0 bg-card border-t p-3 flex gap-2 z-20">
            <Button type="button" variant="ghost" fullWidth onClick={() => onOpenChange(false)}>
              {t("common.cancel", { defaultValue: "Cancel" })}
            </Button>
            <Button type="submit" fullWidth loading={add.isPending || update.isPending}>
              {t("tasks.actions.saveTask")}
            </Button>
          </div>
        </form>
      </SheetContent>
    </Sheet>
  );
}
