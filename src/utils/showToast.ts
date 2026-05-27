import { toast } from "sonner";
import i18n from "@/i18n";

export function showSuccessToast(message: string, subtitle?: string) {
  toast.success(message, { description: subtitle, duration: 3000 });
}

export function showErrorToast(message: string, onRetry?: () => void) {
  toast.error(message, {
    duration: 5000,
    action: onRetry ? { label: i18n.t("common.actions.retry", "Retry"), onClick: onRetry } : undefined,
  });
}

export function showWarningToast(message: string, subtitle?: string) {
  toast.warning(message, { description: subtitle, duration: 4000 });
}

export function showHearingReminderToast(args: {
  caseTitle: string;
  court: string;
  date: string;
  url?: string;
}) {
  toast(i18n.t("notifications.toasts.hearingReminder"), {
    description: `${args.caseTitle} — ${args.court} — ${args.date}`,
    duration: 8000,
    className: "cd-hearing-toast",
    action: args.url
      ? { label: i18n.t("notifications.actions.viewCase"), onClick: () => { window.location.href = args.url!; } }
      : undefined,
  });
}

export function showPaymentToast(amount: string | number, clientName: string) {
  toast.success(i18n.t("notifications.toasts.paymentReceived"), {
    description: `৳${amount} — ${clientName} 🎉`,
    duration: 5000,
  });
}

export function showTaskAssignedToast(taskTitle: string, assignerName: string) {
  toast(i18n.t("notifications.toasts.taskAssigned"), {
    description: `${taskTitle} — ${assignerName}`,
    duration: 4000,
  });
}
