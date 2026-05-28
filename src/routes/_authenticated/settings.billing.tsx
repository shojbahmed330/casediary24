import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import i18n from "@/i18n";
import { SettingsPageShell } from "@/components/settings/SettingsPageShell";
import { SettingsCard } from "@/components/settings/SettingsCard";
import { useFirmSettings } from "@/hooks/useSettings";
import { showSuccessToast } from "@/utils/showToast";

export const Route = createFileRoute("/_authenticated/settings/billing")({
  head: () => ({ meta: [{ title: i18n.t("settings.nav.billingSettings") }] }),
  component: Page,
});

function Page() {
  const { t } = useTranslation();
  const { settings, updateSettings, saving, isLoading } = useFirmSettings();
  const [draft, setDraft] = useState<Record<string, any>>({});
  if (isLoading) return <SettingsPageShell title={t("settings.nav.billingSettings")}><div className="text-sm p-6">{t("common.loading")}</div></SettingsPageShell>;
  const v = (k: string) => (draft[k] !== undefined ? draft[k] : (settings as any)?.[k]);
  const set = (k: string, val: any) => setDraft((d) => ({ ...d, [k]: val }));
  const save = async () => { await updateSettings(draft); setDraft({}); showSuccessToast(t("common.feedback.saved")); };

  return (
    <SettingsPageShell
      title={t("settings.nav.billingSettings")}
      footer={
        <button onClick={save} disabled={saving || Object.keys(draft).length === 0} className="w-full h-12 rounded-full bg-primary text-primary-foreground font-medium disabled:opacity-50">
          {saving ? t("common.loading") : t("settings.save")}
        </button>
      }
    >
      <SettingsCard title={t("settings.nav.billingSettings")}>
        <div className="space-y-3">
          <label className="flex items-center justify-between py-2">
            <span className="text-sm">{t("settings.billingX.invoiceAuto")}</span>
            <input type="checkbox" checked={Boolean(v("invoice_auto_number"))} onChange={(e) => set("invoice_auto_number", e.target.checked)} className="w-5 h-5 accent-primary" />
          </label>
          <label className="block">
            <span className="block text-xs font-medium text-text-secondary mb-1.5">{t("settings.billingX.dueDays")}</span>
            <input type="number" min={1} max={365} value={v("invoice_due_days") ?? 30} onChange={(e) => set("invoice_due_days", parseInt(e.target.value, 10))} className="cd-input" />
          </label>
          <label className="block">
            <span className="block text-xs font-medium text-text-secondary mb-1.5">{t("settings.billingX.vatPercent")}</span>
            <input type="number" min={0} max={100} step={0.5} value={v("vat_percent") ?? 0} onChange={(e) => set("vat_percent", parseFloat(e.target.value))} className="cd-input" />
          </label>
        </div>
      </SettingsCard>
    </SettingsPageShell>
  );
}