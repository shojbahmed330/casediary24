import { useNavigate } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { Check, Trash2, Clock } from "lucide-react";
import { useState } from "react";
import type { NotificationRow } from "@/hooks/useNotifications";
import { useMarkAsRead, useDismissNotification } from "@/hooks/useNotifications";

const ICONS: Record<string, { emoji: string; bg: string }> = {
  hearing_reminder_7d: { emoji: "📅", bg: "bg-primary text-primary-foreground" },
  hearing_reminder_3d: { emoji: "📅", bg: "bg-primary text-primary-foreground" },
  hearing_reminder_1d: { emoji: "📅", bg: "bg-primary text-primary-foreground" },
  hearing_reminder_morning: { emoji: "📅", bg: "bg-primary text-primary-foreground" },
  hearing_outcome_needed: { emoji: "📝", bg: "bg-primary text-primary-foreground" },
  task_assigned: { emoji: "✅", bg: "bg-teal-500 text-white" },
  task_due_today: { emoji: "⏰", bg: "bg-teal-500 text-white" },
  task_overdue: { emoji: "⚠️", bg: "bg-amber-500 text-white" },
  task_completed: { emoji: "🎉", bg: "bg-teal-500 text-white" },
  invoice_created: { emoji: "💰", bg: "bg-accent text-accent-foreground" },
  invoice_overdue: { emoji: "💰", bg: "bg-destructive text-white" },
  invoice_paid: { emoji: "💚", bg: "bg-green-500 text-white" },
  payment_received: { emoji: "💚", bg: "bg-green-500 text-white" },
  client_portal_activity: { emoji: "🔗", bg: "bg-blue-500 text-white" },
  document_uploaded: { emoji: "📄", bg: "bg-purple-500 text-white" },
  team_member_joined: { emoji: "👥", bg: "bg-blue-500 text-white" },
  case_status_changed: { emoji: "⚖️", bg: "bg-primary text-primary-foreground" },
  case_assigned: { emoji: "⚖️", bg: "bg-primary text-primary-foreground" },
  mention: { emoji: "@", bg: "bg-orange-500 text-white" },
  system: { emoji: "⚙️", bg: "bg-gray-500 text-white" },
};

function relativeTime(iso: string, t: (k: string, def: string) => string) {
  const diff = (Date.now() - new Date(iso).getTime()) / 1000;
  if (diff < 60) return t("common.time.justNow", "just now");
  if (diff < 3600) return `${Math.floor(diff / 60)} ${t("common.time.minAgo", "min ago")}`;
  if (diff < 86400) return `${Math.floor(diff / 3600)} ${t("common.time.hourAgo", "hr ago")}`;
  return new Date(iso).toLocaleDateString();
}

interface Props {
  notification: NotificationRow;
  onClose: () => void;
  onSnooze: (id: string) => void;
}

export function NotificationItem({ notification: n, onClose, onSnooze }: Props) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const markRead = useMarkAsRead();
  const dismiss = useDismissNotification();
  const [swiped, setSwiped] = useState(false);
  const icon = ICONS[n.notification_type] ?? ICONS.system;

  const handleTap = async () => {
    if (!n.is_read) await markRead.mutateAsync(n.id);
    if (n.action_url) {
      onClose();
      navigate({ to: n.action_url });
    }
  };

  return (
    <div className="relative overflow-hidden">
      <div className="absolute inset-y-0 right-0 flex items-center gap-1 pr-2">
        <button
          aria-label={t("notifications.actions.markRead")}
          onClick={() => markRead.mutate(n.id)}
          className="w-11 h-11 rounded-md bg-blue-500 text-white flex items-center justify-center"
        ><Check className="h-4 w-4" /></button>
        <button
          aria-label={t("notifications.actions.snooze")}
          onClick={() => onSnooze(n.id)}
          className="w-11 h-11 rounded-md bg-amber-500 text-white flex items-center justify-center"
        ><Clock className="h-4 w-4" /></button>
        <button
          aria-label={t("common.actions.dismiss", "Dismiss")}
          onClick={() => dismiss.mutate(n.id)}
          className="w-11 h-11 rounded-md bg-destructive text-white flex items-center justify-center"
        ><Trash2 className="h-4 w-4" /></button>
      </div>
      <div
        onClick={handleTap}
        onDoubleClick={() => setSwiped((s) => !s)}
        className={`relative flex items-start gap-3 p-3 border-b border-border cursor-pointer transition-transform ${
          n.is_read ? "bg-card" : "bg-primary/5 border-l-[3px] border-l-primary"
        }`}
        style={{ transform: swiped ? "translateX(-150px)" : "translateX(0)" }}
      >
        <div className={`w-10 h-10 rounded-full flex items-center justify-center text-lg shrink-0 ${
          n.is_read ? "bg-muted text-foreground" : icon.bg
        }`}>{icon.emoji}</div>
        <div className="flex-1 min-w-0">
          <p className={`text-sm truncate ${n.is_read ? "text-foreground" : "font-semibold text-foreground"}`}>{n.title}</p>
          <p className="text-[13px] text-text-secondary line-clamp-2">{n.body}</p>
          <p className="text-[11px] text-muted-foreground mt-0.5">{relativeTime(n.created_at, t as unknown as (k: string, def: string) => string)}</p>
        </div>
        {!n.is_read && <div className="w-2 h-2 rounded-full bg-primary mt-2 shrink-0" />}
      </div>
    </div>
  );
}
