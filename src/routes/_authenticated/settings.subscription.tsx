import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import i18n from "@/i18n";
import { SettingsPageShell } from "@/components/settings/SettingsPageShell";
import { SettingsCard } from "@/components/settings/SettingsCard";
import { PlanCard, type Plan } from "@/components/settings/PlanCard";
import { UsageMeter } from "@/components/settings/UsageMeter";
import { PaymentSheet } from "@/components/settings/PaymentSheet";
import { useSubscription } from "@/hooks/useSettings";

export const Route = createFileRoute("/_authenticated/settings/subscription")({
  head: () => ({ meta: [{ title: i18n.t("settings.nav.subscription") }] }),
  component: Page,
});

const PLANS: Plan[] = [
  { key: "solo", price: "৳999/mo", features: ["1 user", "200 cases", "5 GB"] },
  { key: "team", price: "৳2,999/mo", features: ["5 users", "1000 cases", "25 GB", "AI included"], popular: true },
  { key: "enterprise", price: "Custom", features: ["Unlimited users", "Unlimited cases", "Priority support"] },
];

function Page() {
  const { t } = useTranslation();
  const { subscription, usage, trialDaysLeft, isLoading } = useSubscription();
  const [selectedPlan, setSelectedPlan] = useState<Plan | null>(null);
  if (isLoading) return <SettingsPageShell title={t("settings.nav.subscription")}><div className="text-sm p-6">{t("common.loading")}</div></SettingsPageShell>;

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
      <PaymentSheet open={!!selectedPlan} onOpenChange={(b) => !b && setSelectedPlan(null)} plan={selectedPlan} />
    </SettingsPageShell>
  );
}