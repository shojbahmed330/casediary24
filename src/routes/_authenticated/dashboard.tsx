import { createFileRoute } from "@tanstack/react-router";
import i18n from "@/i18n";
import { useAuth } from "@/contexts/AuthContext";
import {
  GreetingWidget, TodayHearingsWidget, StatsWidget, FinancialWidget,
  QuickActionsWidget, UpcomingHearingsWidget, MyTasksWidget,
  RecentCasesWidget, ActivityFeedWidget,
} from "@/components/dashboard/widgets";
import { WidgetBoundary } from "@/components/error/WidgetBoundary";

export const Route = createFileRoute("/_authenticated/dashboard")({
  head: () => ({ meta: [{ title: i18n.t("pages.dashboard.metaTitle") }] }),
  component: DashboardPage,
});

function DashboardPage() {
  const { user } = useAuth();
  const role = user?.role ?? "owner";
  const showFinancial = ["owner", "senior_lawyer", "junior_lawyer"].includes(role);
  const showAllCases = role !== "intern";
  const showActivity = role !== "intern";

  return (
    <div className="flex flex-col gap-6 pb-20 pt-4">
      <WidgetBoundary name="Greeting"><GreetingWidget /></WidgetBoundary>
      <WidgetBoundary name="Today's hearings"><TodayHearingsWidget /></WidgetBoundary>
      <WidgetBoundary name="Stats"><StatsWidget /></WidgetBoundary>
      {showFinancial && <WidgetBoundary name="Financial"><FinancialWidget /></WidgetBoundary>}
      <WidgetBoundary name="Quick actions"><QuickActionsWidget /></WidgetBoundary>
      <WidgetBoundary name="Upcoming hearings"><UpcomingHearingsWidget /></WidgetBoundary>
      <WidgetBoundary name="My tasks"><MyTasksWidget /></WidgetBoundary>
      {showAllCases && <WidgetBoundary name="Recent cases"><RecentCasesWidget /></WidgetBoundary>}
      {showActivity && <WidgetBoundary name="Activity"><ActivityFeedWidget /></WidgetBoundary>}
    </div>
  );
}
