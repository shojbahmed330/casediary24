import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { supabase } from "@/lib/supabase";
import { toast } from "sonner";
import { ResponsiveTable } from "@/components/cd/ResponsiveTable";
import { Building2, Search, Filter, MoreVertical, Ban, CheckCircle, Trash2, RefreshCw, Briefcase, Users, Star, Calendar } from "lucide-react";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";


export const Route = createFileRoute("/_authenticated/superadmin/firms")({ component: FirmsPage });

type Firm = {
  id: string; name: string; status: string; suspended_reason: string | null;
  deleted_at: string | null; created_at: string; user_count: number; case_count: number;
  plan: string | null; sub_status: string | null; trial_end: string | null;
};

function FirmsPage() {
  const { t } = useTranslation();
  const qc = useQueryClient();
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<string>("");

  const { data, isLoading } = useQuery({
    queryKey: ["sa-firms", search, status],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("sa_list_firms", {
        p_search: search || null,
        p_status: status || null,
      });
      if (error) throw error;
      return (data ?? []) as Firm[];
    },
  });

  const setStatusMut = useMutation({
    mutationFn: async (vars: { id: string; status: string; reason?: string }) => {
      const { error } = await supabase.rpc("sa_set_firm_status", {
        p_firm_id: vars.id, p_status: vars.status, p_reason: vars.reason ?? null,
      });
      if (error) throw error;
    },
    onSuccess: () => { toast.success(t("common.toast.updated")); qc.invalidateQueries({ queryKey: ["sa-firms"] }); },
    onError: (e: Error) => toast.error(e.message),
  });

  const restoreMut = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.rpc("sa_restore_firm", { p_firm_id: id });
      if (error) throw error;
    },
    onSuccess: () => { toast.success(t("common.toast.restored")); qc.invalidateQueries({ queryKey: ["sa-firms"] }); },
    onError: (e: Error) => toast.error(e.message),
  });

  const hardDelete = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.rpc("sa_hard_delete_firm", { p_firm_id: id });
      if (error) throw error;
    },
    onSuccess: () => { toast.success(t("common.toast.deleted")); qc.invalidateQueries({ queryKey: ["sa-firms"] }); },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <div className="space-y-4 pb-20">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold">{t("superadmin.firms.title")}</h1>
        <div className="h-8 px-2.5 rounded-full bg-primary/10 text-primary text-xs font-medium flex items-center gap-1.5">
          <Building2 className="w-3.5 h-3.5" />
          {data?.length ?? 0} {t("superadmin.firms.title")}
        </div>
      </div>

      <div className="flex gap-2 flex-wrap">
        <div className="flex-1 min-w-[200px] relative">
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t("superadmin.firms.search")}
            className="w-full h-12 pl-10 pr-4 rounded-xl border border-border bg-card shadow-sm focus:ring-2 focus:ring-primary/20 transition-all outline-none"
          />
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-text-secondary" />
        </div>
        <div className="relative">
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            className="h-12 pl-10 pr-8 rounded-xl border border-border bg-card shadow-sm appearance-none outline-none focus:ring-2 focus:ring-primary/20 transition-all"
          >
            <option value="">{t("superadmin.firms.all")}</option>
            <option value="active">{t("superadmin.firms.active")}</option>
            <option value="suspended">{t("superadmin.firms.suspended")}</option>
            <option value="deleted">{t("superadmin.firms.deleted")}</option>
          </select>
          <Filter className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-text-secondary" />
        </div>
      </div>

      {isLoading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-24 rounded-xl bg-muted animate-pulse" />
          ))}
        </div>
      ) : (
        <ResponsiveTable
          keyExtractor={(f) => f.id}
          data={data ?? []}
          emptyMessage={t("superadmin.firms.empty")}
          columns={[
            {
              header: t("superadmin.firms.name"),
              accessor: (f) => <span className="font-semibold">{f.name}</span>,
            },
            {
              header: t("superadmin.firms.status"),
              accessor: (f) => <StatusBadge status={f.status} />,
            },
            {
              header: t("superadmin.firms.users"),
              accessor: (f) => (
                <div className="flex items-center gap-1.5 text-text-secondary">
                  <Users className="w-3.5 h-3.5" />
                  {f.user_count}
                </div>
              ),
            },
            {
              header: t("superadmin.firms.cases"),
              accessor: (f) => (
                <div className="flex items-center gap-1.5 text-text-secondary">
                  <Briefcase className="w-3.5 h-3.5" />
                  {f.case_count}
                </div>
              ),
            },
            {
              header: t("superadmin.firms.plan"),
              accessor: (f) => (
                <div className="flex flex-col">
                  <span className="font-medium">{f.plan ?? "—"}</span>
                  <span className="text-[10px] text-text-secondary uppercase tracking-tight">{f.sub_status ?? ""}</span>
                </div>
              ),
            },
            {
              header: t("superadmin.firms.actions"),
              className: "text-right",
              accessor: (f) => (
                <FirmActions
                  firm={f}
                  onStatus={(status, reason) => setStatusMut.mutate({ id: f.id, status, reason })}
                  onRestore={() => restoreMut.mutate(f.id)}
                  onHardDelete={() => hardDelete.mutate(f.id)}
                />
              ),
            },
          ]}
          renderMobileCard={(f) => (
            <div className="p-4 space-y-3">
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
                    <Building2 className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="font-semibold text-foreground truncate">{f.name}</h3>
                    <div className="mt-0.5">
                      <StatusBadge status={f.status} />
                    </div>
                  </div>
                </div>
                <FirmActions
                  firm={f}
                  onStatus={(status, reason) => setStatusMut.mutate({ id: f.id, status, reason })}
                  onRestore={() => restoreMut.mutate(f.id)}
                  onHardDelete={() => hardDelete.mutate(f.id)}
                />
              </div>

              <div className="grid grid-cols-3 gap-2 text-[11px]">
                <div className="flex flex-col gap-1 p-2 rounded-lg bg-secondary/30">
                  <span className="text-text-secondary uppercase tracking-wider font-bold text-[9px]">
                    {t("superadmin.firms.users")}
                  </span>
                  <span className="font-medium">{f.user_count}</span>
                </div>
                <div className="flex flex-col gap-1 p-2 rounded-lg bg-secondary/30">
                  <span className="text-text-secondary uppercase tracking-wider font-bold text-[9px]">
                    {t("superadmin.firms.cases")}
                  </span>
                  <span className="font-medium">{f.case_count}</span>
                </div>
                <div className="flex flex-col gap-1 p-2 rounded-lg bg-secondary/30">
                  <span className="text-text-secondary uppercase tracking-wider font-bold text-[9px]">
                    {t("superadmin.firms.plan")}
                  </span>
                  <span className="font-medium truncate">{f.plan ?? "—"}</span>
                </div>
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-border/40 text-[10px] text-text-secondary">
                <div className="flex items-center gap-1">
                  <Calendar className="w-3 h-3" />
                  {new Date(f.created_at).toLocaleDateString()}
                </div>
                {f.trial_end && (
                  <div className="flex items-center gap-1 text-amber-600 font-medium">
                    Trial ends {new Date(f.trial_end).toLocaleDateString()}
                  </div>
                )}
              </div>
            </div>
          )}
        />
      )}
    </div>
  );
}

function FirmActions({
  firm: f,
  onStatus,
  onRestore,
  onHardDelete,
}: {
  firm: Firm;
  onStatus: (s: string, r?: string) => void;
  onRestore: () => void;
  onHardDelete: () => void;
}) {
  const { t } = useTranslation();
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button className="h-10 w-10 inline-flex items-center justify-center rounded-full hover:bg-secondary transition-colors active:scale-95">
          <MoreVertical className="w-4 h-4" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-48">
        {f.status === "active" && (
          <DropdownMenuItem
            className="text-destructive"
            onClick={() => {
              const reason = prompt(t("superadmin.firms.suspendReason")) ?? "";
              if (!confirm(t("superadmin.firms.confirmSuspend"))) return;
              onStatus("suspended", reason);
            }}
          >
            <Ban className="w-4 h-4 mr-2" />
            {t("superadmin.firms.suspend")}
          </DropdownMenuItem>
        )}
        {f.status === "suspended" && (
          <DropdownMenuItem className="text-primary" onClick={() => onStatus("active")}>
            <CheckCircle className="w-4 h-4 mr-2" />
            {t("superadmin.firms.activate")}
          </DropdownMenuItem>
        )}
        {f.status !== "deleted" && (
          <DropdownMenuItem
            className="text-destructive"
            onClick={() => {
              if (!confirm(t("superadmin.firms.confirmDelete"))) return;
              onStatus("deleted");
            }}
          >
            <Trash2 className="w-4 h-4 mr-2" />
            {t("superadmin.firms.softDelete")}
          </DropdownMenuItem>
        )}
        {f.status === "deleted" && (
          <>
            <DropdownMenuItem className="text-primary" onClick={onRestore}>
              <RefreshCw className="w-4 h-4 mr-2" />
              {t("superadmin.firms.restore")}
            </DropdownMenuItem>
            <DropdownMenuItem
              className="text-destructive"
              onClick={() => {
                if (!confirm(t("superadmin.firms.confirmHardDelete"))) return;
                onHardDelete();
              }}
            >
              <Trash2 className="w-4 h-4 mr-2" />
              {t("superadmin.firms.hardDelete")}
            </DropdownMenuItem>
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}



function StatusBadge({ status }: { status: string }) {
  const cls = status === "active" ? "bg-emerald-100 text-emerald-800" :
              status === "suspended" ? "bg-amber-100 text-amber-800" :
              "bg-rose-100 text-rose-800";
  return <span className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full ${cls}`}>{status}</span>;
}


function ActionBtn({ children, onClick, variant = "default" }: { children: React.ReactNode; onClick: () => void; variant?: "default" | "primary" | "danger" }) {
  const cls = variant === "danger" ? "bg-destructive/10 text-destructive hover:bg-destructive/20" :
              variant === "primary" ? "bg-primary text-white hover:bg-primary/90" :
              "bg-secondary hover:bg-secondary/70";
  return <button onClick={onClick} className={`text-xs px-2.5 py-1 rounded-md ${cls}`}>{children}</button>;
}