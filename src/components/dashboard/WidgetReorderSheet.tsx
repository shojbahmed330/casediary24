import { useTranslation } from "react-i18next";
import { ArrowUp, ArrowDown, RotateCcw, Settings2, GripVertical } from "lucide-react";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";

export interface WidgetMeta { key: string; label: string; }

interface Props {
  widgets: WidgetMeta[];
  order: string[];
  onReorder: (next: string[]) => void;
  onReset: () => void;
}

/** D8: simple sheet that lets the user reorder dashboard widgets up/down. */
export function WidgetReorderSheet({ widgets, order, onReorder, onReset }: Props) {
  const { t } = useTranslation();
  const move = (key: string, dir: -1 | 1) => {
    const idx = order.indexOf(key);
    if (idx < 0) return;
    const next = [...order];
    const swap = idx + dir;
    if (swap < 0 || swap >= next.length) return;
    [next[idx], next[swap]] = [next[swap], next[idx]];
    onReorder(next);
  };
  const labelFor = (k: string) => widgets.find((w) => w.key === k)?.label ?? k;

  return (
    <Sheet>
      <SheetTrigger asChild>
        <button
          className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-primary transition-colors"
          aria-label={t("dashboard.customize", { defaultValue: "Customize order" })}
        >
          <Settings2 className="h-3.5 w-3.5" />
          {t("dashboard.customize", { defaultValue: "Customize" })}
        </button>
      </SheetTrigger>
      <SheetContent side="bottom" className="rounded-t-2xl max-h-[80vh] overflow-y-auto">
        <SheetHeader>
          <SheetTitle>{t("dashboard.reorderTitle", { defaultValue: "Rearrange your dashboard" })}</SheetTitle>
        </SheetHeader>
        <ul className="mt-4 space-y-2">
          {order.map((key, i) => (
            <li key={key} className="flex items-center gap-2 p-3 rounded-lg border border-border bg-card">
              <GripVertical className="h-4 w-4 text-muted-foreground/60 shrink-0" aria-hidden />
              <span className="text-xs font-mono text-muted-foreground w-5">{i + 1}.</span>
              <span className="flex-1 text-sm font-medium truncate">{labelFor(key)}</span>
              <button
                onClick={() => move(key, -1)}
                disabled={i === 0}
                className="h-9 w-9 rounded-md border border-border flex items-center justify-center disabled:opacity-30 active:scale-90 transition"
                aria-label={t("common.aria.moveUp")}
              ><ArrowUp className="h-4 w-4" /></button>
              <button
                onClick={() => move(key, 1)}
                disabled={i === order.length - 1}
                className="h-9 w-9 rounded-md border border-border flex items-center justify-center disabled:opacity-30 active:scale-90 transition"
                aria-label={t("common.aria.moveDown")}
              ><ArrowDown className="h-4 w-4" /></button>
            </li>
          ))}
        </ul>
        <p className="text-[11px] text-muted-foreground mt-3 px-1">
          {t("dashboard.reorderHint", { defaultValue: "Order is saved to your account and syncs across devices." })}
        </p>
        <button
          onClick={onReset}
          className="mt-4 inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-primary"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          {t("dashboard.resetOrder", { defaultValue: "Reset to default" })}
        </button>
      </SheetContent>
    </Sheet>
  );
}