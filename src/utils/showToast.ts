import { toast } from "sonner";
import confetti from "canvas-confetti";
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
  speak?: boolean;
}) {
  if (args.speak && typeof window !== "undefined" && "speechSynthesis" in window) {
    try {
      const u = new SpeechSynthesisUtterance(
        `${i18n.t("notifications.toasts.hearingReminder")}: ${args.caseTitle}, ${args.court}, ${args.date}`,
      );
      u.lang = i18n.language || "en";
      u.volume = 0.9;
      window.speechSynthesis.speak(u);
    } catch { /* ignore */ }
  }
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
  try {
    confetti({
      particleCount: 80,
      spread: 70,
      origin: { y: 0.7 },
      colors: ["#1B3A6B", "#C9A84C", "#22c55e"],
    });
    setTimeout(() => confetti({ particleCount: 60, spread: 90, origin: { y: 0.6 } }), 200);
  } catch { /* ignore */ }
  toast.success(i18n.t("notifications.toasts.paymentReceived"), {
    description: `৳${amount} — ${clientName} 🎉`,
    duration: 5000,
    className: "cd-payment-toast",
  });
}

export function showTaskAssignedToast(taskTitle: string, assignerName: string) {
  toast(i18n.t("notifications.toasts.taskAssigned"), {
    description: `${taskTitle} — ${assignerName}`,
    duration: 4000,
  });
}
