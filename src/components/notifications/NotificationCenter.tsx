import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { X, CheckCheck, Settings, Bell as BellIcon } from "lucide-react";
import {
  useNotificationsList,
  useUnreadCount,
  useMarkAllRead,
  type NotificationFilter,
  type NotificationRow,
} from "@/hooks/useNotifications";
import { NotificationItem } from "./NotificationItem";
import { SnoozeSheet } from "./SnoozeSheet";
import { NotificationPreferencesSheet } from "./NotificationPreferencesSheet";

interface Props { open: boolean; onClose: () => void; }

const FILTERS: NotificationFilter[] = ["all", "hearings", "tasks", "billing", "team", "system"];

function groupByDate(notifs: NotificationRow[]) {
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const yest = new Date(today); yest.setDate(yest.getDate() - 1);
  const weekAgo = new Date(today); weekAgo.setDate(weekAgo.getDate() - 7);
  const groups: Record<"today" | "yesterday" | "thisWeek" | "older", NotificationRow[]> = {
    today: [], yesterday: [], thisWeek: [], older: [],
  };
  for (const n of notifs) {
    const d = new Date(n.created_at);
    if (d >= today) groups.today.push(n);
    else if (d >= yest) groups.yesterday.push(n);
    else if (d >= weekAgo) groups.thisWeek.push(n);
    else groups.older.push(n);
  }
  return groups;
}

export function NotificationCenter({ open, onClose }: Props) {
  const { t } = useTranslation();
  const [filter, setFilter] = useState<NotificationFilter>("all");
  const [snoozeId, setSnoozeId] = useState<string | null>(null);
  const [prefsOpen, setPrefsOpen] = useState(false);

  const { data: unread = 0 } = useUnreadCount();
  const { data, fetchNextPage, hasNextPage, isFetching } = useNotificationsList(filter);
  const markAll = useMarkAllRead();

  const notifs = useMemo(() => (data?.pages ?? []).flat(), [data]);
  const groups = useMemo(() => groupByDate(notifs), [notifs]);

  if (!open) return null;

  return (
    <>
      <div className="fixed inset-0 bg-black/40 z-40 md:bg-black/20" onClick={onClose} aria-hidden />
      <aside className="fixed top-0 right-0 bottom-0 z-50 w-full md:w-[400px] bg-background shadow-2xl flex flex-col">
        <header className="h-14 px-3 border-b border-border flex items-center justify-between shrink-0">
          <button onClick={onClose} aria-label={t("common.aria.close")} className="p-2 -ml-2 min-w-[44px] min-h-[44px] flex items-center justify-center">
            <X className="h-5 w-5" />
          </button>
          <h2 className="font-semibold text-foreground">{t("notifications.center.title")}</h2>
          <div className="flex items-center">
            <button onClick={() => markAll.mutate()} disabled={unread === 0}
              aria-label={t("notifications.center.markAllRead")}
              className="p-2 text-primary disabled:opacity-30 min-w-[44px] min-h-[44px] flex items-center justify-center">
              <CheckCheck className="h-5 w-5" />
            </button>
            <button onClick={() => setPrefsOpen(true)}
              aria-label={t("notifications.center.settings")}
              className="p-2 text-text-secondary min-w-[44px] min-h-[44px] flex items-center justify-center">
              <Settings className="h-5 w-5" />
            </button>
          </div>
        </header>

        <div className="flex gap-1.5 px-3 py-2 overflow-x-auto border-b border-border shrink-0">
          {FILTERS.map((f) => (
            <button key={f} onClick={() => setFilter(f)}
              className={`shrink-0 min-h-[36px] px-3 rounded-full text-xs font-medium whitespace-nowrap ${
                filter === f ? "bg-primary text-primary-foreground" : "bg-muted text-foreground"
              }`}>
              {f === "all"
                ? `${t("common.misc.all", "All")}${unread > 0 ? ` · ${unread}` : ""}`
                : t(`notifications.types.${f}`)}
            </button>
          ))}
        </div>

        <div className="flex-1 overflow-y-auto">
          {notifs.length === 0 && !isFetching && (
            <div className="flex flex-col items-center justify-center text-center py-16 px-6">
              <BellIcon className="h-16 w-16 text-primary/30 mb-3" />
              <p className="font-semibold text-foreground">
                {unread === 0 ? t("notifications.empty.allRead") : t("notifications.empty.none")}
              </p>
              <p className="text-sm text-text-secondary mt-1">
                {unread === 0 ? t("notifications.empty.allReadSubtext") : t("notifications.empty.noneSubtext")}
              </p>
            </div>
          )}

          {(["today", "yesterday", "thisWeek", "older"] as const).map((key) => {
            const items = groups[key];
            if (!items.length) return null;
            const labelKey =
              key === "today" ? "common.time.today"
              : key === "yesterday" ? "common.time.yesterday"
              : key === "thisWeek" ? "common.time.thisWeek"
              : "common.time.older";
            return (
              <section key={key}>
                <div className="px-3 py-2 text-xs font-semibold text-text-secondary uppercase tracking-wide bg-muted/50 sticky top-0">
                  {t(labelKey, key)}
                </div>
                {items.map((n) => (
                  <NotificationItem key={n.id} notification={n} onClose={onClose} onSnooze={setSnoozeId} />
                ))}
              </section>
            );
          })}

          {hasNextPage && (
            <div className="p-3 text-center">
              <button onClick={() => fetchNextPage()} disabled={isFetching}
                className="text-sm text-primary font-medium min-h-[44px] px-4">
                {isFetching ? "…" : t("common.actions.loadMore", "Load more")}
              </button>
            </div>
          )}
        </div>
      </aside>

      <SnoozeSheet notificationId={snoozeId} onClose={() => setSnoozeId(null)} />
      <NotificationPreferencesSheet open={prefsOpen} onClose={() => setPrefsOpen(false)} />
    </>
  );
}
