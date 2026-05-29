import { useTranslation } from "react-i18next";
import { SlidersHorizontal, Check } from "lucide-react";
import {
  Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger, SheetFooter, SheetClose,
} from "@/components/ui/sheet";
import { Button } from "@/components/cd/Button";
import type { TaskFilter } from "@/hooks/useTasks";

/**
 * T2: Overflow filter chips collapse into a bottom sheet on mobile so the
 * tasks page doesn't end up with 3 rows of wrapped chips.
 */

type Scope = NonNullable<TaskFilter["scope"]>;
const SCOPES: Scope[] = ["all", "mine", "assignedByMe", "overdue", "dueToday", "dueTomorrow", "noDueDate"];
const LABEL_KEY: Record<Scope, string> = {
  all: "tasks.filter.all",
  mine: "tasks.filter.myTasks",
  assignedByMe: "tasks.filter.assignedByMe",
  overdue: "tasks.filter.overdue",
  dueToday: "tasks.filter.dueToday",
  dueTomorrow: "tasks.filter.dueTomorrow",
  noDueDate: "tasks.filter.noDueDate",
};

interface Props {
  scope: Scope;
  onScope: (s: Scope) => void;
}

export function TasksFilterSheet({ scope, onScope }: Props) {
  const { t } = useTranslation();
  const activeCount = scope !== "all" ? 1 : 0;

  return (
    <Sheet>
      <SheetTrigger asChild>
        <button
          className="relative inline-flex items-center gap-1.5 h-10 px-3.5 rounded-full border border-border bg-card text-sm font-medium active:scale-95 transition"
          aria-label={t("tasks.filter.advanced")}
        >
          <SlidersHorizontal className="h-4 w-4" />
          <span>{t("tasks.filter.advanced")}</span>
          {activeCount > 0 && (
            <span className="ml-1 h-5 min-w-[20px] px-1 rounded-full bg-primary text-primary-foreground text-[10px] font-bold flex items-center justify-center">
              {activeCount}
            </span>
          )}
        </button>
      </SheetTrigger>
      <SheetContent side="bottom" className="rounded-t-2xl max-h-[85vh] overflow-y-auto">
        <SheetHeader>
          <SheetTitle>{t("tasks.filter.advanced")}</SheetTitle>
        </SheetHeader>

        <section className="mt-4">
          <div className="grid grid-cols-2 gap-2">
            {SCOPES.map((s) => {
              const active = scope === s;
              return (
                <button
                  key={s}
                  onClick={() => onScope(s)}
                  className={`flex items-center justify-between h-11 px-3 rounded-lg border text-sm font-medium transition ${
                    active ? "bg-primary text-primary-foreground border-primary" : "bg-card border-border"
                  }`}
                >
                  <span className="truncate">{t(LABEL_KEY[s])}</span>
                  {active && <Check className="h-4 w-4 shrink-0" />}
                </button>
              );
            })}
          </div>
        </section>

        <SheetFooter className="mt-5">
          <SheetClose asChild>
            <Button className="w-full">{t("cases.filter.apply", { defaultValue: "Apply" })}</Button>
          </SheetClose>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}