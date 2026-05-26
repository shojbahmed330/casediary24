import { useTranslation } from "react-i18next";
import type { ReminderToggle } from "@/hooks/useCalendar";

export type ReminderState = {
  app_7d: boolean;
  app_3d: boolean;
  app_1d: boolean;
  app_morning: boolean;
  client_3d: boolean;
  client_1d: boolean;
  client_morning: boolean;
};

export const defaultReminderState: ReminderState = {
  app_7d: true, app_3d: true, app_1d: true, app_morning: true,
  client_3d: false, client_1d: false, client_morning: false,
};

export function buildReminderRows(
  hearingDateISO: string,
  state: ReminderState,
): ReminderToggle[] {
  const [y, m, d] = hearingDateISO.split("-").map(Number);
  const baseHearing = new Date(y, (m || 1) - 1, d || 1);
  const at = (offsetDays: number, hh: number, mm: number) => {
    const dt = new Date(baseHearing);
    dt.setDate(dt.getDate() - offsetDays);
    dt.setHours(hh, mm, 0, 0);
    return dt.toISOString();
  };
  const rows: ReminderToggle[] = [];
  if (state.app_7d) rows.push({ type: "app_7d", scheduled_for: at(7, 9, 0), recipient_type: "lawyer" });
  if (state.app_3d) rows.push({ type: "app_3d", scheduled_for: at(3, 9, 0), recipient_type: "lawyer" });
  if (state.app_1d) rows.push({ type: "app_1d", scheduled_for: at(1, 9, 0), recipient_type: "lawyer" });
  if (state.app_morning) rows.push({ type: "app_morning", scheduled_for: at(0, 7, 30), recipient_type: "lawyer" });
  if (state.client_3d) rows.push({ type: "client_3d", scheduled_for: at(3, 9, 0), recipient_type: "client" });
  if (state.client_1d) rows.push({ type: "client_1d", scheduled_for: at(1, 9, 0), recipient_type: "client" });
  if (state.client_morning) rows.push({ type: "client_morning", scheduled_for: at(0, 7, 30), recipient_type: "client" });
  return rows;
}

export function ReminderSettings({
  state, onChange, clientPortalEnabled, clientName,
}: {
  state: ReminderState;
  onChange: (next: ReminderState) => void;
  clientPortalEnabled?: boolean;
  clientName?: string | null;
}) {
  const { t } = useTranslation();
  const toggle = (k: keyof ReminderState) => onChange({ ...state, [k]: !state[k] });

  const Row = ({ k, icon, label }: { k: keyof ReminderState; icon: string; label: string }) => (
    <label className="flex items-center justify-between gap-3 py-2.5 border-b border-border/60 last:border-0">
      <div className="flex items-center gap-2 min-w-0">
        <span className="text-base">{icon}</span>
        <span className="text-sm">{label}</span>
      </div>
      <input type="checkbox" checked={state[k]} onChange={() => toggle(k)} className="h-5 w-9" />
    </label>
  );

  return (
    <div className="space-y-4">
      <section className="rounded-xl border border-border p-3">
        <p className="text-sm font-semibold">{t("calendar.reminders.lawyerTitle")}</p>
        <p className="text-xs text-muted-foreground mb-1">{t("calendar.reminders.lawyerSubtitle")}</p>
        <Row k="app_7d" icon="📱" label={t("calendar.reminders.before7d")} />
        <Row k="app_3d" icon="📱" label={t("calendar.reminders.before3d")} />
        <Row k="app_1d" icon="📱" label={t("calendar.reminders.before1d")} />
        <Row k="app_morning" icon="⏰" label={t("calendar.reminders.morningOf")} />
      </section>

      {clientPortalEnabled && (
        <section className="rounded-xl border border-border p-3">
          <p className="text-sm font-semibold">{t("calendar.reminders.clientTitle")}</p>
          <p className="text-xs text-muted-foreground mb-1">
            {t("calendar.reminders.clientSubtitle", { name: clientName ?? "" })}
          </p>
          <Row k="client_3d" icon="👤" label={t("calendar.reminders.clientBefore3d")} />
          <Row k="client_1d" icon="👤" label={t("calendar.reminders.clientBefore1d")} />
          <Row k="client_morning" icon="👤" label={t("calendar.reminders.clientMorning")} />
        </section>
      )}
    </div>
  );
}