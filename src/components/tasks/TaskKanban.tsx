import {
  DndContext, PointerSensor, TouchSensor, useSensor, useSensors,
  useDraggable, useDroppable, type DragEndEvent,
} from "@dnd-kit/core";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { useUpdateTask, type TaskRow } from "@/hooks/useTasks";

const COLUMNS = [
  { status: "todo", color: "bg-secondary" },
  { status: "in_progress", color: "bg-amber-100 dark:bg-amber-900/30" },
  { status: "done", color: "bg-emerald-100 dark:bg-emerald-900/30" },
  { status: "cancelled", color: "bg-red-100 dark:bg-red-900/30" },
] as const;

export function TaskKanban({
  board, onOpen,
}: { board: Record<string, TaskRow[]>; onOpen: (id: string) => void }) {
  const { t } = useTranslation();
  const update = useUpdateTask();
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 200, tolerance: 8 } }),
  );

  const onEnd = (e: DragEndEvent) => {
    const id = String(e.active.id);
    const over = e.over?.id ? String(e.over.id) : null;
    if (!over) return;
    update.mutate({ id, patch: { status: over as any } }, { onError: (err: any) => { console.error(err); toast.error(t("common.feedback.actionFailed")); } });
  };

  return (
    <DndContext sensors={sensors} onDragEnd={onEnd}>
      <div className="flex gap-3 overflow-x-auto pb-4 snap-x">
        {COLUMNS.map((col) => {
          const items = board[col.status] ?? [];
          return (
            <Column key={col.status} status={col.status} label={t(`tasks.status.${col.status === "in_progress" ? "inProgress" : col.status}`)} count={items.length} color={col.color}>
              {items.map((task) => <DraggableCard key={task.id} task={task} onOpen={onOpen} />)}
            </Column>
          );
        })}
      </div>
    </DndContext>
  );
}

function Column({ status, label, count, color, children }: { status: string; label: string; count: number; color: string; children: React.ReactNode }) {
  const { setNodeRef, isOver } = useDroppable({ id: status });
  return (
    <div className="shrink-0 w-[260px] snap-start">
      <div className={`${color} rounded-t-xl px-3 py-2 flex items-center justify-between`}>
        <span className="font-semibold text-sm">{label}</span>
        <span className="text-xs text-muted-foreground">{count}</span>
      </div>
      <div ref={setNodeRef} className={`bg-secondary/30 rounded-b-xl p-2 min-h-[200px] space-y-2 transition ${isOver ? "ring-2 ring-primary" : ""}`}>
        {children}
      </div>
    </div>
  );
}

function DraggableCard({ task, onOpen }: { task: TaskRow; onOpen: (id: string) => void }) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({ id: task.id });
  const PRIORITY: Record<string, string> = { urgent: "border-l-red-500", high: "border-l-orange-500", normal: "border-l-primary", low: "border-l-muted-foreground" };
  return (
    <div ref={setNodeRef} {...attributes} {...listeners}
      onClick={() => onOpen(task.id)}
      className={`bg-card rounded-lg border border-border border-l-4 p-2 cursor-pointer touch-none ${PRIORITY[task.priority]} ${isDragging ? "opacity-30" : ""}`}>
      <p className="text-sm font-medium line-clamp-2">{task.title}</p>
      <p className="text-[11px] text-muted-foreground mt-1">{task.assignee?.full_name ?? "—"}</p>
    </div>
  );
}
