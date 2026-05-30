import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { Building2, Users, CreditCard, Banknote, TrendingUp, AlertCircle } from "lucide-react";
import { supabase } from "@/lib/supabase";

export const Route = createFileRoute("/_authenticated/superadmin/")({ component: OverviewPage });

function fmtBDT(n: number | undefined | null) { return n == null ? "—" : "৳ " + new Intl.NumberFormat("en-BD").format(n); }

function OverviewPage() {
  const { t } = useTranslation();
  const q = useQuery({
    queryKey: ["sa-overview"],
    queryFn: async () => {
      const [firms, users, subs, analytics] = await Promise.all([
        supabase.from("firm_profiles").select("status"),
        supabase.from("user_profiles").select("id", { count: "exact", head: true }),
        supabase.from("subscriptions").select("status, trial_end"),
        supabase.rpc("sa_revenue_analytics"),
      ]);
      const fr = (firms.data ?? []) as { status: string }[];
      const sr = (subs.data ?? []) as { status: string; trial_end: string | null }[];
      return {
        firms_total: fr.length,
        firms_suspended: fr.filter((f) => f.status === "suspended").length,
        users_total: users.count ?? 0,
        active_subs: sr.filter((s) => s.status === "active" && (!s.trial_end || new Date(s.trial_end) < new Date())).length,
        active_trials: sr.filter((s) => s.trial_end && new Date(s.trial_end) >= new Date()).length,
        analytics: (analytics.data as Record<string, number>) ?? {},
      };
    },
  });
  const a = q.data;
  return (
    <div className="space-y-5">
      <header>
        <h1 className="text-xl font-bold">{t("superadmin.overview.title")}</h1>
        <p className="text-sm text-text-secondary">{t("superadmin.overview.subtitle")}</p>
      </header>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <Stat icon={Building2} label={t("superadmin.overview.firms")} value={a?.firms_total ?? "—"} sub={`${a?.firms_suspended ?? 0} ${t("superadmin.overview.suspended")}`} />
        <Stat icon={Users} label={t("superadmin.overview.users")} value={a?.users_total ?? "—"} />
        <Stat icon={CreditCard} label={t("superadmin.overview.activeSubs")} value={a?.active_subs ?? "—"} sub={`${a?.active_trials ?? 0} ${t("superadmin.overview.trials")}`} />
        <Stat icon={Banknote} label={t("superadmin.overview.totalRevenue")} value={fmtBDT(a?.analytics?.total_revenue_bdt)} />
        <Stat icon={TrendingUp} label="MRR" value={fmtBDT(a?.analytics?.mrr_bdt)} />
        <Stat icon={TrendingUp} label="ARR" value={fmtBDT(a?.analytics?.arr_bdt)} />
        <Stat icon={Users} label={t("superadmin.overview.payingFirms")} value={String(a?.analytics?.paying_firms ?? 0)} />
        <Stat icon={AlertCircle} label={t("superadmin.overview.churn")} value={`${a?.analytics?.churn_rate ?? 0}%`} />
      </div>
    </div>
  );
}

function Stat({ icon: Icon, label, value, sub }: { icon: typeof Building2; label: string; value: string | number; sub?: string }) {
  return (
    <div className="rounded-lg border border-border p-3 bg-secondary/30">
      <div className="flex items-center gap-2 text-text-secondary text-xs"><Icon className="h-4 w-4" />{label}</div>
      <div className="text-2xl font-bold mt-1">{value}</div>
      {sub && <div className="text-[11px] text-text-secondary mt-0.5">{sub}</div>}
    </div>
  );
}