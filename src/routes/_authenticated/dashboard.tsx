import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import i18n from "@/i18n";
import { useAuth } from "@/contexts/AuthContext";
import {
  GreetingWidget, TodayHearingsWidget, StatsWidget, FinancialWidget,
  QuickActionsWidget, UpcomingHearingsWidget, MyTasksWidget,
  RecentCasesWidget, ActivityFeedWidget,
} from "@/components/dashboard/widgets";
import { WidgetBoundary } from "@/components/error/WidgetBoundary";
import { WidgetReorderSheet, type WidgetMeta } from "@/components/dashboard/WidgetReorderSheet";
import { usePullToRefresh } from "@/hooks/usePullToRefresh";
import { PullToRefreshIndicator } from "@/components/pwa/PullToRefreshIndicator";
import { useInvalidateDashboard } from "@/hooks/useDashboard";

export const Route = createFileRoute("/_authenticated/dashboard")({
  head: () => ({ meta: [{ title: i18n.t("pages.dashboard.metaTitle") }] }),
  component: DashboardPage,
});

const ORDER_KEY = "casediary_dashboard_order";
const DEFAULT_ORDER = [
  "greeting", "today", "stats", "financial", "quick",
  "upcoming", "tasks", "recent", "activity",
] as const;
type WidgetKey = (typeof DEFAULT_ORDER)[number];

function DashboardPage() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const role = user?.role ?? "owner";
  const showFinancial = ["owner", "senior_lawyer", "junior_lawyer"].includes(role);
  const showAllCases = role !== "intern";
  const showActivity = role !== "intern";

  // D8: persisted widget order
  const [order, setOrder] = useState<string[]>(DEFAULT_ORDER as unknown as string[]);
  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      const raw = window.localStorage.getItem(ORDER_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as string[];
        // Merge: keep stored order, append any new widget keys at end.
        const merged = [
          ...parsed.filter((k) => (DEFAULT_ORDER as readonly string[]).includes(k)),
          ...DEFAULT_ORDER.filter((k) => !parsed.includes(k)),
        ];
        setOrder(merged);
      }
    } catch { /* ignore */ }
  }, []);
  const persistOrder = (next: string[]) => {
    setOrder(next);
    try { window.localStorage.setItem(ORDER_KEY, JSON.stringify(next)); } catch { /* ignore */ }
  };
  const resetOrder = () => {
    setOrder(DEFAULT_ORDER as unknown as string[]);
    try { window.localStorage.removeItem(ORDER_KEY); } catch { /* ignore */ }
  };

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
    quick: { label: t("dashboard.widgets.quick", { defaultValue: "Quick actions" }),
      node: <WidgetBoundary name="Quick actions"><QuickActionsWidget /></WidgetBoundary>, visible: true },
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
