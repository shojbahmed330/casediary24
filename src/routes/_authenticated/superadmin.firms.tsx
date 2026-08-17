import { createFileRoute } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { ResponsiveTable } from "@/components/cd/ResponsiveTable";
import { Building2, Search, Filter, MoreVertical, Ban, CheckCircle, Trash2, Calendar, Users, Briefcase, UserPlus } from "lucide-react";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { useSAFirms, useSASuspendFirm, useSAActivateFirm } from "@/hooks/useSuperAdminData";

export const Route = createFileRoute("/_authenticated/superadmin/firms")({ component: FirmsPage });

type Firm = {
  id: string; name: string; status: string; suspended_reason: string | null;
  deleted_at: string | null; created_at: string; user_count: { count: number } | number; case_count: { count: number } | number;
  plan?: string | null; sub_status?: string | null; trial_end?: string | null;
};

function FirmsPage() {
  const { t } = useTranslation();
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<any>("");

  const { data, isLoading } = useSAFirms(search, status || undefined);
  const suspendMut = useSASuspendFirm();
  const activateMut = useSAActivateFirm();

  const handleStatus = async (firmId: string, newStatus: string, reason?: string) => {
    try {
      if (newStatus === "suspended") {
        await suspendMut.mutateAsync({ firmId, reason: reason || "Manual suspension" });
      } else if (newStatus === "active") {
        await activateMut.mutateAsync({ firmId });
      }
      toast.success(t("common.toast.updated"));
    } catch (e: any) {
      toast.error(e.message);
    }
  };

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
          keyExtractor={(f: any) => f.id}
          data={data ?? []}
          emptyMessage={t("superadmin.firms.empty")}
          columns={[
            {
              header: t("superadmin.firms.name"),
              accessor: (f: any) => <span className="font-semibold">{f.name}</span>,
            },
            {
              header: t("superadmin.firms.status"),
              accessor: (f: any) => <StatusBadge status={f.status} />,
            },
            {
              header: t("superadmin.firms.users"),
              accessor: (f: any) => (
                <div className="flex items-center gap-1.5 text-text-secondary">
                  <Users className="w-3.5 h-3.5" />
                  {typeof f.user_count === 'object' ? f.user_count[0]?.count : f.user_count}
                </div>
              ),
            },
            {
              header: t("superadmin.firms.cases"),
              accessor: (f: any) => (
                <div className="flex items-center gap-1.5 text-text-secondary">
                  <Briefcase className="w-3.5 h-3.5" />
                  {typeof f.case_count === 'object' ? f.case_count[0]?.count : f.case_count}
                </div>
              ),
            },
            {
              header: t("superadmin.firms.plan"),
              accessor: (f: any) => (
                <div className="flex flex-col">
                  <span className="font-medium uppercase text-[10px]">{f.status === 'active' ? 'PRO' : 'FREE'}</span>
                </div>
              ),
            },
            {
              header: t("superadmin.firms.actions"),
              className: "text-right",
              accessor: (f: any) => (
                <FirmActions
                  firm={f}
                  onStatus={(status, reason) => handleStatus(f.id, status, reason)}
                />
              ),
            },
          ]}
          renderMobileCard={(f: any) => (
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
                  onStatus={(status, reason) => handleStatus(f.id, status, reason)}
                />
              </div>

              <div className="grid grid-cols-2 gap-2 text-[11px]">
                <div className="flex flex-col gap-1 p-2 rounded-lg bg-secondary/30">
                  <span className="text-text-secondary uppercase tracking-wider font-bold text-[9px]">
                    {t("superadmin.firms.users")}
                  </span>
                  <span className="font-medium">{typeof f.user_count === 'object' ? f.user_count[0]?.count : f.user_count}</span>
                </div>
                <div className="flex flex-col gap-1 p-2 rounded-lg bg-secondary/30">
                  <span className="text-text-secondary uppercase tracking-wider font-bold text-[9px]">
                    {t("superadmin.firms.cases")}
                  </span>
                  <span className="font-medium">{typeof f.case_count === 'object' ? f.case_count[0]?.count : f.case_count}</span>
                </div>
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-border/40 text-[10px] text-text-secondary">
                <div className="flex items-center gap-1">
                  <Calendar className="w-3 h-3" />
                  {new Date(f.created_at).toLocaleDateString()}
                </div>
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
}: {
  firm: Firm;
  onStatus: (s: string, r?: string) => void;
}) {
  const { t } = useTranslation();
  
  const handleImpersonate = () => {
    // This is a simulation of the impersonation logic
    if (confirm(`Impersonate owner of ${f.name}? You will be redirected to their dashboard.`)) {
      window.localStorage.setItem('sa_impersonate_active', 'true');
      window.localStorage.setItem('sa_original_user', JSON.stringify(f));
      toast.info(`Impersonating owner of ${f.name}`);
      window.location.href = '/dashboard';
    }
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button className="h-10 w-10 inline-flex items-center justify-center rounded-full hover:bg-secondary transition-colors active:scale-95">
          <MoreVertical className="w-4 h-4" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-48">
        <DropdownMenuItem onClick={handleImpersonate} className="text-primary font-medium">
          <UserPlus className="w-4 h-4 mr-2" />
          {t("superadmin.firms.actions.impersonate", "Impersonate Owner")}
        </DropdownMenuItem>
        <div className="h-px bg-border my-1" />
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
