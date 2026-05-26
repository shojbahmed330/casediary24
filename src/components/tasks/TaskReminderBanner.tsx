import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { AlertTriangle, Clock, X } from "lucide-react";
import { useReminderTasks } from "@/hooks/useTasks";

const KEY = "casediary_task_banner_dismissed";

export function TaskReminderBanner() {
  const { t } = useTranslation();
  const { data } = useReminderTasks();
  const todayKey = new Date().toISOString().slice(0, 10);
  const [dismissed, setDismissed] = useState(() => typeof window !== "undefined" && sessionStorage.getItem(KEY) === todayKey);
  if (!data || dismissed) return null;
  const { overdue, dueToday } = data;
  if (overdue === 0 && dueToday === 0) return null;

  const dismiss = () => { sessionStorage.setItem(KEY, todayKey); setDismissed(true); };
  const isOverdue = overdue > 0;

  return (
    <div className={`px-4 py-2 flex items-center gap-3 text-sm ${isOverdue ? "bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-300" : "bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300"}`}>
      {isOverdue ? <AlertTriangle className="h-4 w-4 shrink-0" /> : <Clock className="h-4 w-4 shrink-0" />}
      <div className="flex-1 min-w-0">
        {isOverdue
          ? <p className="font-medium truncate">{t("tasks.reminder.overdueBanner", { count: overdue })}</p>
          : <p className="font-medium truncate">{t("tasks.reminder.dueTodayBanner", { count: dueToday })}</p>}
      </div>
      <Link to="/tasks" className="font-semibold underline">{t("common.actions.view")}</Link>
      <button onClick={dismiss} className="p-1 rounded hover:bg-black/5"><X className="h-3.5 w-3.5" /></button>
    </div>
  );
}
