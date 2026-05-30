import { useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/contexts/AuthContext";
import i18n from "@/i18n";
import { formatLocaleCurrency } from "@/utils/formatLocale";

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
    .select("id, total_amount, clients(full_name)")
    .eq("firm_id", firmId)
    .eq("status", "overdue")
    .is("reminder_sent_at", null);
  for (const inv of (data ?? []) as unknown as Array<{ id: string; total_amount: number; clients: { full_name: string } | null }>) {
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
    await supabase.from("invoices").update({ reminder_sent_at: new Date().toISOString() }).eq("id", inv.id);
  }
}
