import { useTranslation } from "react-i18next";
import { SlidersHorizontal, Check } from "lucide-react";
import {
  Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger, SheetFooter, SheetClose,
} from "@/components/ui/sheet";
import { Button } from "@/components/cd/Button";

type Filter = "all" | "mine" | "pending" | "completed" | "urgent";
const FILTERS: Filter[] = ["all", "mine", "pending", "completed", "urgent"];

export function AgendaFilterSheet({ filter, onFilter }: { filter: Filter; onFilter: (f: Filter) => void }) {
  const { t } = useTranslation();
  return (
    <Sheet>
      <SheetTrigger asChild>
        <button
          className="relative inline-flex items-center gap-1.5 h-11 px-3.5 rounded-full border border-border bg-card text-sm font-medium active:scale-95 transition shrink-0"
        >
          <SlidersHorizontal className="h-4 w-4" />
          <span>{t("calendar.filter.open", { defaultValue: "Filters" })}</span>
          {filter !== "all" && (
            <span className="ml-1 h-5 min-w-[20px] px-1 rounded-full bg-primary text-primary-foreground text-[10px] font-bold flex items-center justify-center">
              1
            </span>
          )}
        </button>
      </SheetTrigger>
      <SheetContent side="bottom" className="rounded-t-2xl max-h-[70vh] overflow-y-auto">
        <SheetHeader>
          <SheetTitle>{t("calendar.filter.title", { defaultValue: "Filter agenda" })}</SheetTitle>
        </SheetHeader>
        <div className="grid grid-cols-2 gap-2 mt-4">
          {FILTERS.map((f) => {
            const active = filter === f;
            return (
              <button
                key={f}
                onClick={() => onFilter(f)}
                className={`flex items-center justify-between h-11 px-3 rounded-lg border text-sm font-medium transition ${
                  active ? "bg-primary text-primary-foreground border-primary" : "bg-card border-border"
                }`}
              >
                <span>{t(`calendar.agendaFilters.${f}`)}</span>
                {active && <Check className="h-4 w-4 shrink-0" />}
              </button>
            );
          })}
        </div>
        <SheetFooter className="mt-5">
          <SheetClose asChild>
            <Button className="w-full">{t("calendar.filter.apply", { defaultValue: "Apply" })}</Button>
          </SheetClose>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}