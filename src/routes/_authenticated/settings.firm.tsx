import { useRef, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { Camera, Copy, RefreshCw } from "lucide-react";
import i18n from "@/i18n";
import { SettingsPageShell } from "@/components/settings/SettingsPageShell";
import { SettingsCard } from "@/components/settings/SettingsCard";
import { useFirmProfile, useUploadFirmLogo } from "@/hooks/useSettings";
import { showSuccessToast } from "@/utils/showToast";

export const Route = createFileRoute("/_authenticated/settings/firm")({
  head: () => ({ meta: [{ title: i18n.t("settings.nav.firmProfile") }] }),
  component: Page,
});

function Page() {
  const { t } = useTranslation();
  const { firm, updateFirm, regenerateInvite, saving } = useFirmProfile();
  const { uploadLogo, uploading } = useUploadFirmLogo();
  const fileRef = useRef<HTMLInputElement>(null);
  const [draft, setDraft] = useState<Record<string, any>>({});

  if (!firm) {
    return (
      <SettingsPageShell title={t("settings.nav.firmProfile")}>
        <div className="text-sm text-text-secondary p-6">{t("common.loading")}</div>
      </SettingsPageShell>
    );
  }

  const v = (k: string) => (draft[k] !== undefined ? draft[k] : (firm as any)[k] ?? "");
  const set = (k: string, val: any) => setDraft((d) => ({ ...d, [k]: val }));

  const save = async () => {
    await updateFirm(draft);
    setDraft({});
    showSuccessToast(t("common.feedback.saved"));
  };

  const handleLogo = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    await uploadLogo(file);
    showSuccessToast(t("common.feedback.saved"));
  };

  const copyInvite = async () => {
    if (!firm.invite_code) return;
    await navigator.clipboard.writeText(firm.invite_code);
    showSuccessToast(t("settings.firm.copied"));
  };

  const fields = [
    { k: "name", l: "name" },
    { k: "office_address", l: "address" },
    { k: "office_phone", l: "phone" },
    { k: "office_email", l: "email" },
    { k: "district", l: "district" },
    { k: "bar_association", l: "barAssoc" },
    { k: "website", l: "website" },
    { k: "primary_court", l: "primaryCourt" },
  ];

  return (
    <SettingsPageShell
      title={t("settings.nav.firmProfile")}
      footer={
        <button onClick={save} disabled={saving || Object.keys(draft).length === 0} className="w-full h-12 rounded-full bg-primary text-primary-foreground font-medium disabled:opacity-50">
          {saving ? t("common.loading") : t("settings.save")}
        </button>
      }
    >
      <SettingsCard title={t("settings.firm.logo")}>
        <div className="flex items-center gap-4">
          <button type="button" onClick={() => fileRef.current?.click()} className="relative w-20 h-20 rounded-xl bg-primary/10 overflow-hidden flex items-center justify-center">
            {firm.logo_url ? <img src={firm.logo_url} alt="" className="w-full h-full object-cover" /> : <span className="text-2xl font-semibold text-primary">{firm.name?.charAt(0)}</span>}
            <span className="absolute bottom-0 right-0 w-7 h-7 rounded-tl-lg bg-primary text-primary-foreground flex items-center justify-center"><Camera className="w-3.5 h-3.5" /></span>
          </button>
          <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={handleLogo} />
          <div className="text-xs text-text-secondary">{uploading ? t("common.loading") : t("settings.firm.uploadLogo")}</div>
        </div>
      </SettingsCard>

      <SettingsCard title={t("settings.firm.name")}>
        <div className="space-y-3">
          {fields.map((f) => (
            <label key={f.k} className="block">
              <span className="block text-xs font-medium text-text-secondary mb-1.5">{t(`settings.firm.${f.l}`)}</span>
              <input value={v(f.k)} onChange={(e) => set(f.k, e.target.value)} className="cd-input" maxLength={200} />
            </label>
          ))}
        </div>
      </SettingsCard>

      <SettingsCard title={t("settings.firm.inviteCode")}>
        <div className="flex items-center gap-2">
          <code className="flex-1 px-3 py-2.5 rounded-lg bg-muted font-mono text-sm tracking-wide">{firm.invite_code ?? "—"}</code>
          <button onClick={copyInvite} className="h-11 w-11 rounded-lg border border-border flex items-center justify-center" aria-label={t("settings.firm.copy")}><Copy className="w-4 h-4" /></button>
          <button onClick={() => regenerateInvite()} className="h-11 w-11 rounded-lg border border-border flex items-center justify-center" aria-label={t("settings.firm.regenerate")}><RefreshCw className="w-4 h-4" /></button>
        </div>
      </SettingsCard>
    </SettingsPageShell>
  );
}