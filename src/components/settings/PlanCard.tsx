import { Check } from "lucide-react";
import { useTranslation } from "react-i18next";

export type Plan = {
  key: "solo" | "team" | "enterprise";
  price: string;
  features: string[];
  popular?: boolean;
};

export function PlanCard({
  plan,
  isCurrent,
  onSelect,
}: {
  plan: Plan;
  isCurrent: boolean;
  onSelect: (key: Plan["key"]) => void;
}) {
  const { t } = useTranslation();
  return (
    <div
      className={`relative rounded-xl p-4 border-2 transition flex flex-col gap-3 ${
        isCurrent
          ? "border-primary bg-primary/5"
          : plan.popular
          ? "border-[#C9A84C] bg-[#FAF6E8]"
          : "border-border bg-card"
      }`}
    >
      {plan.popular && !isCurrent && (
        <span className="absolute -top-2.5 left-3 px-2 py-0.5 text-[10px] font-semibold rounded-full bg-[#C9A84C] text-white">
          {t("settings.subscription.popular")}
        </span>
      )}
      <div>
        <p className="text-sm font-semibold text-foreground">{t(`settings.subscription.plan.${plan.key}`)}</p>
        <p className="text-2xl font-bold text-foreground mt-1">{plan.price}</p>
      </div>
      <ul className="space-y-1.5">
        {plan.features.map((f) => (
          <li key={f} className="flex items-start gap-2 text-xs text-foreground/80">
            <Check className="w-3.5 h-3.5 text-emerald-600 mt-0.5 shrink-0" />
            <span>{f}</span>
          </li>
        ))}
      </ul>
      <button
        disabled={isCurrent}
        onClick={() => onSelect(plan.key)}
        className={`mt-auto h-11 rounded-full text-sm font-medium ${
          isCurrent
            ? "bg-muted text-text-secondary cursor-default"
            : "bg-primary text-primary-foreground hover:bg-primary/90"
        }`}
      >
        {isCurrent ? t("settings.subscription.currentPlan") : t("settings.subscription.select")}
      </button>
    </div>
  );
}