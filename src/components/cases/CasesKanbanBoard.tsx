import { useRef, useState, useEffect } from "react";
import {
  DndContext, DragOverlay, PointerSensor, TouchSensor, useSensor, useSensors,
  useDraggable, useDroppable, type DragEndEvent, type DragStartEvent,
} from "@dnd-kit/core";
import { useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { CaseKanbanCard } from "./CaseKanbanCard";
import { KANBAN_COLUMNS, useChangeCaseStatus, type CaseStatus } from "@/hooks/useCases";

export function CasesKanbanBoard({ data }: { data: Record<string, any[]> }) {
  const { t } = useTranslation();
  const qc = useQueryClient();
  const change = useChangeCaseStatus();
  const [active, setActive] = useState<any | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 200, tolerance: 8 } }),
  );

  const onStart = (e: DragStartEvent) => {
    const id = String(e.active.id);
    const c = Object.values(data).flat().find((x: any) => x.id === id);
    setActive(c ?? null);
  };

  const onEnd = async (e: DragEndEvent) => {
    setActive(null);
    const id = String(e.active.id);
    const overId = e.over?.id ? String(e.over.id) : null;
    if (!overId) return;
    const c = Object.values(data).flat().find((x: any) => x.id === id);
    if (!c || c.status === overId) return;
    const prev = c.status;
    // Optimistic update
    qc.setQueryData(["cases-kanban"], (old: any) => {
      if (!old) return old;
      const next: Record<string, any[]> = {};
      for (const k of Object.keys(old)) next[k] = old[k].filter((x: any) => x.id !== id);
      (next[overId] ||= []).unshift({ ...c, status: overId });
      return next;
    });
    try {
      await change.mutateAsync({ id, status: overId as CaseStatus });
    } catch (err: any) {
      console.error(err); toast.error(t("common.feedback.saveFailed"));
      qc.invalidateQueries({ queryKey: ["cases-kanban"] });
      void prev;
    }
  };

  return (
    <DndContext sensors={sensors} onDragStart={onStart} onDragEnd={onEnd}>
      <KanbanScroller columns={KANBAN_COLUMNS} data={data} t={t} />
      <DragOverlay>
        {active ? (
          <div className="opacity-90 w-[280px] cursor-grabbing"><CaseKanbanCard c={active} /></div>
        ) : null}
      </DragOverlay>
    </DndContext>
  );
}

function KanbanScroller({ columns, data, t }: { columns: typeof KANBAN_COLUMNS; data: Record<string, any[]>; t: any }) {
  const ref = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);
  useEffect(() => {
    const el = ref.current; if (!el) return;
    const onScroll = () => {
      const w = el.clientWidth;
      setActive(Math.round(el.scrollLeft / Math.max(1, w * 0.85)));
    };
    el.addEventListener("scroll", onScroll, { passive: true });
    return () => el.removeEventListener("scroll", onScroll);
  }, []);
  return (
    <>
      {/* C4: column position dot indicator at top */}
      <div className="flex justify-center gap-1.5 mb-2 md:hidden">
        {columns.map((_, i) => (
          <span key={i} className={`h-1.5 rounded-full transition-all ${i === active ? "w-5 bg-primary" : "w-1.5 bg-muted-foreground/40"}`} />
        ))}
      </div>
      <div ref={ref} className="flex gap-3 overflow-x-auto pb-4 snap-x">
        {columns.map((col) => {
          const items = data[col.status] ?? [];
          return (
            <Column key={col.status} status={col.status} label={t(`cases.kanban.${col.key}`)} count={items.length}>
              {items.map((c: any) => <DraggableCard key={c.id} c={c} />)}
            </Column>
          );
        })}
      </div>
    </>
  );
}

function Column({ status, label, count, children }: { status: string; label: string; count: number; children: React.ReactNode }) {
  const { setNodeRef, isOver } = useDroppable({ id: status });
  return (
    // C4: column header sticks to the top inside its scrollable parent so the
    //     user never loses context as they scroll the column vertically.
    <div className="shrink-0 w-[280px] md:w-[300px] snap-start">
      <div className="sticky top-0 z-10 bg-secondary/95 backdrop-blur-sm rounded-t-xl px-3 py-2.5 flex items-center justify-between border-b border-border/40 shadow-sm">
        <span className="font-semibold text-sm text-foreground">{label}</span>
        <span className="text-xs font-semibold text-text-secondary tabular-nums px-1.5 rounded-full bg-background/60">{count}</span>
      </div>
      <div
        ref={setNodeRef}
        className={`bg-secondary/30 rounded-b-xl p-2 min-h-[200px] space-y-2 transition ${isOver ? "ring-2 ring-primary" : ""}`}
      >
        {children}
      </div>
    </div>
  );
}

function DraggableCard({ c }: { c: any }) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({ id: c.id });
  return (
    <div ref={setNodeRef} {...attributes} {...listeners}
      className={`touch-none ${isDragging ? "opacity-30" : ""}`}>
      <CaseKanbanCard c={c} />
    </div>
  );
}