import { createFileRoute, Link } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { ChevronLeft } from "lucide-react";
import i18n from "@/i18n";
import { useReminders } from "@/hooks/useCalendar";
import { formatLocaleDate, formatTime } from "@/utils/formatLocale";

export const Route = createFileRoute("/_authenticated/calendar/reminders")({
  head: () => ({ meta: [{ title: i18n.t("calendar.reminders.metaTitle") }] }),
  component: RemindersPage,
});

function RemindersPage() {
  const { t } = useTranslation();
  const { data, isLoading } = useReminders();
  const now = Date.now();
  const upcoming = (data ?? []).filter((r: any) => new Date(r.scheduled_for).getTime() >= now);
  const past = (data ?? []).filter((r: any) => new Date(r.scheduled_for).getTime() < now);

  return (
    <div className="space-y-4">
      <Link to="/calendar" className="inline-flex items-center text-sm text-primary">
        <ChevronLeft className="h-4 w-4" /> {t("calendar.reminders.backToCalendar")}
      </Link>
      <h1 className="text-xl font-semibold">{t("calendar.reminders.pageTitle")}</h1>

      <section>
        <h2 className="text-sm font-semibold mb-2">{t("calendar.reminders.upcoming")}</h2>
        {isLoading && <p className="text-xs text-muted-foreground">{t("common.loading")}</p>}
        {!isLoading && upcoming.length === 0 && (
          <p className="text-xs text-muted-foreground">{t("calendar.reminders.empty")}</p>
        )}
        <ul className="space-y-2">
          {upcoming.map((r: any) => (
            <li key={r.id} className="rounded-xl border border-border bg-card p-3">
              <p className="text-sm font-medium">{r.court_dates?.cases?.case_title ?? "—"}</p>
              <p className="text-xs text-muted-foreground">
                {r.reminder_type} · {formatLocaleDate(r.scheduled_for, { day: "numeric", month: "short", year: "numeric" })}
                {" · "}{formatTime(new Date(r.scheduled_for).toTimeString().slice(0, 5))}
              </p>
              <p className="text-[11px] text-muted-foreground">{r.status}</p>
            </li>
          ))}
        </ul>
      </section>

      {past.length > 0 && (
        <section>
          <h2 className="text-sm font-semibold mb-2">{t("calendar.reminders.past")}</h2>
          <ul className="space-y-2 opacity-70">
            {past.slice(0, 30).map((r: any) => (
              <li key={r.id} className="rounded-xl border border-border bg-card p-3 text-xs">
                {r.court_dates?.cases?.case_title ?? "—"} · {r.status}
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}