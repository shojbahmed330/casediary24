import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Plus, Search, Scale, X, LayoutGrid, List, WifiOff, MousePointerSquareDashed, ListOrdered } from "lucide-react";
import { useTranslation } from "react-i18next";
import { PageHeader } from "@/components/cd/PageHeader";
import { EmptyState } from "@/components/cd/EmptyState";
import { LoadingSpinner } from "@/components/cd/LoadingSpinner";
import { Button } from "@/components/cd/Button";
import { Input } from "@/components/cd/Input";
import { FirstRunTip } from "@/components/cd/FirstRunTip";
import { CaseCard, CaseCardSkeleton } from "@/components/cases/CaseCard";
import { CasesKanbanBoard } from "@/components/cases/CasesKanbanBoard";
import { AddCaseSheet } from "@/components/cases/AddCaseSheet";
import { CasesFilterSheet } from "@/components/cases/CasesFilterSheet";
import { CasesBulkBar } from "@/components/cases/CasesBulkBar";
import {
  useCasesList, useCasesStats, useCasesKanban,
  type CaseListFilter, type CaseSort,
} from "@/hooks/useCases";
import { formatLocaleNumber } from "@/utils/formatLocale";
import { useOnlineStatus } from "@/hooks/useOnlineStatus";

export const Route = createFileRoute("/_authenticated/cases/")({
  component: CasesListPage,
});

// Compact mobile quick-filters (full set lives in CasesFilterSheet).
const QUICK_FILTERS: CaseListFilter[] = ["all", "mine", "hearing", "judgement_pending"];

function CasesListPage() {
  const { t } = useTranslation();
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<CaseListFilter>("all");
  const [sort, setSort] = useState<CaseSort>("recent");
  const [view, setView] = useState<"list" | "kanban">(
    (typeof window !== "undefined" && (localStorage.getItem("cases_view") as any)) || "list",
  );
  const [open, setOpen] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const selectable = selectedIds.length > 0;
  const { isOnline } = useOnlineStatus();

  const stats = useCasesStats();
  const list = useCasesList({ search, filter, sort });
  const kanban = useCasesKanban();
  const rows = (list.data?.pages ?? []).flat();

  const setViewPersist = (v: "list" | "kanban") => {
    setView(v);
    if (typeof window !== "undefined") localStorage.setItem("cases_view", v);
    setSelectedIds([]);
  };

  const toggleSelect = (id: string) =>
    setSelectedIds((cur) => cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id]);
  const clearSelect = () => setSelectedIds([]);

  return (
    // C5: pb-28 so the FAB / bulk bar never overlap content/bottom-nav.
    <div className="pb-28">
      <PageHeader
        title={t("cases.mgmt")}
        subtitle={t("cases.subtitle")}
        action={
          <div className="flex items-center gap-2">
            <Link to="/cases/cause-list">
              <Button size="sm" variant="secondary">
                <ListOrdered className="h-4 w-4" />
                <span className="hidden sm:inline">{t("causeList.title")}</span>
              </Button>
            </Link>
            <Button size="sm" onClick={() => setOpen(true)}>
              <Plus className="h-4 w-4" />
              <span className="hidden sm:inline">{t("cases.addShort")}</span>
            </Button>
          </div>
        }
      />

      {/* C11: offline cached banner */}
      {!isOnline && (
        <div className="mb-3 flex items-center gap-2 px-3 py-2 rounded-lg bg-amber-500/10 border border-amber-500/30 text-amber-700 dark:text-amber-300 text-xs">
          <WifiOff className="h-3.5 w-3.5 shrink-0" />
          <span className="flex-1">{t("cases.offlineCached", { defaultValue: "You're offline — showing cached cases." })}</span>
          {list.dataUpdatedAt ? (
            <span className="opacity-70 tabular-nums">
              {t("cases.cachedAt", { defaultValue: "as of" })} {new Date(list.dataUpdatedAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
            </span>
          ) : null}
        </div>
      )}

      <FirstRunTip
        id="cases-intro-v1"
        title={t("coach.cases.title", { defaultValue: "Add and track your cases" })}
        body={t("coach.cases.body", { defaultValue: "Use the top ‘Add case’ button. Tap any card to open details, hearings and documents." })}
      />

      {/* CL2: two headline stats, rest scroll away — cuts visual noise for older users. */}
      <div className="flex gap-2 overflow-x-auto pb-2 mb-3 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        <StatBox label={t("cases.stats.active")} value={stats.data?.active ?? 0} accent />
        <StatBox label={t("cases.stats.weekHearings")} value={stats.data?.weekHearings ?? 0} accent />
        <StatBox label={t("cases.stats.pending")} value={stats.data?.pending ?? 0} />
        <StatBox label={t("cases.stats.wonMonth")} value={stats.data?.wonMonth ?? 0} />
      </div>

      {/* C3: sticky search + C2: collapsed filter button.
          The search input is always visible on mobile (not just Cmd+K). */}
      <div className="sticky top-0 z-20 -mx-4 px-4 pt-2 pb-2 mb-2 bg-background/95 backdrop-blur-sm border-b border-border/40">
        <div className="flex items-center gap-2">
          <div className="flex-1">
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
          <CasesFilterSheet filter={filter} sort={sort} onFilter={setFilter} onSort={setSort} />
        </div>

        {/* Quick filter pill row — only 4 most-used, rest in sheet. */}
        <div className="flex gap-1.5 overflow-x-auto pt-2 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
          {QUICK_FILTERS.map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`shrink-0 h-8 px-3 rounded-full text-xs font-medium border whitespace-nowrap transition ${
                filter === f ? "bg-primary text-primary-foreground border-primary" : "bg-card text-foreground border-border"
              }`}
            >
              {t(`cases.filters.${f}`)}
            </button>
          ))}
        </div>
      </div>

      <div className="flex items-center justify-between text-xs text-text-secondary mb-3">
        <span>{formatLocaleNumber(view === "list" ? rows.length : Object.values(kanban.data ?? {}).flat().length)} {t("cases.title")}</span>
        {/* CL3: compact icon-only view toggle — list is default, kanban is optional/power-user. */}
        <div className="inline-flex border border-border rounded-full overflow-hidden bg-card">
          <button
            onClick={() => setViewPersist("list")}
            aria-label={t("cases.view.list", { defaultValue: "List" })}
            className={`h-11 w-11 inline-flex items-center justify-center transition active:scale-95 ${view === "list" ? "bg-primary text-primary-foreground" : "text-muted-foreground"}`}
            aria-pressed={view === "list"}
          >
            <List className="h-4 w-4" />
          </button>
          <button
            onClick={() => setViewPersist("kanban")}
            aria-label={t("cases.view.kanban", { defaultValue: "Kanban" })}
            className={`h-11 w-11 inline-flex items-center justify-center transition active:scale-95 ${view === "kanban" ? "bg-primary text-primary-foreground" : "text-muted-foreground"}`}
            aria-pressed={view === "kanban"}
          >
            <LayoutGrid className="h-4 w-4" />
          </button>
        </div>
      </div>

      {selectable && (
        <p className="text-[11px] text-muted-foreground mb-2 flex items-center gap-1">
          <MousePointerSquareDashed className="h-3 w-3" />
          {t("cases.bulk.hint", { defaultValue: "Tap cards to select. Long-press to start." })}
        </p>
      )}

      {view === "list" ? (
        list.isLoading ? (
          <div className="space-y-2">{Array.from({ length: 6 }).map((_, i) => <CaseCardSkeleton key={i} />)}</div>
        ) : rows.length === 0 ? (
          // C8: bigger illustration + prominent CTA
          <div className="text-center py-12 px-4">
            <div className="relative mx-auto h-32 w-32 mb-5">
              <div className="absolute inset-0 rounded-full opacity-20" style={{ background: "radial-gradient(circle, var(--primary) 0%, transparent 70%)" }} />
              <div className="relative h-full w-full rounded-full bg-primary/10 flex items-center justify-center ring-4 ring-primary/5">
                <Scale className="h-14 w-14 text-primary" />
              </div>
            </div>
            <h3 className="text-xl font-bold text-foreground mb-2">{t("cases.empty.title")}</h3>
            <p className="text-sm text-muted-foreground max-w-xs mx-auto mb-6">{t("cases.empty.desc")}</p>
            <Button onClick={() => setOpen(true)} className="min-w-[200px]">
              <Plus className="h-4 w-4" />{t("cases.empty.cta")}
            </Button>
          </div>
        ) : (
          <div className="space-y-2">
            {rows.map((c) => (
              <CaseCard
                key={c.id}
                c={c}
                selectable={selectable}
                selected={selectedIds.includes(c.id)}
                onToggleSelect={toggleSelect}
              />
            ))}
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
          <CasesKanbanBoard data={kanban.data ?? {}} />
        )
      )}

      <CasesBulkBar selectedIds={selectedIds} onClear={clearSelect} />
      <AddCaseSheet open={open} onOpenChange={setOpen} />
    </div>
  );
}

function StatBox({ label, value, accent }: { label: string; value: number; accent?: boolean }) {
  return (
    <div className={`shrink-0 min-w-[110px] rounded-xl p-3 shadow-[var(--shadow-card)] border ${accent ? "bg-primary/5 border-primary/20" : "bg-card border-border/50"}`}>
      <p className={`text-xl font-semibold ${accent ? "text-primary" : "text-foreground"}`}>{formatLocaleNumber(value)}</p>
      <p className="text-[11px] text-text-secondary mt-0.5 leading-tight">{label}</p>
    </div>
  );
}