import { useState } from "react";
import { Focus, Mic, X } from "lucide-react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Button } from "@/components/cd/Button";
import { VoiceToText } from "@/components/voice/VoiceToText";
import { AudioRecorder, type RecordedAudio } from "@/components/voice/AudioRecorder";
import { TaskAttachmentsTab } from "@/components/tasks/TaskAttachmentsTab";
import { FocusMode } from "@/components/tasks/FocusMode";
import { useAuth } from "@/contexts/AuthContext";
import {
  useTaskDetail, useUpdateTask, useCompleteTask, useDeleteTask,
  useSubtasks, useTaskComments, useAddTaskComment, useAddTask,
  uploadTaskVoiceNote, useVoiceNote,
} from "@/hooks/useTasks";
import { useFirmLawyers } from "@/hooks/useClients";

export function TaskDetailSheet({
  taskId, open, onOpenChange, onEdit,
}: {
  taskId: string | null;
  open: boolean;
  onOpenChange: (b: boolean) => void;
  onEdit: (id: string) => void;
}) {
  const { t } = useTranslation();
  const { user } = useAuth();
  const { data: task } = useTaskDetail(taskId ?? undefined);
  const { data: subtasks } = useSubtasks(taskId ?? undefined);
  const { data: comments } = useTaskComments(taskId ?? undefined);
  const { data: lawyers } = useFirmLawyers();
  const update = useUpdateTask();
  const complete = useCompleteTask();
  const del = useDeleteTask();
  const addComment = useAddTaskComment(taskId ?? "");
  const addSub = useAddTask();
  const [tab, setTab] = useState<"comments" | "attachments" | "activity">("comments");
  const [comment, setComment] = useState("");
  const [subTitle, setSubTitle] = useState("");
  const [recordOpen, setRecordOpen] = useState(false);
  const [focusOpen, setFocusOpen] = useState(false);
  const [uploading, setUploading] = useState(false);

  if (!task) return null;
  const done = task.status === "done";

  const sendComment = async () => {
    if (!comment.trim()) return;
    try { await addComment.mutateAsync({ content: comment.trim() }); setComment(""); toast.success(t("tasks.feedback.commentAdded")); }
    catch (e: any) { toast.error(e.message); }
  };

  const sendVoiceComment = async (rec: RecordedAudio) => {
    if (!taskId || !user?.firm_id) return;
    setUploading(true);
    try {
      const vnId = await uploadTaskVoiceNote({
        firmId: user.firm_id, userId: user.id, taskId, caseId: task.case_id,
        blob: rec.blob, durationSeconds: rec.duration,
      });
      await addComment.mutateAsync({ content: `🎤 ${t("tasks.comments.voiceComment")}`, voice_note_id: vnId });
      toast.success(t("tasks.feedback.commentAdded"));
      setRecordOpen(false);
    } catch (e: any) { toast.error(e.message); }
    finally { setUploading(false); }
  };
  const addSubtask = async () => {
    if (!subTitle.trim() || !taskId) return;
    try {
      await addSub.mutateAsync({ title: subTitle.trim(), parent_task_id: taskId, case_id: task.case_id });
      setSubTitle("");
    } catch (e: any) { toast.error(e.message); }
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="bottom" className="h-[92vh] overflow-y-auto p-0 rounded-t-2xl">
        <SheetHeader className="sticky top-0 bg-card z-10 px-4 py-3 border-b">
          <div className="flex items-center justify-between gap-2">
            <SheetTitle className={done ? "line-through text-muted-foreground" : ""}>{task.title}</SheetTitle>
            {!done && (
              <button onClick={() => setFocusOpen(true)} className="inline-flex items-center gap-1 px-3 h-9 rounded-full bg-primary text-primary-foreground text-xs font-semibold">
                <Focus className="h-3.5 w-3.5" /> {t("tasks.focusMode.title")}
              </button>
            )}
          </div>
        </SheetHeader>
        <div className="p-4 space-y-5 pb-8">
          {/* Status & priority pills */}
          <div className="flex flex-wrap gap-2">
            <select value={task.status} onChange={(e) => update.mutate({ id: task.id, patch: { status: e.target.value as any } })}
              className="rounded-full border border-border bg-card px-3 h-8 text-xs">
              {["todo", "in_progress", "done", "cancelled"].map((s) => (
                <option key={s} value={s}>{t(`tasks.status.${s === "in_progress" ? "inProgress" : s}`)}</option>
              ))}
            </select>
            <select value={task.priority} onChange={(e) => update.mutate({ id: task.id, patch: { priority: e.target.value as any } })}
              className="rounded-full border border-border bg-card px-3 h-8 text-xs">
              {["urgent", "high", "normal", "low"].map((p) => <option key={p} value={p}>{t(`tasks.priority.${p}`)}</option>)}
            </select>
            <Button size="sm" variant={done ? "ghost" : "primary"} onClick={() => done ? update.mutate({ id: task.id, patch: { status: "todo" } }) : complete.mutate(task.id)}>
              {done ? t("tasks.actions.reopen") : t("tasks.actions.complete")}
            </Button>
          </div>

          {/* Assignee + due */}
          <div className="grid grid-cols-2 gap-3 text-sm">
            <div>
              <p className="text-xs text-muted-foreground mb-1">{t("tasks.fields.assignedTo")}</p>
              <select value={task.assigned_to ?? ""} onChange={(e) => update.mutate({ id: task.id, patch: { assigned_to: e.target.value || null } })}
                className="w-full h-10 rounded-lg border border-border bg-card px-2 text-sm">
                <option value="">{t("tasks.unassigned")}</option>
                {(lawyers ?? []).map((l: any) => <option key={l.id} value={l.id}>{l.full_name}</option>)}
              </select>
            </div>
            <div>
              <p className="text-xs text-muted-foreground mb-1">{t("tasks.fields.dueDate")}</p>
              <input type="date" value={task.due_date ?? ""} onChange={(e) => update.mutate({ id: task.id, patch: { due_date: e.target.value || null } })}
                className="w-full h-10 rounded-lg border border-border bg-card px-2 text-sm" />
            </div>
          </div>

          {/* Description */}
          <div>
            <p className="text-xs text-muted-foreground mb-1">{t("tasks.fields.description")}</p>
            <p className="text-sm whitespace-pre-wrap">{task.description || t("tasks.noDescription")}</p>
          </div>

          {/* Subtasks */}
          <div>
            <p className="text-sm font-semibold mb-2">{t("tasks.subtasks.title")} ({(subtasks ?? []).length})</p>
            <div className="space-y-1.5">
              {(subtasks ?? []).map((s) => (
                <div key={s.id} className="flex items-center gap-2 text-sm">
                  <input type="checkbox" checked={s.status === "done"}
                    onChange={() => update.mutate({ id: s.id, patch: { status: s.status === "done" ? "todo" : "done" } })} />
                  <span className={s.status === "done" ? "line-through text-muted-foreground" : ""}>{s.title}</span>
                </div>
              ))}
            </div>
            <div className="flex gap-2 mt-2">
              <input value={subTitle} onChange={(e) => setSubTitle(e.target.value)}
                placeholder={t("tasks.subtasks.addPlaceholder")}
                className="flex-1 h-10 rounded-lg border border-border bg-card px-3 text-sm" />
              <Button size="sm" onClick={addSubtask} loading={addSub.isPending}>+</Button>
            </div>
          </div>

          {/* Tabs: comments / activity */}
          <div>
            <div className="flex gap-1 rounded-full bg-secondary p-1 mb-3">
              {(["comments", "attachments", "activity"] as const).map((k) => (
                <button key={k} onClick={() => setTab(k)}
                  className={`flex-1 h-9 text-sm rounded-full ${tab === k ? "bg-card font-semibold" : "text-muted-foreground"}`}>
                  {t(`tasks.tabs.${k}`)}
                </button>
              ))}
            </div>
            {tab === "comments" && (
              <div className="space-y-2">
                {(comments ?? []).length === 0 && <p className="text-xs text-muted-foreground">{t("tasks.comments.empty")}</p>}
                {(comments ?? []).map((c: any) => (
                  <div key={c.id} className="rounded-lg border border-border p-2 text-sm">
                    <p className="text-xs text-muted-foreground mb-0.5">{c.author?.full_name ?? "—"}</p>
                    <p>{c.content}</p>
                    {c.voice_note_id && <VoiceCommentPlayer voiceNoteId={c.voice_note_id} />}
                  </div>
                ))}
                <textarea rows={2} value={comment} onChange={(e) => setComment(e.target.value)}
                  placeholder={t("tasks.comments.placeholder")}
                  className="w-full rounded-lg border border-border bg-card p-2 text-sm" />
                <VoiceToText onTranscript={(txt) => setComment(txt)} />
                <div className="flex gap-2">
                  <Button size="sm" onClick={sendComment} disabled={!comment.trim()} loading={addComment.isPending}>
                    {t("tasks.comments.send")}
                  </Button>
                  <Button size="sm" variant="ghost" onClick={() => setRecordOpen((v) => !v)}>
                    <Mic className="h-4 w-4" />{t("tasks.comments.recordVoice")}
                  </Button>
                </div>
                {recordOpen && (
                  <div className="relative">
                    <button aria-label="close" onClick={() => setRecordOpen(false)} className="absolute right-2 top-2 z-10 min-h-11 min-w-11 inline-flex items-center justify-center rounded-full bg-card border border-border">
                      <X className="h-3 w-3" />
                    </button>
                    <AudioRecorder onComplete={sendVoiceComment} maxSeconds={180} />
                    {uploading && <p className="text-xs text-muted-foreground mt-1">…</p>}
                  </div>
                )}
              </div>
            )}
            {tab === "attachments" && taskId && <TaskAttachmentsTab taskId={taskId} />}
            {tab === "activity" && (
              <p className="text-xs text-muted-foreground">—</p>
            )}
          </div>

          <div className="flex gap-2 pt-2">
            <Button variant="ghost" fullWidth onClick={() => onEdit(task.id)}>{t("tasks.actions.edit")}</Button>
            <Button variant="ghost" fullWidth onClick={() => { del.mutate(task.id); onOpenChange(false); }}>
              {t("tasks.actions.delete")}
            </Button>
          </div>
        </div>
      </SheetContent>
      {focusOpen && <FocusMode taskId={taskId} onClose={() => setFocusOpen(false)} />}
    </Sheet>
  );
}

function VoiceCommentPlayer({ voiceNoteId }: { voiceNoteId: string }) {
  const { data } = useVoiceNote(voiceNoteId);
  if (!data?.url) return null;
  return <audio controls src={data.url} className="w-full mt-2 h-8" />;
}
