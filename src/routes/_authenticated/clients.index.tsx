import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Plus, Search, Users, X } from "lucide-react";
import { useTranslation } from "react-i18next";
import { PageHeader } from "@/components/cd/PageHeader";
import { EmptyState } from "@/components/cd/EmptyState";
import { LoadingSpinner } from "@/components/cd/LoadingSpinner";
import { Button } from "@/components/cd/Button";
import { Input } from "@/components/cd/Input";
import { ClientCard } from "@/components/clients/ClientCard";
import { AddClientSheet } from "@/components/clients/AddClientSheet";
import {
  useClientsList, useClientStats, type FilterKey, type SortKey,
} from "@/hooks/useClients";
import { formatLocaleNumber } from "@/utils/formatLocale";

export const Route = createFileRoute("/_authenticated/clients/")({
  component: ClientsListPage,
});

const FILTERS: FilterKey[] = ["all","active","inactive","vip","portal","mine"];
const SORTS: SortKey[] = ["recent","name_asc","name_desc","activity"];

function ClientsListPage() {
  const { t } = useTranslation();
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<FilterKey>("all");
  const [sort, setSort] = useState<SortKey>("recent");
  const [open, setOpen] = useState(false);

  const stats = useClientStats();
  const list = useClientsList({ search, filter, sort });
  const rows = (list.data?.pages ?? []).flat();

  return (
    <div>
      <PageHeader
        title={t("clients.mgmt")}
        subtitle={t("clients.subtitle")}
        action={
          <Button size="sm" onClick={() => setOpen(true)}>
            <Plus className="h-4 w-4" />
            <span className="hidden sm:inline">{t("clients.addShort")}</span>
          </Button>
        }
      />

      {/* Stats */}
      <div className="grid grid-cols-3 gap-2 mb-4">
        <StatBox label={t("clients.stats.total")} value={stats.data?.total ?? 0} />
        <StatBox label={t("clients.stats.activeCases")} value={stats.data?.activeCases ?? 0} />
        <StatBox label={t("clients.stats.dues")} value={stats.data?.dues ?? 0} />
      </div>

      {/* Search */}
      <div className="mb-3">
        <Input
          placeholder={t("clients.search")}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          leadingIcon={<Search className="h-4 w-4" />}
          trailingIcon={search ? (
            <button onClick={() => setSearch("")} aria-label={t("clients.searchClear")}>
              <X className="h-4 w-4" />
            </button>
          ) : undefined}
        />
      </div>

      {/* Filters */}
      <div className="flex gap-2 overflow-x-auto pb-2 -mx-1 px-1 mb-2">
        {FILTERS.map((f) => (
          <button key={f} onClick={() => setFilter(f)}
            className={`shrink-0 h-9 px-3 rounded-full text-sm border whitespace-nowrap ${
              filter === f ? "bg-primary text-primary-foreground border-primary" : "bg-card text-foreground border-border"
            }`}>
            {t(`clients.filters.${f}`)}
          </button>
        ))}
      </div>

      {/* Sort */}
      <div className="flex items-center justify-between text-xs text-text-secondary mb-3">
        <span>{formatLocaleNumber(rows.length)} {t("clients.title")}</span>
        <select value={sort} onChange={(e) => setSort(e.target.value as SortKey)}
          className="bg-transparent border border-border rounded-md h-8 px-2 text-foreground">
          {SORTS.map((s) => (
            <option key={s} value={s}>{t(`clients.sort.${s === "name_asc" ? "nameAsc" : s === "name_desc" ? "nameDesc" : s}`)}</option>
          ))}
        </select>
      </div>

      {/* List */}
      {list.isLoading ? (
        <div className="flex justify-center py-12"><LoadingSpinner /></div>
      ) : rows.length === 0 ? (
        search ? (
          <EmptyState
            icon={<Search className="h-7 w-7" />}
            title={t("clients.emptySearch.title")}
            description={t("clients.emptySearch.desc", { q: search })}
          />
        ) : (
          <EmptyState
            icon={<Users className="h-7 w-7" />}
            title={t("clients.empty.title")}
            description={t("clients.empty.desc")}
            action={<Button onClick={() => setOpen(true)}><Plus className="h-4 w-4" />{t("clients.empty.cta")}</Button>}
          />
        )
      ) : (
        <div className="space-y-2">
          {rows.map((c) => <ClientCard key={c.id} c={c} />)}
          {list.hasNextPage && (
            <div className="flex justify-center pt-3">
              <Button variant="ghost" size="sm" onClick={() => list.fetchNextPage()} loading={list.isFetchingNextPage}>
                {t("common.loadMore", { defaultValue: "Load more" })}
              </Button>
            </div>
          )}
        </div>
      )}

      <AddClientSheet open={open} onOpenChange={setOpen} />
    </div>
  );
}

function StatBox({ label, value }: { label: string; value: number }) {
  return (
    <div className="bg-card rounded-xl p-3 shadow-[var(--shadow-card)]">
      <p className="text-xl font-semibold text-foreground">{formatLocaleNumber(value)}</p>
      <p className="text-[11px] text-text-secondary mt-0.5 leading-tight">{label}</p>
    </div>
  );
}