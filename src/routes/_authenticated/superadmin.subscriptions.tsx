import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { supabase } from "@/lib/supabase";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/cd/Input";
import { Button } from "@/components/cd/Button";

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
    <div className="space-y-4">
      <h1 className="text-xl font-bold">{t("superadmin.subs.title")}</h1>
      <div className="flex gap-2">
        <select value={filter} onChange={(e) => setFilter(e.target.value)} className="h-11 px-3 rounded-md border border-border bg-background">
          <option value="">{t("superadmin.subs.all")}</option>
          <option value="active">{t("superadmin.subs.active")}</option>
          <option value="trial">{t("superadmin.subs.trial")}</option>
          <option value="expired">{t("superadmin.subs.expired")}</option>
        </select>
      </div>
      {isLoading ? <p className="text-sm text-text-secondary">Loading...</p>
        : !data || data.length === 0 ? <p className="text-sm text-text-secondary">{t("superadmin.subs.empty")}</p>
        : (
        <>
        {/* Desktop / tablet: table */}
        <div className="hidden md:block overflow-x-auto rounded-lg border border-border">
          <table className="min-w-full text-sm">
            <thead className="bg-secondary/50 text-text-secondary text-xs">
              <tr>
                <th className="text-left p-2">{t("superadmin.subs.firm")}</th>
                <th className="text-left p-2">{t("superadmin.subs.plan")}</th>
                <th className="text-left p-2">{t("superadmin.subs.status")}</th>
                <th className="text-left p-2">{t("superadmin.subs.trialEnd")}</th>
                <th className="text-left p-2">{t("superadmin.subs.periodEnd")}</th>
                <th className="text-left p-2">{t("superadmin.subs.actions")}</th>
              </tr>
            </thead>
            <tbody>
              {data.map((s) => (
                <tr key={s.id} className="border-t border-border">
                  <td className="p-2 font-medium">{s.firm_profiles?.name ?? s.firm_id.slice(0, 8)}</td>
                  <td className="p-2">{s.plan ?? "—"}</td>
                  <td className="p-2"><span className="text-[11px] px-2 py-0.5 rounded-full bg-secondary">{s.status}</span></td>
                  <td className="p-2 text-xs">{s.trial_end ? new Date(s.trial_end).toLocaleDateString() : "—"}</td>
                  <td className="p-2 text-xs">{s.current_period_end ? new Date(s.current_period_end).toLocaleDateString() : "—"}</td>
                  <td className="p-2">
                    <div className="flex flex-wrap gap-1.5">
                      <button
                        className="text-xs min-h-9 px-2.5 py-1 rounded-md bg-secondary hover:bg-secondary/70"
                        onClick={() => {
                          setAssignFor(s);
                          setAssignPlan(s.plan ?? "basic");
                          setAssignMonths("1");
                        }}
                      >{t("superadmin.subs.assignPlan")}</button>
                      <button
                        className="text-xs min-h-9 px-2.5 py-1 rounded-md bg-primary text-white hover:bg-primary/90"
                        onClick={() => { setExtendFor(s); setExtendDays("14"); }}
                      >{t("superadmin.subs.extendTrial")}</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {/* Mobile: stacked cards */}
        <div className="md:hidden space-y-2">
          {data.map((s) => (
            <div key={s.id} className="rounded-xl border border-border bg-card p-3 space-y-2">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="font-medium truncate">{s.firm_profiles?.name ?? s.firm_id.slice(0, 8)}</p>
                  <p className="text-xs text-text-secondary">{s.plan ?? "—"}</p>
                </div>
                <span className="text-[11px] shrink-0 px-2 py-0.5 rounded-full bg-secondary">{s.status}</span>
              </div>
              <div className="grid grid-cols-2 gap-2 text-[11px] text-text-secondary">
                <div>
                  <span className="block text-[10px] uppercase opacity-70">{t("superadmin.subs.trialEnd")}</span>
                  {s.trial_end ? new Date(s.trial_end).toLocaleDateString() : "—"}
                </div>
                <div>
                  <span className="block text-[10px] uppercase opacity-70">{t("superadmin.subs.periodEnd")}</span>
                  {s.current_period_end ? new Date(s.current_period_end).toLocaleDateString() : "—"}
                </div>
              </div>
              <div className="flex flex-wrap gap-2 pt-1">
                <button
                  className="flex-1 text-xs min-h-11 px-3 rounded-lg bg-secondary hover:bg-secondary/70"
                  onClick={() => { setAssignFor(s); setAssignPlan(s.plan ?? "basic"); setAssignMonths("1"); }}
                >{t("superadmin.subs.assignPlan")}</button>
                <button
                  className="flex-1 text-xs min-h-11 px-3 rounded-lg bg-primary text-white hover:bg-primary/90"
                  onClick={() => { setExtendFor(s); setExtendDays("14"); }}
                >{t("superadmin.subs.extendTrial")}</button>
              </div>
            </div>
          ))}
        </div>
        </>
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