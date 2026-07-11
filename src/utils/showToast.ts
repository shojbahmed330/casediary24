import { toast } from "sonner";
import confetti from "canvas-confetti";
import i18n from "@/i18n";
import { formatLocaleCurrency } from "@/utils/formatLocale";

function playTone(freq: number, duration = 0.15, type: OscillatorType = "sine") {
  if (typeof window === "undefined") return;
  try {
    const AC: typeof AudioContext =
      (window as any).AudioContext || (window as any).webkitAudioContext;
    if (!AC) return;
    const ctx = new AC();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    gain.gain.value = 0.08;
    osc.connect(gain).connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + duration);
    setTimeout(() => ctx.close(), duration * 1000 + 100);
  } catch { /* ignore */ }
}

function chime(notes: Array<[number, number]>) {
  notes.forEach(([f, delay], i) => setTimeout(() => playTone(f, 0.18, "triangle"), delay));
}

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

/**
 * Plain-language save confirmation — "মামলা সংরক্ষণ হয়েছে ✓" style.
 * Pass a translated subject noun (e.g. "মামলা", "মক্কেল", "কাজ").
 */
export function toastSaved(subject: string) {
  toast.success(`${subject} ${i18n.t("common.feedback.savedSuffix", "সংরক্ষণ হয়েছে")} ✓`, {
    duration: 2500,
  });
}

/** Plain-language failure — keeps actual error in console. */
export function toastFailed(subject: string, err?: unknown) {
  if (err) console.error(`[toastFailed] ${subject}:`, err);
  toast.error(`${subject} ${i18n.t("common.feedback.saveFailedSuffix", "সংরক্ষণ করা যায়নি")}`, {
    description: i18n.t("common.feedback.tryAgain", "একটু পরে আবার চেষ্টা করুন"),
    duration: 4500,
  });
}

export function showHearingReminderToast(args: {
  caseTitle: string;
  court: string;
  date: string;
  url?: string;
  speak?: boolean;
}) {
  chime([[880, 0], [1175, 180]]);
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
  chime([[523, 0], [659, 120], [784, 240]]);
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
    description: `${formatLocaleCurrency(Number(amount) || 0)} — ${clientName} 🎉`,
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
