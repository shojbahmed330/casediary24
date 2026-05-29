import { useTranslation } from "react-i18next";
import { SlidersHorizontal, Check } from "lucide-react";
import {
  Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger, SheetFooter, SheetClose,
} from "@/components/ui/sheet";
import { Button } from "@/components/cd/Button";
import type { FilterKey, SortKey } from "@/hooks/useClients";

const FILTERS: FilterKey[] = ["all","active","inactive","vip","portal","mine"];
const SORTS: SortKey[] = ["recent","name_asc","name_desc","activity","cases"];

interface Props {
  filter: FilterKey;
  sort: SortKey;
  onFilter: (f: FilterKey) => void;
  onSort: (s: SortKey) => void;
}

export function ClientsFilterSheet({ filter, sort, onFilter, onSort }: Props) {
  const { t } = useTranslation();
  const activeCount = (filter !== "all" ? 1 : 0) + (sort !== "recent" ? 1 : 0);

  const sortKey = (s: SortKey) =>
    s === "name_asc" ? "nameAsc" : s === "name_desc" ? "nameDesc" : s;

  return (
    <Sheet>
      <SheetTrigger asChild>
        <button
          className="relative inline-flex items-center gap-1.5 h-11 px-3.5 rounded-full border border-border bg-card text-sm font-medium active:scale-95 transition shrink-0"
          aria-label={t("clients.filter.open", { defaultValue: "Filters" })}
        >
          <SlidersHorizontal className="h-4 w-4" />
          <span>{t("clients.filter.open", { defaultValue: "Filters" })}</span>
          {activeCount > 0 && (
            <span className="ml-1 h-5 min-w-[20px] px-1 rounded-full bg-primary text-primary-foreground text-[10px] font-bold flex items-center justify-center">
              {activeCount}
            </span>
          )}
        </button>
      </SheetTrigger>
      <SheetContent side="bottom" className="rounded-t-2xl max-h-[85vh] overflow-y-auto">
        <SheetHeader>
          <SheetTitle>{t("clients.filter.title", { defaultValue: "Filter & sort" })}</SheetTitle>
        </SheetHeader>

        <section className="mt-4">
          <h4 className="text-xs uppercase tracking-wider font-semibold text-muted-foreground mb-2">
            {t("clients.filter.status", { defaultValue: "Status" })}
          </h4>
          <div className="grid grid-cols-2 gap-2">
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
                  <span className="truncate">{t(`clients.filters.${f}`)}</span>
                  {active && <Check className="h-4 w-4 shrink-0" />}
                </button>
              );
            })}
          </div>
        </section>

        <section className="mt-5">
          <h4 className="text-xs uppercase tracking-wider font-semibold text-muted-foreground mb-2">
            {t("clients.filter.sortBy", { defaultValue: "Sort by" })}
          </h4>
          <div className="space-y-1.5">
            {SORTS.map((s) => {
              const active = sort === s;
              return (
                <button
                  key={s}
                  onClick={() => onSort(s)}
                  className={`w-full flex items-center justify-between h-11 px-3 rounded-lg border text-sm font-medium transition ${
                    active ? "bg-primary/10 text-primary border-primary/40" : "bg-card border-border"
                  }`}
                >
                  <span>{t(`clients.sort.${sortKey(s)}`, { defaultValue: s })}</span>
                  {active && <Check className="h-4 w-4 shrink-0" />}
                </button>
              );
            })}
          </div>
        </section>

        <SheetFooter className="mt-5">
          <SheetClose asChild>
            <Button className="w-full">{t("clients.filter.apply", { defaultValue: "Apply" })}</Button>
          </SheetClose>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}