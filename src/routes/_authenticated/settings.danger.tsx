import { useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { AlertTriangle } from "lucide-react";
import i18n from "@/i18n";
import { SettingsPageShell } from "@/components/settings/SettingsPageShell";
import { SettingsCard } from "@/components/settings/SettingsCard";
import { useFirmProfile } from "@/hooks/useSettings";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/lib/supabase";
import { showErrorToast } from "@/utils/showToast";

export const Route = createFileRoute("/_authenticated/settings/danger")({
  head: () => ({ meta: [{ title: i18n.t("settings.nav.dangerZone") }] }),
  component: Page,
});

function Page() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { firm } = useFirmProfile();
  const { user, logout } = useAuth();
  const [ack, setAck] = useState(false);
  const [typed, setTyped] = useState("");
  const [pwd, setPwd] = useState("");
  const [busy, setBusy] = useState(false);

  const nameMatches = Boolean(firm?.name && typed.trim() === firm.name.trim());
  const canConfirm = ack && nameMatches && pwd.length >= 6;

  const doDelete = async () => {
    if (!canConfirm || !user?.email) return;
    setBusy(true);
    try {
      const { error: authErr } = await supabase.auth.signInWithPassword({ email: user.email, password: pwd });
      if (authErr) throw new Error(t("settings.security.mismatch"));
      // Wipe firm-scoped rows (RLS-safe RPC), then call account-delete RPC if available.
      const { error: wipeErr } = await supabase.rpc("delete_firm_data");
      if (wipeErr) throw wipeErr;
      // Optional: delete auth user via SECURITY DEFINER RPC (see step22 migration).
      const { error: accErr } = await supabase.rpc("delete_my_account");
      if (accErr && !/function .* does not exist/i.test(accErr.message)) {
        // RPC missing is OK; row wipe + sign-out is the minimum
        console.warn("delete_my_account RPC failed:", accErr.message);
      }
      if (logout) await logout();
      navigate({ to: "/login" });
    } catch (e) {
      showErrorToast((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <SettingsPageShell title={t("settings.nav.dangerZone")}>
      <SettingsCard tone="danger" title={t("settings.danger.title")} description={t("settings.danger.warning")}>
        <div className="space-y-4">
          <div>
            <p className="text-xs font-semibold text-red-700 mb-2 flex items-center gap-1">
              <AlertTriangle className="w-3.5 h-3.5" /> {t("settings.danger.step1")}
            </p>
            <label className="flex items-start gap-2 text-sm">
              <input type="checkbox" checked={ack} onChange={(e) => setAck(e.target.checked)} className="mt-0.5 w-5 h-5 accent-red-600" />
              <span>{t("settings.danger.step1Ack")}</span>
            </label>
          </div>

          <div className={ack ? "" : "opacity-40 pointer-events-none"}>
            <p className="text-xs font-semibold text-red-700 mb-2">{t("settings.danger.step2")}</p>
            <p className="text-xs text-text-secondary mb-1.5">
              {t("settings.danger.step2Hint")} <code className="font-mono text-foreground">{firm?.name}</code>
            </p>
            <input value={typed} onChange={(e) => setTyped(e.target.value)} className="cd-input" />
          </div>

          <div className={ack && nameMatches ? "" : "opacity-40 pointer-events-none"}>
            <p className="text-xs font-semibold text-red-700 mb-2">{t("settings.danger.step3")}</p>
            <input type="password" value={pwd} onChange={(e) => setPwd(e.target.value)} className="cd-input" autoComplete="current-password" />
          </div>

          <div className="flex gap-2 pt-2">
            <button onClick={() => navigate({ to: "/settings" })} className="flex-1 h-11 rounded-full border border-border bg-card font-medium text-sm">
              {t("settings.danger.cancel")}
            </button>
            <button onClick={doDelete} disabled={!canConfirm || busy} className="flex-1 h-11 rounded-full bg-red-600 text-white font-medium text-sm disabled:opacity-40">
              {busy ? t("settings.danger.deleting") : t("settings.danger.confirm")}
            </button>
          </div>
        </div>
      </SettingsCard>
    </SettingsPageShell>
  );
}