import { createFileRoute } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import i18n from "@/i18n";
import { SettingsPageShell } from "@/components/settings/SettingsPageShell";
import { SettingsCard } from "@/components/settings/SettingsCard";
import { useNotificationPreferences } from "@/hooks/useNotifications";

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
  return (
    <SettingsPageShell title={t("settings.nav.notifications")}>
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
    </SettingsPageShell>
  );
}