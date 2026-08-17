import { createFileRoute } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { Building2, Users, CreditCard, Banknote, TrendingUp, AlertCircle, BarChart3 } from "lucide-react";
import { useSARevenue, useSAFirms, useSAUsers, useSASubs } from "@/hooks/useSuperAdminData";
import { RevenueChart } from "@/components/superadmin/RevenueChart";

export const Route = createFileRoute("/_authenticated/superadmin/")({ component: OverviewPage });

function fmtBDT(n: number | undefined | null) { return n == null ? "—" : "৳ " + new Intl.NumberFormat("en-BD").format(n); }

function OverviewPage() {
  const { t } = useTranslation();
  const revQ = useSARevenue();
  const firmsQ = useSAFirms();
  const usersQ = useSAUsers();
  const subsQ = useSASubs();

  const analytics = revQ.data;
  const firms = firmsQ.data ?? [];
  const usersCount = usersQ.data?.length ?? 0;
  const subs = subsQ.data ?? [];

  const activeSubs = subs.filter(s => s.status === 'active').length;
  const suspendedFirms = firms.filter(f => f.status === 'suspended').length;

  return (
    <div className="space-y-5">
      <header>
        <h1 className="text-xl font-bold">{t("superadmin.overview.title")}</h1>
        <p className="text-sm text-text-secondary">{t("superadmin.overview.subtitle")}</p>
      </header>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <Stat 
          icon={Building2} 
          label={t("superadmin.overview.firms")} 
          value={firms.length || "—"} 
          sub={`${suspendedFirms} ${t("superadmin.overview.suspended")}`} 
        />
        <Stat 
          icon={Users} 
          label={t("superadmin.overview.users")} 
          value={usersCount || "—"} 
        />
        <Stat 
          icon={CreditCard} 
          label={t("superadmin.overview.activeSubs")} 
          value={activeSubs || "—"} 
        />
        <Stat 
          icon={Banknote} 
          label={t("superadmin.overview.totalRevenue")} 
          value={fmtBDT(analytics?.arr)} 
        />
        <Stat icon={TrendingUp} label="MRR" value={fmtBDT(analytics?.mrr)} />
        <Stat icon={TrendingUp} label="ARR" value={fmtBDT(analytics?.arr)} />
        <Stat icon={Users} label={t("superadmin.overview.payingFirms")} value={String(analytics?.active_subscriptions ?? 0)} />
        <Stat icon={AlertCircle} label={t("superadmin.overview.churn")} value="0%" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mt-6">
        <RevenueChart data={analytics} />
        <div className="p-4 rounded-xl border border-border bg-card shadow-sm">
          <div className="flex items-center gap-2 mb-4">
            <BarChart3 className="w-5 h-5 text-primary" />
            <h3 className="font-bold text-sm uppercase tracking-wider text-text-secondary">
              {t("superadmin.overview.quickInsights", "Quick Insights")}
            </h3>
          </div>
          <div className="space-y-3">
            <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-100 flex items-center justify-between">
              <span className="text-xs text-emerald-800 font-medium">{t("superadmin.overview.healthyGrowth", "Healthy Growth")}</span>
              <span className="text-[10px] bg-emerald-600 text-white px-1.5 py-0.5 rounded font-bold">+12%</span>
            </div>
            <div className="p-3 rounded-lg bg-amber-50 border border-amber-100 flex items-center justify-between">
              <span className="text-xs text-amber-800 font-medium">{t("superadmin.overview.pendingVerifications", "Pending Verifications")}</span>
              <span className="text-[10px] bg-amber-600 text-white px-1.5 py-0.5 rounded font-bold">5</span>
            </div>
            <div className="p-3 rounded-lg bg-secondary/40 border border-border flex items-center justify-between">
              <span className="text-xs text-text-secondary font-medium">{t("superadmin.overview.trialConversion", "Trial Conversion")}</span>
              <span className="text-[10px] bg-primary text-white px-1.5 py-0.5 rounded font-bold">24%</span>
            </div>
          </div>
        </div>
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
