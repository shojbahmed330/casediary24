import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import i18n from "@/i18n";
import { SettingsPageShell } from "@/components/settings/SettingsPageShell";
import { SettingsCard } from "@/components/settings/SettingsCard";
import { useFirmSettings } from "@/hooks/useSettings";
import { showSuccessToast, showErrorToast } from "@/utils/showToast";
import { sendSms } from "@/utils/sendSms";

export const Route = createFileRoute("/_authenticated/settings/sms")({
  head: () => ({ meta: [{ title: i18n.t("settings.nav.smsIntegration") }] }),
  component: Page,
});

function Page() {
  const { t } = useTranslation();
  const { settings, updateSettings, saving, isLoading } = useFirmSettings();
  const [draft, setDraft] = useState<Record<string, any>>({});
  const [testPhone, setTestPhone] = useState("");
  const [testing, setTesting] = useState(false);
  if (isLoading) return <SettingsPageShell title={t("settings.nav.smsIntegration")}><div className="text-sm p-6">{t("common.loading")}</div></SettingsPageShell>;
  const v = (k: string) => (draft[k] !== undefined ? draft[k] : (settings as any)?.[k] ?? "");
  const set = (k: string, val: any) => setDraft((d) => ({ ...d, [k]: val }));
  const provider = v("sms_provider") || "ssl_wireless";
  const save = async () => { await updateSettings(draft); setDraft({}); showSuccessToast(t("common.feedback.saved")); };
  const runTest = async () => {
    if (!testPhone.trim()) return;
    if (Object.keys(draft).length > 0) { await updateSettings(draft); setDraft({}); }
    setTesting(true);
    const r = await sendSms(testPhone.trim(), "CaseDiary test message ✅");
    setTesting(false);
    if (r.ok) showSuccessToast(t("settings.sms.testSent", { defaultValue: "Test SMS sent" }));
    else showErrorToast(r.error ?? "Failed");
  };

  const providers: [string, string][] = [["ssl_wireless","SSL Wireless"],["twilio","Twilio"],["custom","Custom"]];

  return (
    <SettingsPageShell
      title={t("settings.nav.smsIntegration")}
      footer={
        <button onClick={save} disabled={saving || Object.keys(draft).length === 0} className="w-full h-12 rounded-full bg-primary text-primary-foreground font-medium disabled:opacity-50">
          {saving ? t("common.loading") : t("settings.save")}
        </button>
      }
    >
      <SettingsCard title={t("settings.sms.provider")}>
        <div className="space-y-3">
          <label className="flex items-center justify-between py-2">
            <span className="text-sm">{t("settings.sms.enabled")}</span>
            <input type="checkbox" checked={Boolean(v("sms_enabled"))} onChange={(e) => set("sms_enabled", e.target.checked)} className="w-5 h-5 accent-primary" />
          </label>
          <div className="flex gap-2">
            {providers.map(([k,l]) => (
              <button key={k} type="button" onClick={() => set("sms_provider", k)} className={`flex-1 min-h-[44px] rounded-lg border text-xs font-medium ${provider===k?"bg-primary text-primary-foreground border-primary":"bg-card border-border"}`}>{l}</button>
            ))}
          </div>
          <label className="block">
            <span className="block text-xs font-medium text-text-secondary mb-1.5">{t("settings.sms.apiKey")}</span>
            <input type="password" value={v("sms_api_key")} onChange={(e) => set("sms_api_key", e.target.value)} className="cd-input" />
          </label>
          {provider === "ssl_wireless" && (
            <label className="block">
              <span className="block text-xs font-medium text-text-secondary mb-1.5">{t("settings.sms.senderId")}</span>
              <input value={v("sms_sender_id")} onChange={(e) => set("sms_sender_id", e.target.value)} className="cd-input" maxLength={20} />
            </label>
          )}
          {provider === "twilio" && (
            <>
              <label className="block">
                <span className="block text-xs font-medium text-text-secondary mb-1.5">{t("settings.sms.accountSid")}</span>
                <input value={v("sms_account_sid")} onChange={(e) => set("sms_account_sid", e.target.value)} className="cd-input" />
              </label>
              <label className="block">
                <span className="block text-xs font-medium text-text-secondary mb-1.5">{t("settings.sms.fromNumber")}</span>
                <input value={v("sms_from_number")} onChange={(e) => set("sms_from_number", e.target.value)} className="cd-input" />
              </label>
            </>
          )}
          {provider === "custom" && (
            <label className="block">
              <span className="block text-xs font-medium text-text-secondary mb-1.5">{t("settings.sms.customUrl")}</span>
              <input value={v("sms_custom_url")} onChange={(e) => set("sms_custom_url", e.target.value)} className="cd-input" />
            </label>
          )}
        </div>
      </SettingsCard>

      <SettingsCard title={t("settings.sms.courtTemplate")} description={t("settings.sms.templateHint")}>
        <div className="space-y-3">
          <textarea value={v("sms_court_template")} onChange={(e) => set("sms_court_template", e.target.value)} className="cd-input min-h-[80px]" maxLength={500} />
          <label className="block">
            <span className="block text-xs font-medium text-text-secondary mb-1.5">{t("settings.sms.clientTemplate")}</span>
            <textarea value={v("sms_client_template")} onChange={(e) => set("sms_client_template", e.target.value)} className="cd-input min-h-[80px]" maxLength={500} />
          </label>
          <label className="block">
            <span className="block text-xs font-medium text-text-secondary mb-1.5">{t("settings.sms.invoiceTemplate")}</span>
            <textarea value={v("sms_invoice_template")} onChange={(e) => set("sms_invoice_template", e.target.value)} className="cd-input min-h-[80px]" maxLength={500} />
          </label>
        </div>
      </SettingsCard>

      <SettingsCard title={t("settings.sms.testSend")}>
        <div className="space-y-3">
          <input
            value={testPhone}
            onChange={(e) => setTestPhone(e.target.value)}
            placeholder="+8801XXXXXXXXX"
            className="cd-input"
          />
          <button
            type="button"
            onClick={runTest}
            disabled={testing || !testPhone.trim() || !v("sms_enabled")}
            className="w-full min-h-[44px] rounded-lg bg-accent text-primary font-medium disabled:opacity-50"
          >
            {testing ? t("common.loading") : t("settings.sms.testSend")}
          </button>
        </div>
      </SettingsCard>
    </SettingsPageShell>
  );
}