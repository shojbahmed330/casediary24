import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Plus, Search, Scale, X, LayoutGrid, List } from "lucide-react";
import { useTranslation } from "react-i18next";
import { PageHeader } from "@/components/cd/PageHeader";
import { EmptyState } from "@/components/cd/EmptyState";
import { LoadingSpinner } from "@/components/cd/LoadingSpinner";
import { Button } from "@/components/cd/Button";
import { Input } from "@/components/cd/Input";
import { CaseCard, CaseCardSkeleton } from "@/components/cases/CaseCard";
import { CaseKanbanCard } from "@/components/cases/CaseKanbanCard";
import { AddCaseSheet } from "@/components/cases/AddCaseSheet";
import {
  useCasesList, useCasesStats, useCasesKanban, KANBAN_COLUMNS,
  type CaseListFilter, type CaseSort,
} from "@/hooks/useCases";
import { formatLocaleNumber } from "@/utils/formatLocale";

export const Route = createFileRoute("/_authenticated/cases/")({
  component: CasesListPage,
});

const FILTERS: CaseListFilter[] = ["all","active","hearing","judgement_pending","won","lost","settled","mine"];
const SORTS: CaseSort[] = ["recent","next_hearing","filing","name_asc","priority"];

function CasesListPage() {
  const { t } = useTranslation();
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<CaseListFilter>("all");
  const [sort, setSort] = useState<CaseSort>("recent");
  const [view, setView] = useState<"list" | "kanban">(
    (typeof window !== "undefined" && (localStorage.getItem("cases_view") as any)) || "list",
  );
  const [open, setOpen] = useState(false);

  const stats = useCasesStats();
  const list = useCasesList({ search, filter, sort });
  const kanban = useCasesKanban();
  const rows = (list.data?.pages ?? []).flat();

  const setViewPersist = (v: "list" | "kanban") => {
    setView(v);
    if (typeof window !== "undefined") localStorage.setItem("cases_view", v);
  };

  return (
    <div>
      <PageHeader
        title={t("cases.mgmt")}
        subtitle={t("cases.subtitle")}
        action={
          <Button size="sm" onClick={() => setOpen(true)}>
            <Plus className="h-4 w-4" />
            <span className="hidden sm:inline">{t("cases.addShort")}</span>
          </Button>
        }
      />

      <div className="flex gap-2 overflow-x-auto pb-2 mb-3">
        <StatBox label={t("cases.stats.active")} value={stats.data?.active ?? 0} />
        <StatBox label={t("cases.stats.weekHearings")} value={stats.data?.weekHearings ?? 0} />
        <StatBox label={t("cases.stats.pending")} value={stats.data?.pending ?? 0} />
        <StatBox label={t("cases.stats.wonMonth")} value={stats.data?.wonMonth ?? 0} />
      </div>

      <div className="mb-3">
        <Input
          placeholder={t("cases.search")}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          leadingIcon={<Search className="h-4 w-4" />}
          trailingIcon={search ? (
            <button onClick={() => setSearch("")} aria-label="clear"><X className="h-4 w-4" /></button>
          ) : undefined}
        />
      </div>

      <div className="flex gap-2 overflow-x-auto pb-2 mb-2">
        {FILTERS.map((f) => (
          <button key={f} onClick={() => setFilter(f)}
            className={`shrink-0 h-9 px-3 rounded-full text-sm border whitespace-nowrap ${
              filter === f ? "bg-primary text-primary-foreground border-primary" : "bg-card text-foreground border-border"
            }`}>
            {t(`cases.filters.${f}`)}
          </button>
        ))}
      </div>

      <div className="flex items-center justify-between text-xs text-text-secondary mb-3">
        <span>{formatLocaleNumber(view === "list" ? rows.length : Object.values(kanban.data ?? {}).flat().length)} {t("cases.title")}</span>
        <div className="flex items-center gap-2">
          <select value={sort} onChange={(e) => setSort(e.target.value as CaseSort)}
            className="bg-transparent border border-border rounded-md h-8 px-2 text-foreground">
            {SORTS.map((s) => <option key={s} value={s}>{t(`cases.sort.${s}`)}</option>)}
          </select>
          <div className="flex border border-border rounded-md overflow-hidden">
            <button onClick={() => setViewPersist("list")}
              className={`h-8 w-8 flex items-center justify-center ${view === "list" ? "bg-primary text-primary-foreground" : ""}`}>
              <List className="h-4 w-4" />
            </button>
            <button onClick={() => setViewPersist("kanban")}
              className={`h-8 w-8 flex items-center justify-center ${view === "kanban" ? "bg-primary text-primary-foreground" : ""}`}>
              <LayoutGrid className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      {view === "list" ? (
        list.isLoading ? (
          <div className="space-y-2">{Array.from({ length: 6 }).map((_, i) => <CaseCardSkeleton key={i} />)}</div>
        ) : rows.length === 0 ? (
          <EmptyState icon={<Scale className="h-7 w-7" />}
            title={t("cases.empty.title")} description={t("cases.empty.desc")}
            action={<Button onClick={() => setOpen(true)}><Plus className="h-4 w-4" />{t("cases.empty.cta")}</Button>} />
        ) : (
          <div className="space-y-2">
            {rows.map((c) => <CaseCard key={c.id} c={c} />)}
            {list.hasNextPage && (
              <div className="flex justify-center pt-3">
                <Button variant="ghost" size="sm" onClick={() => list.fetchNextPage()} loading={list.isFetchingNextPage}>
                  {t("common.loadMore", { defaultValue: "Load more" })}
                </Button>
              </div>
            )}
          </div>
        )
      ) : (
        kanban.isLoading ? (
          <div className="flex justify-center py-12"><LoadingSpinner /></div>
        ) : (
          <div className="flex gap-3 overflow-x-auto pb-4 snap-x">
            {KANBAN_COLUMNS.map((col) => {
              const items = kanban.data?.[col.status] ?? [];
              return (
                <div key={col.status} className="shrink-0 w-[280px] md:w-[300px] snap-start">
                  <div className="bg-secondary/60 rounded-t-xl px-3 py-2 flex items-center justify-between">
                    <span className="font-semibold text-sm text-foreground">{t(`cases.kanban.${col.key}`)}</span>
                    <span className="text-xs text-text-secondary">{items.length}</span>
                  </div>
                  <div className="bg-secondary/30 rounded-b-xl p-2 min-h-[200px] space-y-2">
                    {items.map((c: any) => <CaseKanbanCard key={c.id} c={c} />)}
                  </div>
                </div>
              );
            })}
          </div>
        )
      )}

      <AddCaseSheet open={open} onOpenChange={setOpen} />
    </div>
  );
}

function StatBox({ label, value }: { label: string; value: number }) {
  return (
    <div className="shrink-0 min-w-[100px] bg-card rounded-xl p-3 shadow-[var(--shadow-card)]">
      <p className="text-xl font-semibold text-foreground">{formatLocaleNumber(value)}</p>
      <p className="text-[11px] text-text-secondary mt-0.5 leading-tight">{label}</p>
    </div>
  );
}