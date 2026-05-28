import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import i18n from "@/i18n";
import { SettingsPageShell } from "@/components/settings/SettingsPageShell";
import { SettingsCard } from "@/components/settings/SettingsCard";
import { ColorPicker } from "@/components/settings/ColorPicker";
import { useFirmSettings } from "@/hooks/useSettings";
import { showSuccessToast } from "@/utils/showToast";

export const Route = createFileRoute("/_authenticated/settings/portal")({
  head: () => ({ meta: [{ title: i18n.t("settings.nav.portalSettings") }] }),
  component: Page,
});

function Page() {
  const { t } = useTranslation();
  const { settings, updateSettings, saving, isLoading } = useFirmSettings();
  const [draft, setDraft] = useState<Record<string, any>>({});
  if (isLoading) return <SettingsPageShell title={t("settings.nav.portalSettings")}><div className="text-sm p-6">{t("common.loading")}</div></SettingsPageShell>;
  const v = (k: string) => (draft[k] !== undefined ? draft[k] : (settings as any)?.[k]);
  const set = (k: string, val: any) => setDraft((d) => ({ ...d, [k]: val }));
  const save = async () => { await updateSettings(draft); setDraft({}); showSuccessToast(t("common.feedback.saved")); };

  const toggles: { k: string; tk: string }[] = [
    { k: "portal_allow_uploads", tk: "settings.portal.allowUploads" },
    { k: "portal_allow_downloads", tk: "settings.portal.allowDownloads" },
    { k: "portal_show_invoices", tk: "settings.portal.showInvoices" },
    { k: "portal_allow_messages", tk: "settings.portal.allowMessages" },
  ];

  return (
    <SettingsPageShell
      title={t("settings.nav.portalSettings")}
      footer={
        <button onClick={save} disabled={saving || Object.keys(draft).length === 0} className="w-full h-12 rounded-full bg-primary text-primary-foreground font-medium disabled:opacity-50">
          {saving ? t("common.loading") : t("settings.save")}
        </button>
      }
    >
      <SettingsCard title={t("settings.portal.brandColor")}>
        <ColorPicker value={v("portal_brand_color") ?? "#1B3A6B"} onChange={(c) => set("portal_brand_color", c)} />
      </SettingsCard>

      <SettingsCard title={t("settings.portal.customMessage")}>
        <textarea value={v("portal_custom_message") ?? ""} onChange={(e) => set("portal_custom_message", e.target.value)} className="cd-input min-h-[80px]" maxLength={500} />
      </SettingsCard>

      <SettingsCard title={t("settings.nav.portalSettings")}>
        <div className="space-y-3">
          <label className="block">
            <span className="block text-xs font-medium text-text-secondary mb-1.5">{t("settings.portal.otpExpiry")} ({t("settings.portal.minutes")})</span>
            <input type="number" min={1} max={60} value={v("portal_otp_expiry_minutes") ?? 10} onChange={(e) => set("portal_otp_expiry_minutes", parseInt(e.target.value,10))} className="cd-input" />
          </label>
          <label className="block">
            <span className="block text-xs font-medium text-text-secondary mb-1.5">{t("settings.portal.sessionDays")}</span>
            <input type="number" min={1} max={90} value={v("portal_session_days") ?? 30} onChange={(e) => set("portal_session_days", parseInt(e.target.value,10))} className="cd-input" />
          </label>
          <div className="divide-y divide-border">
            {toggles.map((r) => (
              <label key={r.k} className="flex items-center justify-between py-3">
                <span className="text-sm">{t(r.tk)}</span>
                <input type="checkbox" checked={Boolean(v(r.k))} onChange={(e) => set(r.k, e.target.checked)} className="w-5 h-5 accent-primary" />
              </label>
            ))}
          </div>
        </div>
      </SettingsCard>
    </SettingsPageShell>
  );
}