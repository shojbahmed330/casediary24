import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { ScrollText, RefreshCw, Search } from "lucide-react";
import { ResponsiveTable } from "@/components/cd/ResponsiveTable";
import { useSAAudit } from "@/hooks/useSuperAdminData";

export const Route = createFileRoute("/_authenticated/superadmin/audit")({ component: AuditPage });

type AuditEntry = {
  id: string; admin: { full_name: string | null } | null; action: string;
  target_type: string | null; target_id: string | null;
  metadata: Record<string, unknown>; created_at: string;
};

function AuditPage() {
  const { t } = useTranslation();
  const [search, setSearch] = useState("");
  const [action, setAction] = useState("all");
  const { data, isLoading, isFetching, refetch } = useSAAudit(search, action);

  const actions = useMemo(() => {
    const set = new Set<string>();
    (data ?? []).forEach((e: any) => e.action && set.add(e.action));
    return Array.from(set).sort();
  }, [data]);

  return (
    <div className="space-y-4 pb-20">
      <div className="flex items-start justify-between gap-3">
        <header>
          <h1 className="text-xl font-bold">{t("superadmin.audit.title")}</h1>
          <p className="text-sm text-text-secondary">{t("superadmin.audit.subtitle")}</p>
        </header>
        <button
          type="button"
          onClick={() => refetch()}
          aria-label={t("superadmin.audit.refresh")}
          className="h-11 w-11 shrink-0 inline-flex items-center justify-center rounded-full border border-border hover:bg-secondary transition-colors active:scale-95"
        >
          <RefreshCw className={`w-4 h-4 ${isFetching ? "animate-spin" : ""}`} />
        </button>
      </div>

      <div className="flex flex-col sm:flex-row gap-2">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-text-secondary" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t("superadmin.audit.search")}
            aria-label={t("superadmin.audit.search")}
            className="w-full h-12 pl-9 pr-4 rounded-xl border border-border bg-card shadow-sm outline-none focus:ring-2 focus:ring-primary/20 transition-all"
          />
        </div>
        <select
          value={action}
          onChange={(e) => setAction(e.target.value)}
          aria-label={t("superadmin.audit.filterAction")}
          className="h-12 px-3 rounded-xl border border-border bg-card shadow-sm outline-none focus:ring-2 focus:ring-primary/20 sm:w-56"
        >
          <option value="all">{t("superadmin.audit.allActions")}</option>
          {actions.map((a) => (
            <option key={a} value={a}>{a}</option>
          ))}
        </select>
      </div>

      {isLoading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-20 rounded-xl bg-muted animate-pulse" />
          ))}
        </div>
      ) : (
        <ResponsiveTable
          keyExtractor={(e: any) => e.id}
          data={(data ?? []) as any[]}
          emptyMessage={t("superadmin.audit.empty")}
          columns={[
            {
              header: t("superadmin.audit.when"),
              accessor: (e: any) => (
                <span className="text-xs whitespace-nowrap">{new Date(e.created_at).toLocaleString()}</span>
              ),
            },
            {
              header: t("superadmin.audit.who"),
              accessor: (e: any) => (
                <span className="text-xs font-medium">{e.admin?.full_name ?? t("superadmin.title")}</span>
              ),
            },
            {
              header: t("superadmin.audit.action"),
              accessor: (e: any) => <span className="font-mono text-xs">{e.action}</span>,
            },
            {
              header: t("superadmin.audit.target"),
              accessor: (e: any) => (
                <span className="text-xs">
                  {e.target_type ? `${e.target_type}:${e.target_id?.slice(0, 8)}` : "—"}
                </span>
              ),
            },
            {
              header: t("superadmin.audit.details"),
              accessor: (e: any) => (
                <span className="text-[11px] text-text-secondary font-mono block max-w-xs truncate">
                  {JSON.stringify(e.metadata)}
                </span>
              ),
            },
          ]}
          renderMobileCard={(e: any) => (
            <div className="p-4 space-y-2">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <div className="h-9 w-9 rounded-lg bg-primary/10 text-primary flex items-center justify-center shrink-0">
                    <ScrollText className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="font-mono text-xs font-semibold truncate">{e.action}</p>
                    <p className="text-[11px] text-text-secondary truncate">
                      {e.admin?.full_name ?? t("superadmin.title")}
                    </p>
                  </div>
                </div>
                <span className="text-[10px] text-text-secondary whitespace-nowrap">
                  {new Date(e.created_at).toLocaleString()}
                </span>
              </div>
              <div className="grid gap-2 text-[11px]">
                <div className="flex flex-col gap-0.5 p-2 rounded-lg bg-secondary/30">
                  <span className="text-text-secondary uppercase tracking-wider font-bold text-[9px]">
                    {t("superadmin.audit.target")}
                  </span>
                  <span className="font-medium truncate">
                    {e.target_type ? `${e.target_type}:${e.target_id?.slice(0, 8)}` : "—"}
                  </span>
                </div>
                <div className="flex flex-col gap-0.5 p-2 rounded-lg bg-secondary/30">
                  <span className="text-text-secondary uppercase tracking-wider font-bold text-[9px]">
                    {t("superadmin.audit.details")}
                  </span>
                  <span className="font-mono text-[10px] text-text-secondary break-all line-clamp-3">
                    {JSON.stringify(e.metadata)}
                  </span>
                </div>
              </div>
            </div>
          )}
        />
      )}
    </div>
  );
}
