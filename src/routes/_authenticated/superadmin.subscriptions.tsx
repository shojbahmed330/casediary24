import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { supabase } from "@/lib/supabase";
import { toast } from "sonner";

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
        <div className="overflow-x-auto rounded-lg border border-border">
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
                        className="text-xs px-2.5 py-1 rounded-md bg-secondary hover:bg-secondary/70"
                        onClick={() => {
                          const plan = prompt(t("superadmin.subs.newPlan"), s.plan ?? "basic");
                          if (!plan) return;
                          const m = parseInt(prompt(t("superadmin.subs.months"), "1") ?? "1", 10);
                          rpc.mutate({ name: "sa_assign_plan", args: { p_firm_id: s.firm_id, p_plan: plan, p_months: m } });
                        }}
                      >{t("superadmin.subs.assignPlan")}</button>
                      <button
                        className="text-xs px-2.5 py-1 rounded-md bg-primary text-white hover:bg-primary/90"
                        onClick={() => {
                          const d = parseInt(prompt(t("superadmin.subs.extendDays"), "14") ?? "14", 10);
                          rpc.mutate({ name: "sa_extend_trial", args: { p_firm_id: s.firm_id, p_days: d } });
                        }}
                      >{t("superadmin.subs.extendTrial")}</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}