import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { supabase } from "@/lib/supabase";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/cd/Input";
import { Button } from "@/components/cd/Button";
import { ResponsiveTable } from "@/components/cd/ResponsiveTable";
import { Search, Filter, ShieldCheck, Clock, Calendar, MoreVertical, CreditCard, Gift } from "lucide-react";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";


export const Route = createFileRoute("/_authenticated/superadmin/subscriptions")({ component: SubsPage });

type Sub = {
  id: string; firm_id: string; plan: string | null; status: string;
  trial_end: string | null; current_period_end: string | null;
  firm_profiles: { name: string } | null;
};

function SubsPage() {
  const { t } = useTranslation();
  const qc = useQueryClient();
  const [filter, setFilter] = useState("");
  const [assignFor, setAssignFor] = useState<Sub | null>(null);
  const [assignPlan, setAssignPlan] = useState("basic");
  const [assignMonths, setAssignMonths] = useState("1");
  const [extendFor, setExtendFor] = useState<Sub | null>(null);
  const [extendDays, setExtendDays] = useState("14");

  const { data, isLoading } = useQuery({
    queryKey: ["sa-subs", filter],
    queryFn: async () => {
      let q = supabase.from("subscriptions").select("id, firm_id, plan, status, trial_end, current_period_end, firm_profiles(name)").order("created_at", { ascending: false });
      if (filter === "active") q = q.eq("status", "active");
      if (filter === "trial") q = q.not("trial_end", "is", null);
      if (filter === "expired") q = q.eq("status", "expired");
      const { data, error } = await q;
      if (error) throw error;
      return (data ?? []) as unknown as Sub[];
    },
  });

  const rpc = useMutation({
    mutationFn: async (vars: { name: string; args: Record<string, unknown> }) => {
      const { error } = await supabase.rpc(vars.name, vars.args);
      if (error) throw error;
    },
    onSuccess: () => { toast.success(t("common.toast.updated")); qc.invalidateQueries({ queryKey: ["sa-subs"] }); },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <div className="space-y-4 pb-20">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold">{t("superadmin.subs.title")}</h1>
        <div className="flex items-center gap-2">
          <div className="relative hidden sm:block">
            <Filter className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-text-secondary" />
            <select
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              className="h-10 pl-9 pr-8 rounded-xl border border-border bg-card text-sm font-medium appearance-none focus:ring-2 focus:ring-primary/20 outline-none transition-all shadow-sm"
            >
              <option value="">{t("superadmin.subs.all")}</option>
              <option value="active">{t("superadmin.subs.active")}</option>
              <option value="trial">{t("superadmin.subs.trial")}</option>
              <option value="expired">{t("superadmin.subs.expired")}</option>
            </select>
          </div>
        </div>
      </div>

      {/* Mobile Filter */}
      <div className="sm:hidden overflow-x-auto pb-2 -mx-1 flex gap-2">
        {["", "active", "trial", "expired"].map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`whitespace-nowrap px-4 py-2 rounded-full text-xs font-bold uppercase tracking-wider transition-all border ${
              filter === f ? "bg-primary text-white border-primary" : "bg-card text-text-secondary border-border"
            }`}
          >
            {f === "" ? t("superadmin.subs.all") : t(`superadmin.subs.${f}`)}
          </button>
        ))}
      </div>

      {isLoading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-24 rounded-xl bg-muted animate-pulse" />
          ))}
        </div>
      ) : (
        <ResponsiveTable
          keyExtractor={(s) => s.id}
          data={data ?? []}
          emptyMessage={t("superadmin.subs.empty")}
          columns={[
            {
              header: t("superadmin.subs.firm"),
              accessor: (s) => (
                <div className="flex items-center gap-3">
                  <div className="h-9 w-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center font-bold">
                    {(s.firm_profiles?.name ?? "F").charAt(0)}
                  </div>
                  <div>
                    <div className="font-semibold text-foreground">{s.firm_profiles?.name ?? s.firm_id.slice(0, 8)}</div>
                    <div className="text-[10px] text-text-secondary font-mono">{s.firm_id.slice(0, 8)}...</div>
                  </div>
                </div>
              ),
            },
            {
              header: t("superadmin.subs.plan"),
              accessor: (s) => (
                <div className="flex items-center gap-1.5 font-medium text-primary uppercase text-[11px] tracking-wider">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  {s.plan ?? "—"}
                </div>
              ),
            },
            {
              header: t("superadmin.subs.status"),
              accessor: (s) => <StatusBadge status={s.status} />,
            },
            {
              header: t("superadmin.subs.trialEnd"),
              accessor: (s) => (
                <div className="flex items-center gap-1.5 text-text-secondary">
                  <Clock className="w-3.5 h-3.5" />
                  <span className="text-xs">{s.trial_end ? new Date(s.trial_end).toLocaleDateString() : "—"}</span>
                </div>
              ),
            },
            {
              header: t("superadmin.subs.periodEnd"),
              accessor: (s) => (
                <div className="flex items-center gap-1.5 text-text-secondary">
                  <Calendar className="w-3.5 h-3.5" />
                  <span className="text-xs">{s.current_period_end ? new Date(s.current_period_end).toLocaleDateString() : "—"}</span>
                </div>
              ),
            },
            {
              header: "",
              className: "text-right",
              accessor: (s) => (
                <SubscriptionActions
                  sub={s}
                  onAssign={() => {
                    setAssignFor(s);
                    setAssignPlan(s.plan ?? "basic");
                    setAssignMonths("1");
                  }}
                  onExtend={() => {
                    setExtendFor(s);
                    setExtendDays("14");
                  }}
                />
              ),
            },
          ]}
          renderMobileCard={(s) => (
            <div className="p-4 space-y-4">
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center font-bold text-lg">
                    {(s.firm_profiles?.name ?? "F").charAt(0)}
                  </div>
                  <div>
                    <h3 className="font-bold text-foreground leading-none">{s.firm_profiles?.name ?? s.firm_id.slice(0, 8)}</h3>
                    <div className="flex items-center gap-2 mt-1.5">
                      <span className="text-[10px] font-bold uppercase tracking-widest text-primary bg-primary/5 px-2 py-0.5 rounded">
                        {s.plan ?? "No Plan"}
                      </span>
                      <StatusBadge status={s.status} />
                    </div>
                  </div>
                </div>
                <SubscriptionActions
                  sub={s}
                  onAssign={() => {
                    setAssignFor(s);
                    setAssignPlan(s.plan ?? "basic");
                    setAssignMonths("1");
                  }}
                  onExtend={() => {
                    setExtendFor(s);
                    setExtendDays("14");
                  }}
                />
              </div>

              <div className="grid grid-cols-2 gap-3 pt-1">
                <div className="space-y-1">
                  <span className="block text-[9px] font-bold uppercase tracking-wider text-text-secondary">
                    {t("superadmin.subs.trialEnd")}
                  </span>
                  <div className="flex items-center gap-1.5 text-xs font-medium text-foreground">
                    <Clock className="w-3 h-3 text-text-secondary" />
                    {s.trial_end ? new Date(s.trial_end).toLocaleDateString() : "—"}
                  </div>
                </div>
                <div className="space-y-1">
                  <span className="block text-[9px] font-bold uppercase tracking-wider text-text-secondary">
                    {t("superadmin.subs.periodEnd")}
                  </span>
                  <div className="flex items-center gap-1.5 text-xs font-medium text-foreground">
                    <Calendar className="w-3 h-3 text-text-secondary" />
                    {s.current_period_end ? new Date(s.current_period_end).toLocaleDateString() : "—"}
                  </div>
                </div>
              </div>
            </div>
          )}
        />
      )}

      <Dialog open={!!assignFor} onOpenChange={(o) => !o && setAssignFor(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t("superadmin.subs.assignPlan")} — {assignFor?.firm_profiles?.name}</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <Input label={t("superadmin.subs.newPlan")} value={assignPlan} onChange={(e) => setAssignPlan(e.target.value)} />
            <Input label={t("superadmin.subs.months")} type="number" inputMode="numeric" value={assignMonths} onChange={(e) => setAssignMonths(e.target.value)} />
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setAssignFor(null)}>{t("common.cancel", { defaultValue: "Cancel" })}</Button>
            <Button
              onClick={() => {
                const m = parseInt(assignMonths, 10) || 1;
                if (!assignPlan.trim() || !assignFor) return;
                rpc.mutate({ name: "sa_assign_plan", args: { p_firm_id: assignFor.firm_id, p_plan: assignPlan.trim(), p_months: m } });
                setAssignFor(null);
              }}
            >{t("common.save", { defaultValue: "Save" })}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      <Dialog open={!!extendFor} onOpenChange={(o) => !o && setExtendFor(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t("superadmin.subs.extendTrial")} — {extendFor?.firm_profiles?.name}</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <Input label={t("superadmin.subs.extendDays")} type="number" inputMode="numeric" value={extendDays} onChange={(e) => setExtendDays(e.target.value)} />
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setExtendFor(null)}>{t("common.cancel", { defaultValue: "Cancel" })}</Button>
            <Button
              onClick={() => {
                const d = parseInt(extendDays, 10) || 14;
                if (!extendFor) return;
                rpc.mutate({ name: "sa_extend_trial", args: { p_firm_id: extendFor.firm_id, p_days: d } });
                setExtendFor(null);
              }}
            >{t("common.save", { defaultValue: "Save" })}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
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
