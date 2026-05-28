import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import i18n from "@/i18n";
import { SettingsPageShell } from "@/components/settings/SettingsPageShell";
import { SettingsCard } from "@/components/settings/SettingsCard";
import { useChangePassword } from "@/hooks/useSettings";
import { showSuccessToast, showErrorToast } from "@/utils/showToast";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/contexts/AuthContext";
import { useNavigate } from "@tanstack/react-router";
import { LogOut } from "lucide-react";

export const Route = createFileRoute("/_authenticated/settings/security")({
  head: () => ({ meta: [{ title: i18n.t("settings.nav.security") }] }),
  component: Page,
});

function Page() {
  const { t } = useTranslation();
  const { changePassword, saving } = useChangePassword();
  const { signOut } = useAuth();
  const navigate = useNavigate();
  const [pwd, setPwd] = useState("");
  const [confirm, setConfirm] = useState("");

  const submit = async () => {
    if (pwd.length < 8) return showErrorToast(t("settings.security.weak"));
    if (pwd !== confirm) return showErrorToast(t("settings.security.mismatch"));
    try {
      await changePassword(pwd);
      setPwd(""); setConfirm("");
      showSuccessToast(t("settings.security.passwordChanged"));
    } catch (e) { showErrorToast((e as Error).message); }
  };

  const signOutAll = async () => {
    await supabase.auth.signOut({ scope: "global" } as any);
    if (signOut) await signOut();
    navigate({ to: "/login" });
  };

  return (
    <SettingsPageShell title={t("settings.nav.security")}>
      <SettingsCard title={t("settings.security.changePassword")}>
        <div className="space-y-3">
          <label className="block">
            <span className="block text-xs font-medium text-text-secondary mb-1.5">{t("settings.security.newPwd")}</span>
            <input type="password" value={pwd} onChange={(e) => setPwd(e.target.value)} className="cd-input" autoComplete="new-password" />
          </label>
          <label className="block">
            <span className="block text-xs font-medium text-text-secondary mb-1.5">{t("settings.security.confirmPwd")}</span>
            <input type="password" value={confirm} onChange={(e) => setConfirm(e.target.value)} className="cd-input" autoComplete="new-password" />
          </label>
          <button onClick={submit} disabled={saving} className="h-11 px-5 rounded-full bg-primary text-primary-foreground text-sm font-medium disabled:opacity-50">
            {saving ? t("common.loading") : t("settings.security.changePassword")}
          </button>
        </div>
      </SettingsCard>

      <SettingsCard title={t("settings.security.sessions")}>
        <button onClick={signOutAll} className="inline-flex items-center gap-2 h-11 px-5 rounded-full border border-red-300 text-red-700 text-sm font-medium">
          <LogOut className="w-4 h-4" /> {t("settings.security.signOutAll")}
        </button>
      </SettingsCard>
    </SettingsPageShell>
  );
}