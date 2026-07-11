import { createFileRoute } from "@tanstack/react-router";
import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import i18n from "@/i18n";
import { useAuth } from "@/contexts/AuthContext";
import {
  GreetingWidget, TodayHearingsWidget, StatsWidget, FinancialWidget,
  UpcomingHearingsWidget, MyTasksWidget,
  RecentCasesWidget, ActivityFeedWidget,
} from "@/components/dashboard/widgets";
import { WidgetBoundary } from "@/components/error/WidgetBoundary";
import { WidgetReorderSheet, type WidgetMeta } from "@/components/dashboard/WidgetReorderSheet";
import { FirstRunTip } from "@/components/cd/FirstRunTip";
import { usePullToRefresh } from "@/hooks/usePullToRefresh";
import { PullToRefreshIndicator } from "@/components/pwa/PullToRefreshIndicator";
import { useInvalidateDashboard } from "@/hooks/useDashboard";
import { useDashboardOrder } from "@/hooks/useDashboardOrder";

export const Route = createFileRoute("/_authenticated/dashboard")({
  head: () => ({ meta: [{ title: i18n.t("pages.dashboard.metaTitle") }] }),
  component: DashboardPage,
});

// "quick" intentionally removed — merged into AISpeedDialFab.
// Priority order: what the lawyer needs *today* first (hearings → tasks → upcoming),
// then numbers (stats, finance), then background info (recent, activity).
const DEFAULT_ORDER = [
  "greeting", "today", "tasks", "upcoming",
  "stats", "financial", "recent", "activity",
] as const;
type WidgetKey = (typeof DEFAULT_ORDER)[number];

function DashboardPage() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const role = user?.role ?? "owner";
  const showFinancial = ["owner", "senior_lawyer", "junior_lawyer"].includes(role);
  const showAllCases = role !== "intern";
  const showActivity = role !== "intern";

  // D8: widget order persisted to user_profiles.dashboard_widget_order (DB) with LS fallback.
  const { order, setOrder: persistOrder, reset: resetOrder } = useDashboardOrder(DEFAULT_ORDER);

  // D9: pull-to-refresh
  const invalidate = useInvalidateDashboard();
  const { ref, pull, refreshing, threshold } = usePullToRefresh(async () => {
    invalidate();
    await new Promise((r) => setTimeout(r, 600));
  });

  const widgetMap: Partial<Record<WidgetKey, { label: string; node: React.ReactNode; visible: boolean }>> = {
    greeting: { label: t("dashboard.widgets.greeting", { defaultValue: "Greeting" }),
      node: <WidgetBoundary name="Greeting"><GreetingWidget /></WidgetBoundary>, visible: true },
    today: { label: t("dashboard.widgets.today", { defaultValue: "Today's hearings" }),
      node: <WidgetBoundary name="Today's hearings"><TodayHearingsWidget /></WidgetBoundary>, visible: true },
    stats: { label: t("dashboard.widgets.stats", { defaultValue: "Stats" }),
      node: <WidgetBoundary name="Stats"><StatsWidget /></WidgetBoundary>, visible: true },
    financial: { label: t("dashboard.widgets.financial", { defaultValue: "Financial" }),
      node: <WidgetBoundary name="Financial"><FinancialWidget /></WidgetBoundary>, visible: showFinancial },
    upcoming: { label: t("dashboard.widgets.upcoming", { defaultValue: "Upcoming hearings" }),
      node: <WidgetBoundary name="Upcoming hearings"><UpcomingHearingsWidget /></WidgetBoundary>, visible: true },
    tasks: { label: t("dashboard.widgets.tasks", { defaultValue: "My tasks" }),
      node: <WidgetBoundary name="My tasks"><MyTasksWidget /></WidgetBoundary>, visible: true },
    recent: { label: t("dashboard.widgets.recent", { defaultValue: "Recent cases" }),
      node: <WidgetBoundary name="Recent cases"><RecentCasesWidget /></WidgetBoundary>, visible: showAllCases },
    activity: { label: t("dashboard.widgets.activity", { defaultValue: "Activity" }),
      node: <WidgetBoundary name="Activity"><ActivityFeedWidget /></WidgetBoundary>, visible: showActivity },
  };

  const reorderable: WidgetMeta[] = useMemo(
    () => (DEFAULT_ORDER as readonly string[])
      .filter((k) => widgetMap[k as WidgetKey]?.visible)
      .map((k) => ({ key: k, label: widgetMap[k as WidgetKey]!.label })),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [showFinancial, showAllCases, showActivity, t]
  );

  const reorderableOrder = order.filter((k) => widgetMap[k as WidgetKey]?.visible);

  return (
    // D7: tighter mobile spacing (gap-4) → desktop gap-6
    <div ref={ref} className="flex flex-col gap-4 md:gap-6 pb-20 pt-2">
      <PullToRefreshIndicator pull={pull} threshold={threshold} refreshing={refreshing} />

      <FirstRunTip
        id="dashboard-intro-v1"
        title={t("coach.dashboard.title", { defaultValue: "Welcome — this is your home base" })}
        body={t("coach.dashboard.body", { defaultValue: "Today's hearings, tasks and recent cases all live here. Use the ➕ button below to quickly add anything new." })}
      />

      {/* D8: reorder trigger */}
      <div className="flex justify-end -mb-2">
        <WidgetReorderSheet
          widgets={reorderable}
          order={reorderableOrder}
          onReorder={persistOrder}
          onReset={resetOrder}
        />
      </div>

      {reorderableOrder.map((key) => (
        <div key={key}>{widgetMap[key as WidgetKey]!.node}</div>
      ))}
    </div>
  );
}
