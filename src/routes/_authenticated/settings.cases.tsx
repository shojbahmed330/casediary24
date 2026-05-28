import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import i18n from "@/i18n";
import { SettingsPageShell } from "@/components/settings/SettingsPageShell";
import { SettingsCard } from "@/components/settings/SettingsCard";
import { useFirmSettings } from "@/hooks/useSettings";
import { showSuccessToast } from "@/utils/showToast";

export const Route = createFileRoute("/_authenticated/settings/cases")({
  head: () => ({ meta: [{ title: i18n.t("settings.nav.caseSettings") }] }),
  component: Page,
});

function Page() {
  const { t } = useTranslation();
  const { settings, updateSettings, saving, isLoading } = useFirmSettings();
  const [draft, setDraft] = useState<Record<string, any>>({});
  if (isLoading) return <SettingsPageShell title={t("settings.nav.caseSettings")}><div className="text-sm p-6">{t("common.loading")}</div></SettingsPageShell>;
  const v = (k: string) => (draft[k] !== undefined ? draft[k] : (settings as any)?.[k] ?? "");
  const set = (k: string, val: any) => setDraft((d) => ({ ...d, [k]: val }));
  const save = async () => { await updateSettings(draft); setDraft({}); showSuccessToast(t("common.feedback.saved")); };

  return (
    <SettingsPageShell
      title={t("settings.nav.caseSettings")}
      footer={
        <button onClick={save} disabled={saving || Object.keys(draft).length === 0} className="w-full h-12 rounded-full bg-primary text-primary-foreground font-medium disabled:opacity-50">
          {saving ? t("common.loading") : t("settings.save")}
        </button>
      }
    >
      <SettingsCard title={t("settings.cases.numberFormat")} description={t("settings.cases.formatHint")}>
        <div className="space-y-3">
          <label className="flex items-center justify-between py-2">
            <span className="text-sm">{t("settings.cases.auto")}</span>
            <input type="checkbox" checked={Boolean(v("auto_case_numbering"))} onChange={(e) => set("auto_case_numbering", e.target.checked)} className="w-5 h-5 accent-primary" />
          </label>
          <label className="block">
            <span className="block text-xs font-medium text-text-secondary mb-1.5">{t("settings.cases.prefix")}</span>
            <input value={v("case_number_prefix")} onChange={(e) => set("case_number_prefix", e.target.value)} className="cd-input" maxLength={20} />
          </label>
          <label className="block">
            <span className="block text-xs font-medium text-text-secondary mb-1.5">{t("settings.cases.numberFormat")}</span>
            <input value={v("case_number_format")} onChange={(e) => set("case_number_format", e.target.value)} className="cd-input font-mono" maxLength={50} />
          </label>
          <label className="block">
            <span className="block text-xs font-medium text-text-secondary mb-1.5">{t("settings.cases.counter")}</span>
            <input type="number" value={v("case_number_counter") ?? 0} onChange={(e) => set("case_number_counter", parseInt(e.target.value, 10))} className="cd-input" />
          </label>
        </div>
      </SettingsCard>

      <SettingsCard title={t("settings.cases.defaultPriority")}>
        <div className="space-y-3">
          <label className="block">
            <span className="block text-xs font-medium text-text-secondary mb-1.5">{t("settings.cases.defaultPriority")}</span>
            <select value={v("default_case_priority") || "normal"} onChange={(e) => set("default_case_priority", e.target.value)} className="cd-input">
              {["urgent","high","normal","low"].map((p) => <option key={p} value={p}>{t(`common.priority.${p}`)}</option>)}
            </select>
          </label>
          <label className="block">
            <span className="block text-xs font-medium text-text-secondary mb-1.5">{t("settings.cases.defaultFee")}</span>
            <select value={v("default_fee_type") || "fixed"} onChange={(e) => set("default_fee_type", e.target.value)} className="cd-input">
              {["fixed","hourly","contingency","retainer"].map((p) => <option key={p} value={p}>{p}</option>)}
            </select>
          </label>
        </div>
      </SettingsCard>
    </SettingsPageShell>
  );
}