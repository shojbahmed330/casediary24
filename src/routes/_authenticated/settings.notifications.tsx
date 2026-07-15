import { createFileRoute } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import i18n from "@/i18n";
import { SettingsPageShell } from "@/components/settings/SettingsPageShell";
import { SettingsCard } from "@/components/settings/SettingsCard";
import { useNotificationPreferences } from "@/hooks/useNotifications";
import { usePushSubscription } from "@/hooks/usePushSubscription";
import { Button } from "@/components/cd/Button";
import { Input } from "@/components/cd/Input";
import { WhatsAppBusinessCard } from "@/components/settings/WhatsAppBusinessCard";

export const Route = createFileRoute("/_authenticated/settings/notifications")({
  head: () => ({ meta: [{ title: i18n.t("settings.nav.notifications") }] }),
  component: Page,
});

const ROWS: { k: string; tk: string }[] = [
  { k: "court_reminder_app", tk: "notifications.types.court_reminder" },
  { k: "court_reminder_sms", tk: "notifications.types.court_reminder" },
  { k: "task_due_app", tk: "notifications.types.task_due" },
  { k: "invoice_app", tk: "notifications.types.invoice" },
  { k: "client_message_app", tk: "notifications.types.client_message" },
];

function Page() {
  const { t } = useTranslation();
  const { data: prefs, save } = useNotificationPreferences();
  const { permission, busy, subscribe, unsubscribe, isSupported } = usePushSubscription();
  const [vapid, setVapid] = useState("");
  const [showAdvanced, setShowAdvanced] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const stored = window.localStorage.getItem("vapid_public_key") ?? "";
    setVapid(stored);
    // Auto-fetch server-configured VAPID key so users don't have to paste one.
    if (!stored) {
      fetch("/api/vapid-public-key")
        .then((r) => (r.ok ? r.text() : ""))
        .then((key) => {
          const k = (key || "").trim();
          if (k) {
            window.localStorage.setItem("vapid_public_key", k);
            setVapid(k);
          }
        })
        .catch(() => {});
    }
  }, []);

  const saveVapid = () => {
    if (typeof window === "undefined") return;
    if (vapid.trim()) window.localStorage.setItem("vapid_public_key", vapid.trim());
    else window.localStorage.removeItem("vapid_public_key");
    toast.success(t("common.saved", { defaultValue: "Saved" }));
  };

  return (
    <SettingsPageShell title={t("settings.nav.notifications")}>
      <SettingsCard title={t("settings.notifications.browser", { defaultValue: "Browser push notifications" })}>
        <div className="space-y-3">
          <p className="text-xs text-text-secondary">
            {t("settings.notifications.browserDesc", { defaultValue: "Allow this device to receive push notifications for hearings, tasks and client messages." })}
          </p>
          {!isSupported ? (
            <p className="text-xs text-amber-600">
              {t("settings.notifications.unsupported", { defaultValue: "This browser does not support push notifications." })}
            </p>
          ) : (
            <div className="flex items-center justify-between gap-3">
              <span className="text-sm">
                {t("settings.notifications.status", { defaultValue: "Status" })}:{" "}
                <b className={permission === "granted" ? "text-green-600" : "text-amber-600"}>
                  {permission}
                </b>
              </span>
              {permission === "granted" ? (
                <Button variant="ghost" onClick={unsubscribe} loading={busy}>
                  {t("settings.notifications.disable", { defaultValue: "Disable" })}
                </Button>
              ) : (
                <Button onClick={subscribe} loading={busy}>
                  {t("settings.notifications.enable", { defaultValue: "Enable" })}
                </Button>
              )}
            </div>
          )}
          <div className="pt-3 border-t border-border">
            <button
              type="button"
              onClick={() => setShowAdvanced((v) => !v)}
              className="text-xs text-text-secondary hover:text-foreground underline"
            >
              {showAdvanced
                ? t("common.hideAdvanced", { defaultValue: "Hide advanced" })
                : t("common.showAdvanced", { defaultValue: "Advanced settings" })}
            </button>
            {showAdvanced && (
              <div className="mt-2 space-y-2">
                <label className="block text-xs font-medium text-foreground">
                  {t("settings.notifications.vapid", { defaultValue: "VAPID public key (advanced)" })}
                </label>
                <p className="text-[11px] text-text-secondary">
                  {t("settings.notifications.vapidDesc", { defaultValue: "Auto-loaded from the server. Override only if you run your own web-push server." })}
                </p>
                <div className="flex gap-2">
                  <Input value={vapid} onChange={(e) => setVapid(e.target.value)}
                    placeholder="BNc...long base64url key..." />
                  <Button onClick={saveVapid}>{t("common.save", { defaultValue: "Save" })}</Button>
                </div>
              </div>
            )}
          </div>
        </div>
      </SettingsCard>

      <SettingsCard title={t("settings.notifications.all")}>
        <div className="divide-y divide-border">
          {ROWS.map((r) => {
            const val = Boolean(prefs && (prefs as any)[r.k]);
            return (
              <label key={r.k} className="flex items-center justify-between py-3">
                <span className="text-sm">{t(r.tk)} <span className="text-[10px] text-text-secondary uppercase ml-1">{r.k.endsWith("_sms") ? "SMS" : "App"}</span></span>
                <input type="checkbox" checked={val} onChange={(e) => prefs && save({ ...prefs, [r.k]: e.target.checked } as any)} className="w-5 h-5 accent-primary" />
              </label>
            );
          })}
        </div>
      </SettingsCard>

      <WhatsAppBusinessCard />
    </SettingsPageShell>
  );
}