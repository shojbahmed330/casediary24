import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import { useNotificationPreferences, type NotificationPreferences } from "@/hooks/useNotifications";
import { usePushNotifications } from "@/hooks/usePushNotifications";
import { showSuccessToast } from "@/utils/showToast";

interface Props { open: boolean; onClose: () => void; }

interface Row { key: keyof NotificationPreferences; label: string; pushKey?: keyof NotificationPreferences; }

export function NotificationPreferencesSheet({ open, onClose }: Props) {
  const { t } = useTranslation();
  const { data, save, saving } = useNotificationPreferences();
  const { permission, requestPermission } = usePushNotifications();
  const [local, setLocal] = useState<NotificationPreferences | null>(null);

  useEffect(() => { if (data) setLocal(data); }, [data]);

  const set = (k: keyof NotificationPreferences, v: unknown) =>
    setLocal((p) => (p ? { ...p, [k]: v } : p));

  const handleSave = async () => {
    if (!local) return;
    await save(local);
    showSuccessToast(t("common.actions.saved", "Saved"));
    onClose();
  };

  const Toggle = ({ row }: { row: Row }) => (
    <div className="flex items-center justify-between py-3 border-b border-border last:border-b-0">
      <span className="text-sm text-foreground flex-1 pr-3">{row.label}</span>
      <div className="flex items-center gap-4">
        <div className="flex flex-col items-center">
          <span className="text-[10px] text-text-secondary">{t("notifications.prefs.app")}</span>
          <Switch checked={Boolean(local && local[row.key])} onCheckedChange={(v) => set(row.key, v)} />
        </div>
        {row.pushKey && (
          <div className="flex flex-col items-center">
            <span className="text-[10px] text-text-secondary">{t("notifications.prefs.push")}</span>
            <Switch checked={Boolean(local && local[row.pushKey])} onCheckedChange={(v) => set(row.pushKey!, v)} />
          </div>
        )}
      </div>
    </div>
  );

  return (
    <Sheet open={open} onOpenChange={(o) => !o && onClose()}>
      <SheetContent side="bottom" className="rounded-t-2xl max-h-[85vh] overflow-y-auto">
        <SheetHeader>
          <SheetTitle>{t("notifications.preferences.title")}</SheetTitle>
        </SheetHeader>

        {!local ? (
          <div className="py-12 text-center text-text-secondary text-sm">…</div>
        ) : (
          <>
            <div className="my-3 p-3 rounded-lg bg-muted">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium">
                  {permission === "granted" && <span className="text-green-600">● {t("notifications.push.enabled")}</span>}
                  {permission === "denied" && <span className="text-destructive">● {t("notifications.push.blocked")}</span>}
                  {permission === "default" && <span className="text-text-secondary">● {t("notifications.push.notAsked")}</span>}
                  {permission === "unsupported" && <span className="text-text-secondary">—</span>}
                </span>
                {permission === "default" && (
                  <Button size="sm" onClick={() => void requestPermission()}>{t("notifications.push.enable")}</Button>
                )}
              </div>
              {permission === "denied" && (
                <p className="text-xs text-text-secondary mt-2">{t("notifications.push.deniedHint")}</p>
              )}
            </div>

            <Section title={`📅 ${t("notifications.categories.hearings")}`}>
              <Toggle row={{ key: "hearing_7d_app", label: t("notifications.prefs.hearing7d"), pushKey: "hearing_push" }} />
              <Toggle row={{ key: "hearing_3d_app", label: t("notifications.prefs.hearing3d") }} />
              <Toggle row={{ key: "hearing_1d_app", label: t("notifications.prefs.hearing1d") }} />
              <Toggle row={{ key: "hearing_morning_app", label: t("notifications.prefs.hearingMorning") }} />
            </Section>

            <Section title={`✅ ${t("notifications.categories.tasks")}`}>
              <Toggle row={{ key: "task_assigned_app", label: t("notifications.prefs.taskAssigned"), pushKey: "task_push" }} />
              <Toggle row={{ key: "task_due_today_app", label: t("notifications.prefs.taskDueToday") }} />
              <Toggle row={{ key: "task_overdue_app", label: t("notifications.prefs.taskOverdue") }} />
            </Section>

            <Section title={`💰 ${t("notifications.categories.billing")}`}>
              <Toggle row={{ key: "invoice_overdue_app", label: t("notifications.prefs.invoiceOverdue"), pushKey: "invoice_push" }} />
              <Toggle row={{ key: "invoice_paid_app", label: t("notifications.prefs.paymentReceived") }} />
            </Section>

            <Section title={`👥 ${t("notifications.categories.team")}`}>
              <Toggle row={{ key: "team_activity_app", label: t("notifications.prefs.teamActivity"), pushKey: "team_push" }} />
            </Section>

            <Section title={`🔗 ${t("notifications.categories.client")}`}>
              <Toggle row={{ key: "client_portal_app", label: t("notifications.prefs.clientUpload"), pushKey: "client_portal_push" }} />
            </Section>

            <Section title={`🌙 ${t("notifications.prefs.quietHours")}`}>
              <div className="flex items-center justify-between py-3">
                <span className="text-sm">{t("notifications.prefs.quietHours")}</span>
                <Switch checked={local.quiet_hours_enabled} onCheckedChange={(v) => set("quiet_hours_enabled", v)} />
              </div>
              {local.quiet_hours_enabled && (
                <div className="grid grid-cols-2 gap-3 pb-3">
                  <label className="text-xs text-text-secondary">
                    {t("notifications.prefs.quietStart")}
                    <input type="time" value={local.quiet_hours_start.slice(0,5)} onChange={(e) => set("quiet_hours_start", e.target.value)}
                      className="mt-1 w-full min-h-[44px] rounded-md border border-border bg-card px-3 text-sm" />
                  </label>
                  <label className="text-xs text-text-secondary">
                    {t("notifications.prefs.quietEnd")}
                    <input type="time" value={local.quiet_hours_end.slice(0,5)} onChange={(e) => set("quiet_hours_end", e.target.value)}
                      className="mt-1 w-full min-h-[44px] rounded-md border border-border bg-card px-3 text-sm" />
                  </label>
                </div>
              )}
            </Section>

            <div className="pt-4 pb-6 sticky bottom-0 bg-background">
              <Button onClick={handleSave} disabled={saving} className="w-full min-h-[44px]">
                {t("common.actions.save", "Save")}
              </Button>
            </div>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <details open className="mt-3 rounded-lg border border-border bg-card">
      <summary className="cursor-pointer px-3 py-2.5 font-semibold text-sm text-foreground select-none">{title}</summary>
      <div className="px-3">{children}</div>
    </details>
  );
}
