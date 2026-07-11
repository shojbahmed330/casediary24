import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Plus, Search, Users, X, WifiOff, MousePointerSquareDashed, Briefcase, AlertCircle } from "lucide-react";
import { useTranslation } from "react-i18next";
import { PageHeader } from "@/components/cd/PageHeader";
import { LoadingSpinner } from "@/components/cd/LoadingSpinner";
import { Button } from "@/components/cd/Button";
import { Input } from "@/components/cd/Input";
import { FirstRunTip } from "@/components/cd/FirstRunTip";
import { ClientCard, ClientCardSkeleton } from "@/components/clients/ClientCard";
import { ClientsFilterSheet } from "@/components/clients/ClientsFilterSheet";
import { AddClientSheet } from "@/components/clients/AddClientSheet";
import {
  useClientsList, useClientStats, type FilterKey, type SortKey,
} from "@/hooks/useClients";
import { formatLocaleNumber } from "@/utils/formatLocale";
import { useOnlineStatus } from "@/hooks/useOnlineStatus";

export const Route = createFileRoute("/_authenticated/clients/")({
  component: ClientsListPage,
});

// CL2: only 4 quick chips in mobile row, rest live in ClientsFilterSheet
const QUICK_FILTERS: FilterKey[] = ["all","active","vip","mine"];

function ClientsListPage() {
  const { t } = useTranslation();
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<FilterKey>("all");
  const [sort, setSort] = useState<SortKey>("recent");
  const [open, setOpen] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const selectable = selectedIds.length > 0;
  const { isOnline } = useOnlineStatus();

  const stats = useClientStats();
  const list = useClientsList({ search, filter, sort });
  const rows = (list.data?.pages ?? []).flat();

  const toggleSelect = (id: string) =>
    setSelectedIds((cur) => cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id]);

  return (
    <div className="pb-28">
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

      {/* CL12: offline cached banner */}
      {!isOnline && (
        <div className="mb-3 flex items-center gap-2 px-3 py-2 rounded-lg bg-amber-500/10 border border-amber-500/30 text-amber-700 dark:text-amber-300 text-xs">
          <WifiOff className="h-3.5 w-3.5 shrink-0" />
          <span className="flex-1">{t("clients.offlineCached", { defaultValue: "You're offline — showing cached clients." })}</span>
          {list.dataUpdatedAt ? (
            <span className="opacity-70 tabular-nums">
              {new Date(list.dataUpdatedAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
            </span>
          ) : null}
        </div>
      )}

      <FirstRunTip
        id="clients-intro-v1"
        title={t("coach.clients.title", { defaultValue: "All client info in one place" })}
        body={t("coach.clients.body", { defaultValue: "Phone, address and linked cases together. Use the ➕ button to add a new client." })}
      />

      {/* CL5: compact stats strip — tap Total/Active to filter, Dues shown only when > 0 */}
      <div className="flex items-center justify-between gap-2 mb-3 px-3 py-2 rounded-xl border border-border bg-card">
        <div className="flex items-center gap-3 text-sm min-w-0">
          <button
            onClick={() => setFilter("all")}
            className={`inline-flex items-center gap-1.5 rounded-md px-1 -mx-1 transition ${filter === "all" ? "text-primary" : "text-foreground"}`}
          >
            <Users className="h-3.5 w-3.5 text-primary shrink-0" />
            <span className="font-semibold tabular-nums">{formatLocaleNumber(stats.data?.total ?? 0)}</span>
            <span className="text-muted-foreground text-xs">{t("clients.stats.total")}</span>
          </button>
          <span className="text-border">·</span>
          <button
            onClick={() => setFilter("active")}
            className={`inline-flex items-center gap-1.5 rounded-md px-1 -mx-1 transition ${filter === "active" ? "text-primary" : "text-foreground"}`}
          >
            <Briefcase className="h-3.5 w-3.5 text-accent-foreground shrink-0" />
            <span className="font-semibold tabular-nums">{formatLocaleNumber(stats.data?.activeCases ?? 0)}</span>
            <span className="text-muted-foreground text-xs hidden sm:inline">{t("clients.stats.activeCases")}</span>
          </button>
        </div>
        {(stats.data?.dues ?? 0) > 0 && (
          <span className="inline-flex items-center gap-1.5 px-2 h-7 rounded-full bg-amber-500/15 text-amber-700 dark:text-amber-300 text-xs font-semibold shrink-0">
            <AlertCircle className="h-3.5 w-3.5" />
            <span className="tabular-nums">{formatLocaleNumber(stats.data?.dues ?? 0)}</span>
            <span>{t("clients.stats.dues")}</span>
          </span>
        )}
      </div>

      {/* CL3: sticky search + CL4: filter sheet */}
      <div className="sticky top-0 z-20 -mx-4 px-4 pt-2 pb-2 mb-2 bg-background/95 backdrop-blur-sm border-b border-border/40">
        <div className="flex items-center gap-2">
          <div className="flex-1">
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
          <ClientsFilterSheet filter={filter} sort={sort} onFilter={setFilter} onSort={setSort} />
        </div>

        <div className="flex gap-1.5 overflow-x-auto pt-2 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
          {QUICK_FILTERS.map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`shrink-0 h-8 px-3 rounded-full text-xs font-medium border whitespace-nowrap transition ${
                filter === f ? "bg-primary text-primary-foreground border-primary" : "bg-card text-foreground border-border"
              }`}
            >
              {t(`clients.filters.${f}`)}
            </button>
          ))}
        </div>
      </div>

      {selectable && (
        <div className="flex items-center justify-between text-xs mb-3">
          <span className="text-muted-foreground flex items-center gap-1">
            <MousePointerSquareDashed className="h-3 w-3" />
            {t("clients.bulkHint", { defaultValue: "Tap clients to select." })}
          </span>
          <button onClick={() => setSelectedIds([])} className="text-primary font-semibold">
            {t("common.clear", { defaultValue: "Clear" })} ({selectedIds.length})
          </button>
        </div>
      )}

      {/* List */}
      {list.isLoading ? (
        <div className="space-y-2">{Array.from({ length: 6 }).map((_, i) => <ClientCardSkeleton key={i} />)}</div>
      ) : rows.length === 0 ? (
        // CL9: branded illustration empty state
        <div className="text-center py-12 px-4">
          <div className="relative mx-auto h-32 w-32 mb-5">
            <div className="absolute inset-0 rounded-full opacity-20" style={{ background: "radial-gradient(circle, var(--primary) 0%, transparent 70%)" }} />
            <div className="relative h-full w-full rounded-full bg-primary/10 flex items-center justify-center ring-4 ring-primary/5">
              {search ? <Search className="h-14 w-14 text-primary" /> : <Users className="h-14 w-14 text-primary" />}
            </div>
          </div>
          <h3 className="text-xl font-bold text-foreground mb-2">
            {search ? t("clients.emptySearch.title") : t("clients.empty.title")}
          </h3>
          <p className="text-sm text-muted-foreground max-w-xs mx-auto mb-6">
            {search ? t("clients.emptySearch.desc", { q: search }) : t("clients.empty.desc")}
          </p>
          {!search && (
            <Button onClick={() => setOpen(true)} className="min-w-[200px]">
              <Plus className="h-4 w-4" />{t("clients.empty.cta")}
            </Button>
          )}
        </div>
      ) : (
        <div className="space-y-2">
          {rows.map((c) => (
            <ClientCard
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
      )}

      <AddClientSheet open={open} onOpenChange={setOpen} />
    </div>
  );
}

function StatBox({ label, value, onClick, active }: { label: string; value: number; onClick?: () => void; active?: boolean }) {
  const Comp: any = onClick ? "button" : "div";
  return (
    <Comp
      onClick={onClick}
      className={`text-left bg-card rounded-xl p-3 shadow-[var(--shadow-card)] transition active:scale-[0.97] ${active ? "ring-2 ring-primary/60" : ""}`}
    >
      <p className="text-xl font-semibold text-foreground tabular-nums truncate">{formatLocaleNumber(value)}</p>
      <p className="text-[11px] text-text-secondary mt-0.5 leading-tight truncate">{label}</p>
    </Comp>
  );
}