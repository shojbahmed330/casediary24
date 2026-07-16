import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import i18n from "@/i18n";
import { SettingsPageShell } from "@/components/settings/SettingsPageShell";
import { SettingsCard } from "@/components/settings/SettingsCard";
import { PlanCard, type Plan } from "@/components/settings/PlanCard";
import { UsageMeter } from "@/components/settings/UsageMeter";
import { PaymentSheet } from "@/components/settings/PaymentSheet";
import { useSubscription } from "@/hooks/useSettings";
import { usePlans } from "@/hooks/usePlans";
import { formatLocaleCurrency } from "@/utils/formatLocale";
import { supabase } from "@/lib/supabase";
import { CheckCircle2, Clock, XCircle } from "lucide-react";

export const Route = createFileRoute("/_authenticated/settings/subscription")({
  head: () => ({ meta: [{ title: i18n.t("settings.nav.subscription") }] }),
  component: Page,
});

function Page() {
  const { t } = useTranslation();
  const { subscription, usage, trialDaysLeft, isLoading } = useSubscription();
  const { data: dbPlans, isLoading: plansLoading } = usePlans();
  const [selectedPlan, setSelectedPlan] = useState<Plan | null>(null);

  const { data: mySubmissions } = useQuery({
    queryKey: ["my-payment-submissions"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("payment_transactions")
        .select("id, plan, billing_cycle, amount_bdt, method, status, transaction_id, rejection_reason, created_at, verified_at")
        .order("created_at", { ascending: false })
        .limit(10);
      if (error) throw error;
      return data ?? [];
    },
    refetchInterval: 30_000,
  });

  if (isLoading || plansLoading) return <SettingsPageShell title={t("settings.nav.subscription")}><div className="text-sm p-6">{t("common.loading")}</div></SettingsPageShell>;

  const PLANS: Plan[] = (dbPlans ?? []).map((p) => ({
    key: p.key,
    price: `${formatLocaleCurrency(p.price_monthly_bdt)}/mo`,
    features: p.features ?? [],
    popular: p.popular,
  }));

  return (
    <SettingsPageShell
      title={t("settings.nav.subscription")}
      subtitle={subscription?.plan === "trial" ? t("settings.subscription.daysLeft", { days: trialDaysLeft }) : undefined}
    >
      {usage && subscription && (
        <SettingsCard title={t("settings.subscription.yourUsage")}>
          <div className="space-y-4">
            <UsageMeter label={t("settings.subscription.users")} used={usage.total_users} max={subscription.max_users} />
            <UsageMeter label={t("settings.subscription.cases")} used={usage.total_cases} max={subscription.max_cases} />
            <UsageMeter label={t("settings.subscription.storage")} used={usage.storage_used_bytes / 1024 / 1024 / 1024} max={subscription.max_storage_gb} format="bytes" />
            <UsageMeter label={t("settings.subscription.aiMessages")} used={usage.ai_messages_this_month} max={subscription.max_ai_messages_per_month} />
          </div>
        </SettingsCard>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {PLANS.map((p) => (
          <PlanCard key={p.key} plan={p} isCurrent={subscription?.plan === p.key} onSelect={() => setSelectedPlan(p)} />
        ))}
      </div>

      {mySubmissions && mySubmissions.length > 0 && (
        <SettingsCard title={t("settings.subscription.mySubmissions", "Payment history")}>
          <ul className="divide-y divide-border">
            {mySubmissions.map((s: any) => {
              const statusColor = s.status === "verified" ? "text-emerald-600" : s.status === "rejected" ? "text-red-600" : "text-amber-600";
              const StatusIcon = s.status === "verified" ? CheckCircle2 : s.status === "rejected" ? XCircle : Clock;
              return (
                <li key={s.id} className="py-3 flex items-start gap-3">
                  <StatusIcon className={`h-5 w-5 mt-0.5 shrink-0 ${statusColor}`} />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <p className="font-medium text-sm capitalize">{s.plan} · {s.billing_cycle}</p>
                      <p className="font-semibold text-sm">{formatLocaleCurrency(s.amount_bdt)}</p>
                    </div>
                    <p className="text-[11px] text-text-secondary mt-0.5">
                      {s.method?.toUpperCase()} · TrxID: <span className="font-mono">{s.transaction_id}</span>
                    </p>
                    <p className={`text-[11px] font-medium mt-1 ${statusColor}`}>
                      {t(`settings.subscription.status.${s.status}`, { defaultValue: s.status }) as string} · {new Date(s.created_at).toLocaleString()}
                    </p>
                    {s.status === "rejected" && s.rejection_reason && (
                      <p className="text-[11px] text-red-600 mt-1 bg-red-50 rounded p-2">{s.rejection_reason}</p>
                    )}
                    {s.status === "pending" && (
                      <p className="text-[11px] text-text-secondary mt-1 italic">{t("settings.subscription.pendingNote", "Awaiting admin approval, usually within 24 hours.")}</p>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        </SettingsCard>
      )}

      <PaymentSheet open={!!selectedPlan} onOpenChange={(b) => !b && setSelectedPlan(null)} plan={selectedPlan} />
    </SettingsPageShell>
  );
}