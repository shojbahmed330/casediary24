import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, Activity, Filter, RefreshCw } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/contexts/AuthContext";
import { Avatar } from "@/components/cd/Avatar";
import { LoadingSpinner } from "@/components/cd/LoadingSpinner";
import { EmptyState } from "@/components/cd/EmptyState";
import { relativeTime, formatLocaleDate } from "@/utils/formatLocale";

export const Route = createFileRoute("/_authenticated/settings/audit")({
  component: AuditLogPage,
});

const TYPES = ["all", "case", "client", "document", "hearing", "team", "auth", "billing"] as const;
type FilterType = (typeof TYPES)[number];

function AuditLogPage() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const [filter, setFilter] = useState<FilterType>("all");
  const [days, setDays] = useState(7);

  const { data, isLoading, refetch, isFetching } = useQuery({
    queryKey: ["audit-log", user?.firm_id, filter, days],
    enabled: !!user?.firm_id,
    queryFn: async () => {
      const since = new Date(Date.now() - days * 86400_000).toISOString();
      let q = supabase
        .from("activity_log")
        .select("id, action_type, entity_type, entity_name, description, metadata, created_at, user_id, user_profiles:user_id(full_name, avatar_url)")
        .eq("firm_id", user!.firm_id!)
        .gte("created_at", since)
        .order("created_at", { ascending: false })
        .limit(200);
      if (filter !== "all") q = q.ilike("action_type", `${filter}%`);
      const { data, error } = await q;
      if (error) throw error;
      return data ?? [];
    },
  });

  return (
    <div className="-mx-4 -mt-4 md:mx-0 md:mt-0">
      <div className="bg-primary text-primary-foreground p-4 md:rounded-2xl flex items-center gap-2">
        <Link to="/settings" className="p-2 -ml-2"><ArrowLeft className="h-5 w-5" /></Link>
        <Activity className="h-5 w-5" />
        <h2 className="text-base font-semibold flex-1">{t("audit.title", { defaultValue: "Audit log" })}</h2>
        <button onClick={() => refetch()} disabled={isFetching} className="p-2">
          <RefreshCw className={`h-5 w-5 ${isFetching ? "animate-spin" : ""}`} />
        </button>
      </div>

      <div className="p-4 space-y-4 md:p-0 md:mt-4">
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          <Filter className="h-4 w-4 text-text-secondary shrink-0" />
          {TYPES.map((tp) => (
            <button
              key={tp}
              onClick={() => setFilter(tp)}
              className={`px-3 py-1.5 text-xs rounded-full whitespace-nowrap min-h-[36px] ${
                filter === tp ? "bg-primary text-primary-foreground" : "bg-secondary text-text-secondary"
              }`}
            >
              {t(`audit.filter.${tp}`, { defaultValue: tp })}
            </button>
          ))}
        </div>
        <div className="flex gap-2">
          {[1, 7, 30, 90].map((d) => (
            <button
              key={d}
              onClick={() => setDays(d)}
              className={`px-3 py-1.5 text-xs rounded-md ${days === d ? "bg-primary/10 text-primary border border-primary/40" : "border border-border text-text-secondary"}`}
            >
              {t("audit.lastDays", { defaultValue: "{{n}}d", n: d })}
            </button>
          ))}
        </div>

        {isLoading ? (
          <div className="flex justify-center py-12"><LoadingSpinner /></div>
        ) : !data || data.length === 0 ? (
          <EmptyState icon={<Activity className="h-6 w-6" />} title={t("audit.empty", { defaultValue: "No activity in this range." })} />
        ) : (
          <ul className="space-y-2">
            {data.map((row: any) => {
              const userName = row.user_profiles?.full_name ?? t("audit.system", { defaultValue: "System" });
              return (
                <li key={row.id} className="bg-card border border-border rounded-xl p-3 flex items-start gap-3">
                  <Avatar name={userName} src={row.user_profiles?.avatar_url} size="sm" />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-sm font-medium text-foreground">
                        <span className="text-text-secondary">{userName}</span>{" "}
                        {t(`audit.action.${row.action_type}`, { defaultValue: row.action_type.replace(/_/g, " ") })}
                      </p>
                      <span className="text-[11px] text-text-secondary whitespace-nowrap" title={formatLocaleDate(row.created_at)}>
                        {relativeTime(row.created_at)}
                      </span>
                    </div>
                    {row.entity_name && <p className="text-xs text-text-secondary mt-0.5 truncate">{row.entity_type}: {row.entity_name}</p>}
                    {row.description && <p className="text-xs text-text-secondary mt-0.5">{row.description}</p>}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}