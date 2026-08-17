import { createFileRoute } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { useSASubs } from "@/hooks/useSuperAdminData";
import { CreditCard, Building2, Calendar, Clock, AlertCircle } from "lucide-react";
import { ResponsiveTable } from "@/components/cd/ResponsiveTable";

export const Route = createFileRoute("/_authenticated/superadmin/subscriptions")({ component: SubscriptionsPage });

function SubscriptionsPage() {
  const { t } = useTranslation();
  const { data, isLoading } = useSASubs();

  return (
    <div className="space-y-4 pb-20">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold">{t("superadmin.subscriptions.title")}</h1>
        <div className="h-8 px-2.5 rounded-full bg-primary/10 text-primary text-xs font-medium flex items-center gap-1.5">
          <CreditCard className="w-3.5 h-3.5" />
          {data?.length ?? 0} {t("superadmin.subscriptions.title")}
        </div>
      </div>

      {isLoading ? (
        <div className="space-y-3">
          {[1, 2, 3].map(i => <div key={i} className="h-24 rounded-xl bg-muted animate-pulse" />)}
        </div>
      ) : (
        <ResponsiveTable
          keyExtractor={(s: any) => s.id}
          data={data ?? []}
          emptyMessage={t("superadmin.subscriptions.empty")}
          columns={[
            {
              header: t("superadmin.subscriptions.firm"),
              accessor: (s: any) => (
                <div className="flex flex-col">
                  <span className="font-semibold">{s.firm?.name}</span>
                  <span className="text-[10px] text-text-secondary font-mono">{s.id.slice(0, 8)}</span>
                </div>
              ),
            },
            {
              header: t("superadmin.subscriptions.status"),
              accessor: (s: any) => (
                <span className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full ${
                  s.status === 'active' ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'
                }`}>
                  {s.status}
                </span>
              ),
            },
            {
              header: t("superadmin.subscriptions.plan"),
              accessor: (s: any) => (
                <div className="flex flex-col">
                  <span className="font-medium text-xs uppercase">{s.plan_id}</span>
                  <span className="text-[10px] text-text-secondary">{s.interval}</span>
                </div>
              ),
            },
            {
              header: t("superadmin.subscriptions.expiry"),
              accessor: (s: any) => (
                <div className="flex items-center gap-1.5 text-text-secondary text-xs">
                  <Calendar className="w-3.5 h-3.5" />
                  {s.current_period_end ? new Date(s.current_period_end).toLocaleDateString() : '—'}
                </div>
              ),
            },
          ]}
          renderMobileCard={(s: any) => (
            <div className="p-4 space-y-3">
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
                    <Building2 className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="font-semibold text-foreground truncate">{s.firm?.name}</h3>
                    <div className="mt-0.5">
                      <span className={`text-[9px] font-bold uppercase px-1.5 py-0.5 rounded ${
                        s.status === 'active' ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'
                      }`}>
                        {s.status}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2 text-[11px]">
                <div className="flex flex-col gap-1 p-2 rounded-lg bg-secondary/30">
                  <span className="text-text-secondary uppercase tracking-wider font-bold text-[9px]">Plan</span>
                  <span className="font-medium uppercase">{s.plan_id} ({s.interval})</span>
                </div>
                <div className="flex flex-col gap-1 p-2 rounded-lg bg-secondary/30">
                  <span className="text-text-secondary uppercase tracking-wider font-bold text-[9px]">Expires</span>
                  <span className="font-medium">{s.current_period_end ? new Date(s.current_period_end).toLocaleDateString() : '—'}</span>
                </div>
              </div>
            </div>
          )}
        />
      )}
    </div>
  );
}


function StatusBadge({ status }: { status: string }) {
  const cls =
    status === "active"
      ? "bg-emerald-100 text-emerald-800"
      : status === "trialing" || status === "trial"
        ? "bg-blue-100 text-blue-800"
        : status === "past_due"
          ? "bg-amber-100 text-amber-800"
          : "bg-rose-100 text-rose-800";

  return <span className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full ${cls}`}>{status}</span>;
}

function SubscriptionActions({
  sub,
  onAssign,
  onExtend,
}: {
  sub: Sub;
  onAssign: () => void;
  onExtend: () => void;
}) {
  const { t } = useTranslation();
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button className="h-10 w-10 inline-flex items-center justify-center rounded-full hover:bg-secondary transition-colors active:scale-95">
          <MoreVertical className="w-4 h-4" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        <DropdownMenuItem onClick={onAssign}>
          <CreditCard className="w-4 h-4 mr-2 text-primary" />
          {t("superadmin.subs.assignPlan")}
        </DropdownMenuItem>
        <DropdownMenuItem onClick={onExtend}>
          <Gift className="w-4 h-4 mr-2 text-emerald-500" />
          {t("superadmin.subs.extendTrial")}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
