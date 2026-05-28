import { Link } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import {
  Scale, Users, Calendar, CheckCircle2, TrendingUp, AlertCircle,
  Plus, UserPlus, CalendarPlus, CheckSquare, Mic, FileText,
  Building2, ArrowRight, Circle, ChevronRight, Clock,
} from "lucide-react";
import { Card } from "@/components/cd/Card";
import { EmptyState } from "@/components/cd/EmptyState";
import { Avatar } from "@/components/cd/Avatar";
import { useAuth } from "@/contexts/AuthContext";
import {
  useDashboardSummary, useTodayHearings, useUpcomingHearings, useRecentCases,
  useMyTasks, useActivityFeed, useCompleteTask,
} from "@/hooks/useDashboard";
import {
  formatLocaleDate, formatLocaleNumber, formatLocaleCurrency, dayMonth, formatTime,
  greetingKey, relativeTime, daysUntil,
} from "@/utils/formatLocale";

/* ------------------------------- Skeleton -------------------------------- */
function Sk({ className = "" }: { className?: string }) {
  return <div className={`animate-pulse bg-muted rounded-md ${className}`} />;
}

/* ------------------------------- B1 Greeting ------------------------------ */
export function GreetingWidget() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const { data: summary } = useDashboardSummary();
  const first = (user?.full_name || "").split(" ")[0] || "";
  const today = summary?.today_hearings ?? 0;
  const week = summary?.week_hearings ?? 0;
  const status = today > 0
    ? t("dashboard.status.todayHearings", { count: today })
    : week > 0
      ? t("dashboard.status.weekHearings", { count: week })
      : t("dashboard.status.quietDay");
  const gk = greetingKey();
  const roleLabel = user?.role ? t(`register.roles.${user.role}`, { defaultValue: user.role }) : "";

  return (
    <div className="rounded-2xl p-5 text-white shadow-[var(--shadow-card)]"
      style={{ background: "linear-gradient(135deg, hsl(var(--primary)) 0%, #2d5494 100%)" }}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <h2 className="text-xl font-bold leading-tight">
            {t(`dashboard.greeting.${gk}`, { name: first })}
          </h2>
          <p className="text-sm opacity-80 mt-1">{status}</p>
          <p className="text-xs opacity-70 mt-2">
            {formatLocaleDate(new Date(), { weekday: "long", day: "numeric", month: "long", year: "numeric" })}
          </p>
        </div>
        <div className="text-center">
          <Avatar name={user?.full_name ?? ""} src={user?.avatar_url ?? undefined} size="lg" />
          {roleLabel && (
            <p className="text-[10px] mt-1 font-medium" style={{ color: "hsl(var(--accent))" }}>
              {roleLabel}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

/* ------------------------------- B2 Today's hearings --------------------- */
const STATUS_BAR: Record<string, string> = {
  scheduled: "bg-primary", completed: "bg-emerald-500",
  adjourned: "bg-orange-500", urgent: "bg-red-500", cancelled: "bg-gray-400",
};
const STATUS_BADGE: Record<string, string> = {
  scheduled: "bg-primary/10 text-primary",
  completed: "bg-emerald-100 text-emerald-700",
  adjourned: "bg-orange-100 text-orange-700",
  urgent: "bg-red-100 text-red-700",
  cancelled: "bg-gray-100 text-gray-600",
};

export function TodayHearingsWidget() {
  const { t } = useTranslation();
  const { data, isLoading } = useTodayHearings();
  return (
    <Card>
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-base font-semibold">⚖️ {t("dashboard.today.title")}</h3>
        <span className="text-xs text-muted-foreground">{formatLocaleDate(new Date())}</span>
      </div>
      {isLoading ? (
        <div className="space-y-2"><Sk className="h-20" /><Sk className="h-20" /></div>
      ) : !data || data.length === 0 ? (
        <EmptyState icon={<Calendar className="h-6 w-6" />} title={t("dashboard.today.empty")} action={
          <Link to="/calendar" className="text-sm font-medium text-primary">{t("dashboard.today.viewUpcoming")} →</Link>
        } />
      ) : (
        <ul className="space-y-2">
          {data.map((h: any) => (
            <li key={h.id} className="flex gap-3 rounded-lg border border-border bg-card p-3">
              <div className={`w-1 rounded-full ${STATUS_BAR[h.status] ?? "bg-gray-300"}`} />
              <div className="flex-1 min-w-0">
                <p className="font-semibold truncate">{h.cases?.case_title ?? "—"}</p>
                <p className="text-xs text-muted-foreground truncate">
                  {[h.court_name, h.court_room].filter(Boolean).join(" • ")}
                </p>
                <div className="flex flex-wrap items-center gap-2 mt-1.5">
                  {h.hearing_time && (
                    <span className="px-2 py-0.5 rounded-full text-[11px] font-medium"
                      style={{ background: "color-mix(in oklab, hsl(var(--accent)) 20%, transparent)", color: "hsl(var(--accent))" }}>
                      {formatTime(h.hearing_time)}
                    </span>
                  )}
                  {h.hearing_type && (
                    <span className="px-2 py-0.5 rounded-full bg-muted text-[11px] text-muted-foreground">{h.hearing_type}</span>
                  )}
                  {h.cases?.clients?.full_name && (
                    <span className="text-[11px] text-muted-foreground flex items-center gap-1">
                      <Users className="h-3 w-3" />{h.cases.clients.full_name}
                    </span>
                  )}
                </div>
              </div>
              <span className={`self-start px-2 py-0.5 rounded-full text-[11px] font-medium ${STATUS_BADGE[h.status] ?? "bg-muted"}`}>
                {t(`dashboard.hearingStatus.${h.status}`, { defaultValue: h.status ?? "—" })}
              </span>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

/* ------------------------------- B3 Stats -------------------------------- */
function StatCard({ to, icon, value, label, sub, accent, alert }: {
  to: string; icon: React.ReactNode; value: number | string; label: string; sub?: string;
  accent: string; alert?: boolean;
}) {
  return (
    <Link to={to} className="block rounded-xl bg-card p-3 shadow-[var(--shadow-card)] active:scale-[0.97] transition-transform">
      <div className="flex items-center justify-between mb-2">
        <div className={`h-9 w-9 rounded-full flex items-center justify-center ${accent}`}>{icon}</div>
      </div>
      <p className="text-2xl font-bold text-foreground leading-none">{value}</p>
      <p className="text-xs text-muted-foreground mt-1.5">{label}</p>
      {sub && <p className={`text-[11px] mt-0.5 font-medium ${alert ? "text-red-600" : "text-muted-foreground"}`}>{sub}</p>}
    </Link>
  );
}

export function StatsWidget() {
  const { t } = useTranslation();
  const { data, isLoading } = useDashboardSummary();
  if (isLoading) return <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">{[0, 1, 2, 3].map(i => <Sk key={i} className="h-24" />)}</div>;
  const s = data ?? null;
  const overdue = s?.overdue_tasks ?? 0;
  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
      <StatCard to="/cases" icon={<Scale className="h-4 w-4 text-primary" />} accent="bg-primary/10"
        value={formatLocaleNumber(s?.active_cases ?? 0)} label={t("dashboard.stats.activeCases")} />
      <StatCard to="/clients" icon={<Users className="h-4 w-4 text-blue-600" />} accent="bg-blue-100"
        value={formatLocaleNumber(s?.total_clients ?? 0)} label={t("dashboard.stats.clients")} />
      <StatCard to="/calendar" icon={<Calendar className="h-4 w-4" style={{ color: "hsl(var(--accent))" }} />}
        accent="" value={formatLocaleNumber(s?.week_hearings ?? 0)} label={t("dashboard.stats.weekHearings")} />
      <StatCard to="/tasks"
        icon={<CheckCircle2 className={`h-4 w-4 ${overdue ? "text-red-600" : "text-emerald-600"}`} />}
        accent={overdue ? "bg-red-100" : "bg-emerald-100"}
        value={formatLocaleNumber(s?.pending_tasks ?? 0)} label={t("dashboard.stats.pendingTasks")}
        sub={overdue > 0 ? t("dashboard.stats.overdueCount", { count: overdue }) : undefined} alert={overdue > 0} />
    </div>
  );
}

/* ------------------------------- B4 Financial ---------------------------- */
export function FinancialWidget() {
  const { t } = useTranslation();
  const { data } = useDashboardSummary();
  if (data?.month_income == null) return null;
  const unpaid = data.unpaid_invoices ?? 0;
  return (
    <Card>
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-base font-semibold">💰 {t("dashboard.financial.title")}</h3>
        <Link to="/billing" className="text-xs font-medium text-primary inline-flex items-center gap-0.5">
          {t("dashboard.financial.details")} <ArrowRight className="h-3 w-3" />
        </Link>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-lg p-3" style={{ background: "#F0FDF4" }}>
          <TrendingUp className="h-4 w-4 text-emerald-600 mb-1.5" />
          <p className="text-lg font-bold text-foreground">{formatLocaleCurrency(data.month_income ?? 0)}</p>
          <p className="text-[11px] text-muted-foreground mt-0.5">{t("dashboard.financial.monthIncome")}</p>
        </div>
        <div className="rounded-lg p-3" style={{ background: unpaid > 0 ? "#FFFBEB" : undefined }}>
          <AlertCircle className={`h-4 w-4 mb-1.5 ${unpaid > 0 ? "text-amber-600" : "text-muted-foreground"}`} />
          <p className="text-lg font-bold text-foreground">{formatLocaleCurrency(unpaid)}</p>
          <p className="text-[11px] text-muted-foreground mt-0.5">{t("dashboard.financial.unpaid")}</p>
          <p className="text-[10px] mt-1 font-medium" style={{ color: unpaid > 0 ? "#D97706" : "#10B981" }}>
            {unpaid > 0 ? t("dashboard.financial.collectSoon") : t("dashboard.financial.allPaid")}
          </p>
        </div>
      </div>
    </Card>
  );
}

/* ------------------------------- B5 Upcoming ----------------------------- */
function daysBadge(d: number, t: any) {
  if (d < 0) return { text: t("dashboard.upcoming.overdue"), cls: "bg-red-100 text-red-700" };
  if (d === 0) return { text: t("dashboard.upcoming.today"), cls: "bg-[hsl(var(--accent))]/20 text-[hsl(var(--accent))]" };
  if (d === 1) return { text: t("dashboard.upcoming.tomorrow"), cls: "bg-primary/10 text-primary" };
  return { text: t("dashboard.upcoming.inDays", { count: d }), cls: "bg-muted text-muted-foreground" };
}

export function UpcomingHearingsWidget() {
  const { t } = useTranslation();
  const { data, isLoading } = useUpcomingHearings();
  return (
    <Card>
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-base font-semibold">📅 {t("dashboard.upcoming.title")}</h3>
        <Link to="/calendar" className="text-xs text-primary font-medium">{t("dashboard.viewAll")} →</Link>
      </div>
      {isLoading ? <div className="space-y-2">{[0, 1, 2].map(i => <Sk key={i} className="h-12" />)}</div>
        : !data || data.length === 0 ? <EmptyState icon={<Calendar className="h-5 w-5" />} title={t("dashboard.upcoming.empty")} />
          : <ul className="divide-y divide-border">
            {data.map((h: any) => {
              const dm = dayMonth(h.hearing_date);
              const b = daysBadge(daysUntil(h.hearing_date), t);
              return (
                <li key={h.id} className="flex items-center gap-3 py-2.5">
                  <div className="w-12 text-center">
                    <p className="text-lg font-bold text-primary leading-none">{dm.day}</p>
                    <p className="text-[10px] text-muted-foreground uppercase mt-0.5">{dm.month}</p>
                  </div>
                  <div className="w-px h-8 bg-border" />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold truncate">{h.cases?.case_title ?? "—"}</p>
                    <p className="text-[11px] text-muted-foreground truncate">{h.court_name}</p>
                  </div>
                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-medium ${b.cls}`}>{b.text}</span>
                </li>
              );
            })}
          </ul>}
    </Card>
  );
}

/* ------------------------------- B6 My Tasks ----------------------------- */
const PRIORITY_BORDER: Record<string, string> = {
  low: "border-gray-300", normal: "border-primary", high: "border-orange-500", urgent: "border-red-500",
};
const PRIORITY_DOT: Record<string, string> = {
  low: "bg-gray-400", normal: "bg-primary", high: "bg-orange-500", urgent: "bg-red-500",
};

export function MyTasksWidget() {
  const { t } = useTranslation();
  const { data, isLoading } = useMyTasks();
  const complete = useCompleteTask();

  const onComplete = (id: string) => {
    complete.mutate(id, {
      onSuccess: () => toast.success(t("dashboard.tasks.completed")),
    });
  };

  return (
    <Card>
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-base font-semibold">✅ {t("dashboard.tasks.title")}</h3>
        <Link to="/tasks" className="text-xs text-primary font-medium">{t("dashboard.viewAll")} →</Link>
      </div>
      {isLoading ? <div className="space-y-2">{[0, 1, 2].map(i => <Sk key={i} className="h-10" />)}</div>
        : !data || data.length === 0 ? <EmptyState icon={<CheckCircle2 className="h-5 w-5" />} title={t("dashboard.tasks.empty")} />
          : <ul className="space-y-2">
            {data.map((task: any) => {
              const d = task.due_date ? daysUntil(task.due_date) : null;
              const dueLabel = d == null ? null : d < 0 ? t("dashboard.upcoming.overdue") : d === 0 ? t("dashboard.upcoming.today") : d === 1 ? t("dashboard.upcoming.tomorrow") : formatLocaleDate(task.due_date, { day: "numeric", month: "short" });
              const dueCls = d != null && d < 0 ? "text-red-600" : "text-muted-foreground";
              return (
                <li key={task.id} className="flex items-center gap-3 p-2 rounded-lg hover:bg-muted/40">
                  <button onClick={() => onComplete(task.id)}
                    className={`h-5 w-5 rounded-full border-2 ${PRIORITY_BORDER[task.priority] ?? "border-gray-300"} hover:bg-emerald-100 transition-colors flex items-center justify-center`}
                    aria-label={t("dashboard.tasks.markDone")}>
                    <Circle className="h-2 w-2 opacity-0" />
                  </button>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate">{task.title}</p>
                    {task.cases?.case_title && (
                      <p className="text-[11px] text-muted-foreground flex items-center gap-1 truncate">
                        <Scale className="h-3 w-3" />{task.cases.case_title}
                      </p>
                    )}
                  </div>
                  <div className="text-right">
                    {dueLabel && <p className={`text-[11px] font-medium ${dueCls}`}>{dueLabel}</p>}
                    <span className={`inline-block h-2 w-2 rounded-full ${PRIORITY_DOT[task.priority] ?? "bg-gray-300"} mt-1`} />
                  </div>
                </li>
              );
            })}
          </ul>}
    </Card>
  );
}

/* ------------------------------- B7 Recent Cases ------------------------- */
const CASE_STATUS: Record<string, string> = {
  active: "bg-blue-100 text-blue-700", pending: "bg-amber-100 text-amber-700",
  hearing: "bg-primary/10 text-primary", judgement_pending: "bg-purple-100 text-purple-700",
  won: "bg-emerald-100 text-emerald-700", lost: "bg-red-100 text-red-700",
  settled: "bg-teal-100 text-teal-700", withdrawn: "bg-gray-100 text-gray-700",
  archived: "bg-gray-100 text-gray-500",
};

export function RecentCasesWidget() {
  const { t } = useTranslation();
  const { data, isLoading } = useRecentCases();
  return (
    <Card>
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-base font-semibold">⚖️ {t("dashboard.recentCases.title")}</h3>
        <Link to="/cases" className="text-xs text-primary font-medium">{t("dashboard.viewAll")} →</Link>
      </div>
      {isLoading ? <div className="space-y-2">{[0, 1].map(i => <Sk key={i} className="h-16" />)}</div>
        : !data || data.length === 0 ? (
          <div className="text-center py-6">
            <Scale className="h-10 w-10 mx-auto text-muted-foreground/50 mb-2" />
            <p className="text-sm text-muted-foreground mb-3">{t("dashboard.recentCases.empty")}</p>
            <Link to="/cases" className="inline-flex items-center gap-1 px-4 py-2 rounded-lg font-medium text-sm text-white"
              style={{ background: "hsl(var(--accent))" }}>
              <Plus className="h-4 w-4" />{t("dashboard.recentCases.addNew")}
            </Link>
          </div>
        ) : (
          <ul className="space-y-2">
            {data.map((c: any) => (
              <li key={c.id} className="rounded-lg border border-border p-3">
                <div className="flex items-start justify-between gap-2 mb-1">
                  <p className="text-sm font-semibold truncate flex-1">{c.case_title}</p>
                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-medium ${CASE_STATUS[c.status] ?? "bg-muted"}`}>
                    {t(`dashboard.caseStatus.${c.status}`, { defaultValue: c.status ?? "—" })}
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-muted-foreground">
                  {c.clients?.full_name && <span className="flex items-center gap-1"><Users className="h-3 w-3" />{c.clients.full_name}</span>}
                  {c.court_name && <span className="flex items-center gap-1"><Building2 className="h-3 w-3" />{c.court_name}</span>}
                  <span className="flex items-center gap-1 ml-auto">
                    <span className={`h-1.5 w-1.5 rounded-full ${PRIORITY_DOT[c.priority] ?? "bg-gray-400"}`} />
                    {t(`dashboard.priority.${c.priority}`, { defaultValue: c.priority ?? "—" })}
                  </span>
                </div>
              </li>
            ))}
          </ul>
        )}
    </Card>
  );
}

/* ------------------------------- B8 Quick Actions ------------------------ */
const QUICK_ACTIONS = [
  { key: "case", icon: Plus, color: "bg-primary/10 text-primary", to: "/cases" },
  { key: "client", icon: UserPlus, color: "bg-blue-100 text-blue-600", to: "/clients" },
  { key: "court", icon: CalendarPlus, color: "bg-[hsl(var(--accent))]/20 text-[hsl(var(--accent))]", to: "/calendar" },
  { key: "task", icon: CheckSquare, color: "bg-emerald-100 text-emerald-600", to: "/tasks" },
  { key: "voice", icon: Mic, color: "bg-purple-100 text-purple-600", to: "/ai-assistant" },
  { key: "invoice", icon: FileText, color: "bg-orange-100 text-orange-600", to: "/billing" },
] as const;

export function QuickActionsWidget() {
  const { t } = useTranslation();
  return (
    <Card>
      <h3 className="text-base font-semibold mb-3">⚡ {t("dashboard.quick.title")}</h3>
      <div className="grid grid-cols-2 gap-2">
        {QUICK_ACTIONS.map(({ key, icon: Icon, color, to }) => (
          <Link key={key} to={to} onClick={() => toast.info(t("common.comingSoonDesc"))}
            className="flex items-center gap-2.5 p-3 rounded-xl bg-card border border-border active:scale-[0.97] transition-transform">
            <div className={`h-8 w-8 rounded-full flex items-center justify-center ${color}`}><Icon className="h-4 w-4" /></div>
            <span className="text-sm font-medium">{t(`dashboard.quick.${key}`)}</span>
          </Link>
        ))}
      </div>
    </Card>
  );
}

/* ------------------------------- B9 Activity Feed ------------------------ */
const ACTION_ICONS: Record<string, { emoji: string; cls: string }> = {
  case_created: { emoji: "⚖️", cls: "bg-primary/10" },
  client_added: { emoji: "👤", cls: "bg-blue-100" },
  court_date_added: { emoji: "📅", cls: "bg-[hsl(var(--accent))]/20" },
  invoice_paid: { emoji: "💰", cls: "bg-emerald-100" },
  task_completed: { emoji: "✅", cls: "bg-teal-100" },
  document_uploaded: { emoji: "📄", cls: "bg-purple-100" },
  hearing_outcome_recorded: { emoji: "🏛️", cls: "bg-primary/10" },
  voice_note_added: { emoji: "🎤", cls: "bg-purple-100" },
};

export function ActivityFeedWidget() {
  const { t } = useTranslation();
  const { data, isLoading } = useActivityFeed();
  return (
    <Card>
      <h3 className="text-base font-semibold mb-3 flex items-center gap-2">
        <Clock className="h-4 w-4" />{t("dashboard.activity.title")}
      </h3>
      {isLoading ? <div className="space-y-2">{[0, 1, 2].map(i => <Sk key={i} className="h-10" />)}</div>
        : !data || data.length === 0 ? <EmptyState icon={<Clock className="h-5 w-5" />} title={t("dashboard.activity.empty")} />
          : <ul className="space-y-2.5">
            {data.map((a: any) => {
              const icon = ACTION_ICONS[a.action_type] ?? { emoji: "•", cls: "bg-muted" };
              const actor = a.user_profiles?.full_name ?? "";
              const desc = a.description
                ?? t(`dashboard.activity.actions.${a.action_type}`, {
                  defaultValue: a.action_type, userName: actor, entityName: a.entity_name ?? "",
                });
              return (
                <li key={a.id} className="flex items-start gap-2.5">
                  <div className={`h-8 w-8 rounded-full flex items-center justify-center text-sm ${icon.cls}`}>{icon.emoji}</div>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs leading-snug">{desc}</p>
                    <p className="text-[10px] text-muted-foreground mt-0.5">{relativeTime(a.created_at)}</p>
                  </div>
                </li>
              );
            })}
          </ul>}
    </Card>
  );
}