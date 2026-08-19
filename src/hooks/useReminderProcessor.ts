import { useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/contexts/AuthContext";
import i18n from "@/i18n";
import { formatLocaleCurrency } from "@/utils/formatLocale";
import { renderSmsTemplate, sendSms } from "@/utils/sendSms";
import { createNotification } from "@/utils/createNotification";
import { claimDispatch, releaseDispatch } from "@/utils/reminderDispatch";

const INTERVAL_MS = 15 * 60 * 1000;

export function useReminderProcessor() {
  const { user } = useAuth();
  const qc = useQueryClient();

  useEffect(() => {
    if (!user?.firm_id || !user?.id || user.id === "demo-user") return;

    const run = async () => {
      try {
        await supabase.rpc("process_due_reminders", { p_firm_id: user.firm_id });
      } catch { /* ignore */ }
      const settings = await loadSmsSettings(user.firm_id!);
      try {
        await processTaskReminders(user.firm_id!, user.id);
      } catch { /* ignore */ }
      try {
        await processInvoiceReminders(user.firm_id!, user.id, settings);
      } catch { /* ignore */ }
      try {
        await processHearingReminders(user.firm_id!, user.id, settings);
      } catch { /* ignore */ }
      qc.invalidateQueries({ queryKey: ["notif-unread", user.id] });
      qc.invalidateQueries({ queryKey: ["notifications", user.id] });
    };

    run();
    const t = setInterval(run, INTERVAL_MS);
    return () => clearInterval(t);
  }, [user?.id, user?.firm_id, qc]);
}

async function processTaskReminders(firmId: string, userId: string) {
  const today = new Date().toISOString().split("T")[0];
  const { data } = await supabase
    .from("tasks")
    .select("id,title")
    .eq("firm_id", firmId)
    .eq("assigned_to", userId)
    .eq("due_date", today)
    .in("status", ["todo", "in_progress"])
    .eq("reminder_sent", false);
  for (const task of data ?? []) {
    const key = { firmId, entityType: "task" as const, entityId: task.id, channel: "inapp" as const };
    if (!(await claimDispatch(key))) continue;
    await createNotification({
      firmId,
      recipientId: userId,
      type: "task_due_today",
      title: i18n.t("notifications.inApp.taskDueToday"),
      body: task.title,
      entityType: "task",
      entityId: task.id,
      actionUrl: "/tasks",
    });
    await supabase.from("tasks").update({ reminder_sent: true }).eq("id", task.id);
  }
}

async function processInvoiceReminders(
  firmId: string,
  userId: string,
  settings: ReminderSettings | null,
) {
  try { await supabase.rpc("mark_overdue_invoices", { p_firm_id: firmId }); } catch { /* ignore */ }
  const { data } = await supabase
    .from("invoices")
    .select("id, total_amount, clients(full_name, phone)")
    .eq("firm_id", firmId)
    .eq("status", "overdue")
    .is("reminder_sent_at", null);
  const rows = (data ?? []) as unknown as Array<{
    id: string; total_amount: number;
    clients: { full_name: string; phone: string | null } | null;
  }>;
  for (const inv of rows) {
    const inapp = { firmId, entityType: "invoice" as const, entityId: inv.id, channel: "inapp" as const };
    if (await claimDispatch(inapp)) {
      await createNotification({
        firmId,
        recipientId: userId,
        type: "invoice_overdue",
        title: i18n.t("notifications.inApp.invoiceOverdue"),
        body: `${inv.clients?.full_name ?? ""} — ${formatLocaleCurrency(inv.total_amount)}`,
        entityType: "invoice",
        entityId: inv.id,
        actionUrl: `/billing/${inv.id}`,
      });
    }
    if (settings?.sms_enabled && settings.sms_invoice_template && inv.clients?.phone) {
      const smsKey = { firmId, entityType: "invoice" as const, entityId: inv.id, channel: "sms" as const };
      if (await claimDispatch(smsKey, inv.clients.phone)) {
        const msg = renderSmsTemplate(settings.sms_invoice_template, {
          name: inv.clients.full_name,
          amount: formatLocaleCurrency(inv.total_amount),
          invoice: inv.id.slice(0, 8),
        });
        const r = await sendSms(inv.clients.phone, msg);
        if (!r.ok) await releaseDispatch(smsKey, r.error ?? "sms failed");
      }
    }
    await supabase.from("invoices").update({ reminder_sent_at: new Date().toISOString() }).eq("id", inv.id);
  }
}

type ReminderSettings = {
  sms_enabled: boolean;
  sms_court_template: string | null;
  sms_client_template: string | null;
  sms_invoice_template: string | null;
  auto_reminder_enabled: boolean | null;
  reminder_days_before: number[] | null;
  push_reminders_enabled?: boolean | null;
  client_sms_reminders_enabled?: boolean | null;
};

async function loadSmsSettings(firmId: string): Promise<ReminderSettings | null> {
  const { data } = await supabase
    .from("firm_settings")
    .select("*")
    .eq("firm_id", firmId)
    .maybeSingle();
  return (data as ReminderSettings | null) ?? null;
}

function toISO(d: Date) { return d.toISOString().split("T")[0]; }

function hearingType(offsetDays: number) {
  if (offsetDays >= 7) return "hearing_reminder_7d" as const;
  if (offsetDays >= 3) return "hearing_reminder_3d" as const;
  if (offsetDays >= 1) return "hearing_reminder_1d" as const;
  return "hearing_reminder_morning" as const;
}

/**
 * Hearing reminders across configured lead days (firm_settings.reminder_days_before).
 * Sends an in-app/push reminder to the current user and an SMS to the client,
 * de-duplicated per hearing + channel + lead day.
 */
async function processHearingReminders(
  firmId: string,
  userId: string,
  settings: ReminderSettings | null,
) {
  const leadDays = Array.from(
    new Set([...(settings?.reminder_days_before ?? [1]), 0]),
  ).filter((n) => Number.isFinite(n) && n >= 0 && n <= 30);
  if (leadDays.length === 0) return;

  const dateMap = new Map<string, number>();
  for (const d of leadDays) {
    const dt = new Date();
    dt.setDate(dt.getDate() + d);
    dateMap.set(toISO(dt), d);
  }

  const { data } = await supabase
    .from("court_dates")
    .select("id, case_id, hearing_date, hearing_time, court_name, cases!inner(firm_id, case_title, clients(full_name, phone))")
    .eq("cases.firm_id", firmId)
    .in("hearing_date", [...dateMap.keys()])
    .neq("status", "cancelled");

  const rows = (data ?? []) as unknown as Array<{
    id: string; case_id: string | null; hearing_date: string; hearing_time: string | null;
    court_name: string | null;
    cases: { case_title: string; clients: { full_name: string; phone: string | null } | null } | null;
  }>;

  for (const h of rows) {
    const offsetDays = dateMap.get(h.hearing_date) ?? 0;

    if (settings?.auto_reminder_enabled !== false) {
      const key = {
        firmId, entityType: "hearing" as const, entityId: h.id,
        channel: "inapp" as const, offsetDays,
      };
      if (await claimDispatch(key)) {
        await createNotification({
          firmId,
          recipientId: userId,
          type: hearingType(offsetDays),
          title: i18n.t("notifications.inApp.hearingUpcoming", {
            defaultValue: "⚖️ Upcoming hearing",
          }),
          body: `${h.cases?.case_title ?? ""}${h.court_name ? ` · ${h.court_name}` : ""}${h.hearing_time ? ` · ${h.hearing_time}` : ""}`,
          entityType: "court_date",
          entityId: h.id,
          actionUrl: h.case_id ? `/cases/${h.case_id}` : "/calendar",
        });
      }
    }

    const phone = h.cases?.clients?.phone;
    const smsOn =
      settings?.sms_enabled &&
      settings.client_sms_reminders_enabled !== false &&
      settings.sms_court_template;
    if (smsOn && phone) {
      const key = {
        firmId, entityType: "hearing" as const, entityId: h.id,
        channel: "sms" as const, offsetDays,
      };
      if (await claimDispatch(key, phone)) {
        const msg = renderSmsTemplate(settings!.sms_court_template!, {
          name: h.cases?.clients?.full_name ?? "",
          case: h.cases?.case_title ?? "",
          date: h.hearing_date,
          time: h.hearing_time ?? "",
          court: h.court_name ?? "",
          days: offsetDays,
        });
        const r = await sendSms(phone, msg);
        if (!r.ok) await releaseDispatch(key, r.error ?? "sms failed");
      }
    }
  }
}
