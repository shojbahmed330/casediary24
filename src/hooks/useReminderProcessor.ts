import { useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/contexts/AuthContext";
import i18n from "@/i18n";
import { formatLocaleCurrency } from "@/utils/formatLocale";
import { renderSmsTemplate, sendSms } from "@/utils/sendSms";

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
      try {
        await processTaskReminders(user.firm_id!, user.id);
      } catch { /* ignore */ }
      try {
        await processInvoiceReminders(user.firm_id!, user.id);
      } catch { /* ignore */ }
      try {
        await processHearingSms(user.firm_id!);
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
    await supabase.from("notifications").insert({
      firm_id: firmId,
      recipient_id: userId,
      notification_type: "task_due_today",
      title: i18n.t("notifications.inApp.taskDueToday"),
      body: task.title,
      entity_type: "task",
      entity_id: task.id,
      action_url: "/tasks",
    });
    await supabase.from("tasks").update({ reminder_sent: true }).eq("id", task.id);
  }
}

async function processInvoiceReminders(firmId: string, userId: string) {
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
  const settings = await loadSmsSettings(firmId);
  for (const inv of rows) {
    await supabase.from("notifications").insert({
      firm_id: firmId,
      recipient_id: userId,
      notification_type: "invoice_overdue",
      title: i18n.t("notifications.inApp.invoiceOverdue"),
      body: `${inv.clients?.full_name ?? ""} — ${formatLocaleCurrency(inv.total_amount)}`,
      entity_type: "invoice",
      entity_id: inv.id,
      action_url: `/billing/${inv.id}`,
    });
    if (settings?.sms_enabled && settings.sms_invoice_template && inv.clients?.phone) {
      const msg = renderSmsTemplate(settings.sms_invoice_template, {
        name: inv.clients.full_name,
        amount: formatLocaleCurrency(inv.total_amount),
        invoice: inv.id.slice(0, 8),
      });
      await sendSms(inv.clients.phone, msg).catch(() => {});
    }
    await supabase.from("invoices").update({ reminder_sent_at: new Date().toISOString() }).eq("id", inv.id);
  }
}

type SmsSettings = {
  sms_enabled: boolean;
  sms_court_template: string | null;
  sms_client_template: string | null;
  sms_invoice_template: string | null;
};

async function loadSmsSettings(firmId: string): Promise<SmsSettings | null> {
  const { data } = await supabase
    .from("firm_settings")
    .select("sms_enabled, sms_court_template, sms_client_template, sms_invoice_template")
    .eq("firm_id", firmId)
    .maybeSingle();
  return (data as SmsSettings | null) ?? null;
}

const HEARING_SMS_KEY = "casediary_sms_sent_hearings";
function loadSentHearings(): Set<string> {
  if (typeof window === "undefined") return new Set();
  try { return new Set(JSON.parse(localStorage.getItem(HEARING_SMS_KEY) || "[]")); }
  catch { return new Set(); }
}
function saveSentHearings(set: Set<string>) {
  if (typeof window === "undefined") return;
  // Keep only last 200 to avoid unbounded growth
  const arr = [...set].slice(-200);
  try { localStorage.setItem(HEARING_SMS_KEY, JSON.stringify(arr)); } catch { /* ignore */ }
}

async function processHearingSms(firmId: string) {
  const settings = await loadSmsSettings(firmId);
  if (!settings?.sms_enabled || !settings.sms_court_template) return;
  const today = new Date().toISOString().split("T")[0];
  const { data } = await supabase
    .from("court_dates")
    .select("id, hearing_date, hearing_time, court_name, cases!inner(firm_id, case_title, clients(full_name, phone))")
    .eq("cases.firm_id", firmId)
    .eq("hearing_date", today)
    .neq("status", "cancelled");
  const rows = (data ?? []) as unknown as Array<{
    id: string; hearing_date: string; hearing_time: string | null; court_name: string | null;
    cases: { case_title: string; clients: { full_name: string; phone: string | null } | null } | null;
  }>;
  const sent = loadSentHearings();
  const dayKey = today;
  for (const h of rows) {
    const marker = `${h.id}:${dayKey}`;
    if (sent.has(marker)) continue;
    const phone = h.cases?.clients?.phone;
    if (!phone) { sent.add(marker); continue; }
    const msg = renderSmsTemplate(settings.sms_court_template, {
      name: h.cases?.clients?.full_name ?? "",
      case: h.cases?.case_title ?? "",
      date: h.hearing_date,
      time: h.hearing_time ?? "",
      court: h.court_name ?? "",
    });
    const r = await sendSms(phone, msg);
    if (r.ok) sent.add(marker);
  }
  saveSentHearings(sent);
}
