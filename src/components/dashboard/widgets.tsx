import { Link } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase";
import {
  Scale, Users, Calendar, CheckCircle2, TrendingUp, AlertCircle,
  Plus, UserPlus, CalendarPlus, CheckSquare, Mic, FileText,
  Building2, ArrowRight, Circle, ChevronRight, Clock, Check,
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
import { haptics } from "@/utils/haptics";

/* ------------------------------- Skeleton (D10) -------------------------- */
/** Branded shimmer block. Optionally renders a faint icon hint inside. */
function Sk({ className = "", icon }: { className?: string; icon?: React.ReactNode }) {
  return (
    <div className={`cd-shimmer rounded-md relative overflow-hidden ${className}`}>
      {icon && (
        <div className="absolute inset-0 flex items-center justify-center opacity-25 text-muted-foreground">
          {icon}
        </div>
      )}
    </div>
  );
}

/* ------------------------------- B1 Greeting ------------------------------ */
export function GreetingWidget() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const { data: summary } = useDashboardSummary();
  const first = (user?.full_name || "").split(" ")[0] || "";
  const today = summary?.today_hearings ?? 0;
  const week = summary?.week_hearings ?? 0;
  const pending = summary?.pending_tasks ?? 0;
  const status = today > 0
    ? t("dashboard.status.todayHearings", { count: today })
    : week > 0
      ? t("dashboard.status.weekHearings", { count: week })
      : t("dashboard.status.quietDay");
  const gk = greetingKey();
  const roleLabel = user?.role ? t(`register.roles.${user.role}`, { defaultValue: user.role }) : "";

  return (
    // D1: design-token gradient (works in dark mode), avatar bottom-right corner,
    // role as its own chip below name, inline glass stat chips.
    <div
      className="relative rounded-2xl p-5 text-primary-foreground shadow-[var(--shadow-card)] overflow-hidden"
      style={{
        background:
          "linear-gradient(135deg, var(--primary) 0%, var(--primary-light) 60%, var(--primary-dark) 130%)",
      }}
    >
      {/* Decorative glow */}
      <div
        aria-hidden
        className="pointer-events-none absolute -right-12 -top-12 h-40 w-40 rounded-full opacity-20"
        style={{ background: "radial-gradient(circle, var(--accent) 0%, transparent 70%)" }}
      />
      <div className="relative flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <h2 className="text-xl md:text-2xl font-bold leading-tight">
            {t(`dashboard.greeting.${gk}`, { name: first })}
          </h2>
          {roleLabel && (
            <span
              className="inline-flex items-center mt-1.5 px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase tracking-wide"
              style={{
                background: "color-mix(in oklab, var(--accent) 30%, transparent)",
                color: "var(--accent-light)",
              }}
            >
              {roleLabel}
            </span>
          )}
          <p className="text-sm opacity-85 mt-2">{status}</p>
          <p className="text-[11px] opacity-70 mt-1">
            {formatLocaleDate(new Date(), { weekday: "long", day: "numeric", month: "long", year: "numeric" })}
          </p>
        </div>
        <Avatar name={user?.full_name ?? ""} src={user?.avatar_url ?? undefined} size="md" />
      </div>
      {/* Inline glass stat chips */}
      <div className="relative mt-4 grid grid-cols-3 gap-2">
        <GreetingChip label={t("dashboard.stats.today", { defaultValue: "Today" })} value={today} />
        <GreetingChip label={t("dashboard.stats.week", { defaultValue: "Week" })} value={week} />
        <GreetingChip label={t("dashboard.stats.tasks", { defaultValue: "Tasks" })} value={pending} />
      </div>
    </div>
  );
}

function GreetingChip({ label, value }: { label: string; value: number }) {
  return (
    <div
      className="rounded-lg px-2.5 py-1.5 backdrop-blur-sm"
      style={{ background: "color-mix(in oklab, white 18%, transparent)" }}
    >
      <p className="text-lg font-bold leading-none tabular-nums">{formatLocaleNumber(value)}</p>
      <p className="text-[10px] opacity-80 mt-0.5">{label}</p>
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
        <div className="flex items-center gap-2">
          {data && data.length > 1 && (
            <span className="text-[10px] text-muted-foreground tabular-nums">
              {t("dashboard.today.swipeHint", { defaultValue: "Swipe →" })}
            </span>
          )}
          <span className="text-xs text-muted-foreground">{formatLocaleDate(new Date())}</span>
        </div>
      </div>
      {isLoading ? (
        <div className="space-y-2">
          <Sk className="h-20" icon={<Calendar className="h-6 w-6" />} />
          <Sk className="h-20" icon={<Calendar className="h-6 w-6" />} />
        </div>
      ) : !data || data.length === 0 ? (
        <EmptyState icon={<Calendar className="h-6 w-6" />} title={t("dashboard.today.empty")} action={
          <Link to="/calendar" className="text-sm font-medium text-primary">{t("dashboard.today.viewUpcoming")} →</Link>
        } />
      ) : (
        // D3: snap-scroll carousel — each hearing is a full-width card.
        // Swipe-left → mark done (toast for now), swipe-right → reschedule (calendar).
        <div
          className="-mx-4 px-4 flex gap-3 overflow-x-auto snap-x snap-mandatory pb-2 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden"
          role="list"
        >
          {data.map((h: any) => (
            <HearingCarouselCard key={h.id} hearing={h} />
          ))}
        </div>
      )}
    </Card>
  );
}

function HearingCarouselCard({ hearing: h }: { hearing: any }) {
  const { t } = useTranslation();
  const qc = useQueryClient();
  const isDone = h.status === "completed";
  const markDone = useMutation({
    mutationFn: async () => {
      const { error } = await supabase
        .from("court_dates")
        .update({ status: "completed" })
        .eq("id", h.id);
      if (error) throw error;
    },
    onSuccess: () => {
      haptics.success?.();
      toast.success(t("dashboard.today.markedDone", { defaultValue: "Hearing marked as done" }));
      qc.invalidateQueries({ queryKey: ["dashboard"] });
      qc.invalidateQueries({ queryKey: ["today-hearings"] });
      qc.invalidateQueries({ queryKey: ["case-hearings", h.cases?.id] });
      qc.invalidateQueries({ queryKey: ["calendar"] });
    },
    onError: (e: any) => toast.error(e?.message ?? "Failed"),
  });
  return (
    <div
      role="listitem"
      className="snap-start shrink-0 w-[88%] sm:w-[60%] md:w-[45%] rounded-xl border border-border bg-card overflow-hidden shadow-[var(--shadow-card)]"
    >
      <Link
        to="/cases/$caseId"
        params={{ caseId: h.cases?.id ?? "" }}
        className="block active:scale-[0.98] transition-transform"
      >
        <div className={`h-1 ${STATUS_BAR[h.status] ?? "bg-gray-300"}`} />
        <div className="p-4 min-h-[120px] flex flex-col gap-2">
          <div className="flex items-start justify-between gap-2">
            <h4 className="font-semibold text-base leading-tight line-clamp-2 flex-1">
              {h.cases?.case_title ?? "—"}
            </h4>
            <span className={`px-2 py-0.5 rounded-full text-[10px] font-medium shrink-0 ${STATUS_BADGE[h.status] ?? "bg-muted"}`}>
              {t(`dashboard.hearingStatus.${h.status}`, { defaultValue: h.status ?? "—" })}
            </span>
          </div>
          {h.hearing_time && (
            <p className="text-2xl font-bold tabular-nums" style={{ color: "var(--accent)" }}>
              {formatTime(h.hearing_time)}
            </p>
          )}
          <p className="text-xs text-muted-foreground flex items-center gap-1 truncate">
            <Building2 className="h-3 w-3 shrink-0" />
            {[h.court_name, h.court_room].filter(Boolean).join(" • ") || "—"}
          </p>
          {h.cases?.clients?.full_name && (
            <p className="text-xs text-muted-foreground flex items-center gap-1 truncate">
              <Users className="h-3 w-3 shrink-0" />{h.cases.clients.full_name}
            </p>
          )}
        </div>
      </Link>
      <div className="grid grid-cols-2 border-t border-border text-xs font-medium">
        <Link
          to="/calendar"
          onClick={() => haptics.light?.()}
          className="py-2.5 text-center text-primary hover:bg-primary/5 active:bg-primary/10 transition-colors border-r border-border"
        >
          ↻ {t("dashboard.today.reschedule", { defaultValue: "Reschedule" })}
        </Link>
        <button
          type="button"
          disabled={isDone || markDone.isPending}
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            if (!isDone) markDone.mutate();
          }}
          className="py-2.5 text-center text-emerald-600 hover:bg-emerald-50 active:bg-emerald-100 transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
        >
          ✓ {isDone
            ? t("dashboard.today.done", { defaultValue: "Done" })
            : t("dashboard.today.markDone", { defaultValue: "Mark done" })}
        </button>
      </div>
    </div>
  );
}

/* ------------------------------- B3 Stats -------------------------------- */
function StatCard({ to, icon, value, label, sub, accent, alert }: {
  to: string; icon: React.ReactNode; value: number | string; label: string; sub?: string;
  accent: string; alert?: boolean;
}) {
  return (
    // D2: ring on icon, bigger press feedback, tabular-nums + truncate so big numbers don't overflow.
    <Link
      to={to}
      onClick={() => haptics.light?.()}
      className="block rounded-xl bg-card p-3 shadow-[var(--shadow-card)] border border-border/60 active:scale-[0.96] transition-all hover:border-primary/40 hover:shadow-md"
    >
      <div className="flex items-center justify-between mb-2">
        <div className={`h-10 w-10 rounded-full flex items-center justify-center ring-2 ring-background ${accent}`}>{icon}</div>
        {alert && <span className="h-2 w-2 rounded-full bg-red-500 cd-badge-pulse" />}
      </div>
      <p className="text-2xl font-bold text-foreground leading-none tabular-nums truncate">{value}</p>
      <p className="text-xs text-muted-foreground mt-1.5 truncate">{label}</p>
      {sub && <p className={`text-[11px] mt-0.5 font-medium truncate ${alert ? "text-red-600" : "text-muted-foreground"}`}>{sub}</p>}
    </Link>
  );
}

export function StatsWidget() {
  const { t } = useTranslation();
  const { data, isLoading } = useDashboardSummary();
  if (isLoading) return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
      {[Scale, Users, Calendar, CheckCircle2].map((I, i) => (
        <Sk key={i} className="h-24" icon={<I className="h-7 w-7" />} />
      ))}
    </div>
  );
  const s = data ?? null;
  const overdue = s?.overdue_tasks ?? 0;
  return (
    // D2: 2×2 bento on mobile.
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
      <StatCard to="/cases" icon={<Scale className="h-4 w-4 text-primary" />} accent="bg-primary/10"
        value={formatLocaleNumber(s?.active_cases ?? 0)} label={t("dashboard.stats.activeCases")} />
      <StatCard to="/clients" icon={<Users className="h-4 w-4 text-blue-600" />} accent="bg-blue-100"
        value={formatLocaleNumber(s?.total_clients ?? 0)} label={t("dashboard.stats.clients")} />
      <StatCard to="/calendar" icon={<Calendar className="h-4 w-4" style={{ color: "var(--accent)" }} />}
        accent="bg-[color-mix(in_oklab,var(--accent)_20%,transparent)]"
        value={formatLocaleNumber(s?.week_hearings ?? 0)} label={t("dashboard.stats.weekHearings")} />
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
    haptics.success?.();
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
      {isLoading ? <div className="space-y-2">{[0, 1, 2].map(i => <Sk key={i} className="h-12" icon={<CheckSquare className="h-5 w-5" />} />)}</div>
        : !data || data.length === 0 ? <EmptyState icon={<CheckCircle2 className="h-5 w-5" />} title={t("dashboard.tasks.empty")} />
          : // D5: bigger checkbox (h-6), 48px row, priority dot with white ring for contrast.
            <ul className="space-y-1">
            {data.map((task: any) => {
              const d = task.due_date ? daysUntil(task.due_date) : null;
              const dueLabel = d == null ? null : d < 0 ? t("dashboard.upcoming.overdue") : d === 0 ? t("dashboard.upcoming.today") : d === 1 ? t("dashboard.upcoming.tomorrow") : formatLocaleDate(task.due_date, { day: "numeric", month: "short" });
              const dueCls = d != null && d < 0 ? "text-red-600" : "text-muted-foreground";
              return (
                <li key={task.id} className="flex items-center gap-3 p-2 rounded-lg hover:bg-muted/40 min-h-[48px]">
                  <button onClick={() => onComplete(task.id)}
                    className={`h-6 w-6 rounded-full border-2 shrink-0 ${PRIORITY_BORDER[task.priority] ?? "border-gray-300"} hover:bg-emerald-50 active:scale-90 transition-all flex items-center justify-center group`}
                    aria-label={t("dashboard.tasks.markDone")}>
                    <Check className="h-3.5 w-3.5 text-emerald-600 opacity-0 group-hover:opacity-100 transition-opacity" />
                  </button>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate">{task.title}</p>
                    {task.cases?.case_title && (
                      <p className="text-[11px] text-muted-foreground flex items-center gap-1 truncate">
                        <Scale className="h-3 w-3" />{task.cases.case_title}
                      </p>
                    )}
                  </div>
                  <div className="text-right flex flex-col items-end gap-1 shrink-0">
                    {dueLabel && <p className={`text-[11px] font-medium ${dueCls}`}>{dueLabel}</p>}
                    <span className={`inline-block h-2.5 w-2.5 rounded-full ring-2 ring-background ${PRIORITY_DOT[task.priority] ?? "bg-gray-300"}`} />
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
      {isLoading ? <div className="space-y-2">{[0, 1].map(i => <Sk key={i} className="h-16" icon={<Scale className="h-6 w-6" />} />)}</div>
        : !data || data.length === 0 ? (
          <div className="text-center py-6">
            <Scale className="h-10 w-10 mx-auto text-muted-foreground/50 mb-2" />
            <p className="text-sm text-muted-foreground mb-3">{t("dashboard.recentCases.empty")}</p>
            <Link to="/cases" className="inline-flex items-center gap-1 px-4 py-2 rounded-lg font-medium text-sm text-white"
              style={{ background: "var(--accent)" }}>
              <Plus className="h-4 w-4" />{t("dashboard.recentCases.addNew")}
            </Link>
          </div>
        ) : (
          // D5: card pressable, chevron on right, larger priority dot with ring.
          <ul className="space-y-2">
            {data.map((c: any) => (
              <li key={c.id}>
                <Link
                  to="/cases/$caseId"
                  params={{ caseId: c.id }}
                  className="flex items-center gap-2 rounded-lg border border-border p-3 min-h-[64px] active:scale-[0.98] transition-transform hover:border-primary/40"
                >
                  <span className={`h-2.5 w-2.5 rounded-full ring-2 ring-background shrink-0 ${PRIORITY_DOT[c.priority] ?? "bg-gray-400"}`} />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2 mb-1">
                      <p className="text-sm font-semibold truncate flex-1">{c.case_title}</p>
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-medium shrink-0 ${CASE_STATUS[c.status] ?? "bg-muted"}`}>
                        {t(`dashboard.caseStatus.${c.status}`, { defaultValue: c.status ?? "—" })}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-muted-foreground">
                      {c.clients?.full_name && <span className="flex items-center gap-1 truncate"><Users className="h-3 w-3 shrink-0" />{c.clients.full_name}</span>}
                      {c.court_name && <span className="flex items-center gap-1 truncate"><Building2 className="h-3 w-3 shrink-0" />{c.court_name}</span>}
                    </div>
                  </div>
                  <ChevronRight className="h-4 w-4 text-muted-foreground shrink-0" />
                </Link>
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
  { key: "court", icon: CalendarPlus, color: "bg-[color-mix(in_oklab,var(--accent)_20%,transparent)] text-[color:var(--accent)]", to: "/calendar" },
  { key: "task", icon: CheckSquare, color: "bg-emerald-100 text-emerald-600", to: "/tasks" },
  { key: "voice", icon: Mic, color: "bg-purple-100 text-purple-600", to: "/ai-assistant" },
  { key: "invoice", icon: FileText, color: "bg-orange-100 text-orange-600", to: "/billing" },
] as const;

export function QuickActionsWidget() {
  const { t } = useTranslation();
  return (
    <Card>
      <h3 className="text-base font-semibold mb-3">⚡ {t("dashboard.quick.title")}</h3>
      {/* D4: 3-col mobile compact tiles → no horizontal scroll, all in thumb reach. */}
      <div className="grid grid-cols-3 md:grid-cols-3 lg:grid-cols-6 gap-2">
        {QUICK_ACTIONS.map(({ key, icon: Icon, color, to }) => (
          <Link
            key={key}
            to={to}
            onClick={() => haptics.light?.()}
            className="flex flex-col items-center gap-1.5 p-3 rounded-xl bg-card border border-border min-h-[80px] active:scale-[0.94] transition-transform hover:border-primary/40 hover:shadow-sm"
          >
            <div className={`h-10 w-10 rounded-full flex items-center justify-center ${color}`}><Icon className="h-5 w-5" /></div>
            <span className="text-[11px] font-medium text-center leading-tight line-clamp-2">{t(`dashboard.quick.${key}`)}</span>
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
  court_date_added: { emoji: "📅", cls: "bg-[color-mix(in_oklab,var(--accent)_20%,transparent)]" },
  invoice_paid: { emoji: "💰", cls: "bg-emerald-100" },
  task_completed: { emoji: "✅", cls: "bg-teal-100" },
  document_uploaded: { emoji: "📄", cls: "bg-purple-100" },
  hearing_outcome_recorded: { emoji: "🏛️", cls: "bg-primary/10" },
  voice_note_added: { emoji: "🎤", cls: "bg-purple-100" },
};

function dayGroupKey(iso: string): "today" | "yesterday" | "earlier" {
  const d = new Date(iso);
  const now = new Date();
  const startOfDay = (x: Date) => { const y = new Date(x); y.setHours(0,0,0,0); return y.getTime(); };
  const diff = (startOfDay(now) - startOfDay(d)) / (1000 * 60 * 60 * 24);
  if (diff <= 0) return "today";
  if (diff === 1) return "yesterday";
  return "earlier";
}

export function ActivityFeedWidget() {
  const { t } = useTranslation();
  const { data, isLoading } = useActivityFeed();

  // D6: group by day, right-align timestamps.
  const groups: Record<string, any[]> = { today: [], yesterday: [], earlier: [] };
  (data ?? []).forEach((a: any) => { groups[dayGroupKey(a.created_at)].push(a); });

  // D6 (avatar stack): collapse consecutive entries by the same actor.
  type Stack = { key: string; actor: string; avatar: string | null; items: any[] };
  const stackify = (items: any[]): Stack[] => {
    const out: Stack[] = [];
    for (const it of items) {
      const actor = it.user_profiles?.full_name ?? "";
      const last = out[out.length - 1];
      if (last && last.actor === actor && last.items.length < 3) {
        last.items.push(it);
      } else {
        out.push({ key: it.id, actor, avatar: it.user_profiles?.avatar_url ?? null, items: [it] });
      }
    }
    return out;
  };

  const groupTitle = (k: string) =>
    k === "today" ? t("dashboard.activity.groups.today", { defaultValue: "Today" })
    : k === "yesterday" ? t("dashboard.activity.groups.yesterday", { defaultValue: "Yesterday" })
    : t("dashboard.activity.groups.earlier", { defaultValue: "Earlier" });

  return (
    <Card>
      <h3 className="text-base font-semibold mb-3 flex items-center gap-2">
        <Clock className="h-4 w-4" />{t("dashboard.activity.title")}
      </h3>
      {isLoading ? <div className="space-y-2">{[0, 1, 2].map(i => <Sk key={i} className="h-10" icon={<Clock className="h-4 w-4" />} />)}</div>
        : !data || data.length === 0 ? <EmptyState icon={<Clock className="h-5 w-5" />} title={t("dashboard.activity.empty")} />
          : <div className="space-y-3">
              {(["today", "yesterday", "earlier"] as const).map((gk) =>
                groups[gk].length === 0 ? null : (
                  <div key={gk}>
                    <p className="text-[10px] uppercase tracking-wider font-semibold text-muted-foreground mb-1.5">{groupTitle(gk)}</p>
                    <ul className="space-y-2.5">
                      {stackify(groups[gk]).map((stack) => {
                        const head = stack.items[0];
                        const icon = ACTION_ICONS[head.action_type] ?? { emoji: "•", cls: "bg-muted" };
                        const desc = head.description
                          ?? t(`dashboard.activity.actions.${head.action_type}`, {
                            defaultValue: head.action_type, userName: stack.actor, entityName: head.entity_name ?? "",
                          });
                        return (
                          <li key={stack.key} className="flex items-start gap-2.5">
                            <div className="relative shrink-0">
                              <div className={`h-8 w-8 rounded-full flex items-center justify-center text-sm ${icon.cls}`}>{icon.emoji}</div>
                              {stack.items.length > 1 && (
                                <span className="absolute -bottom-1 -right-1 h-4 min-w-[16px] px-1 rounded-full bg-primary text-primary-foreground text-[9px] font-bold flex items-center justify-center tabular-nums ring-2 ring-card">
                                  {stack.items.length}
                                </span>
                              )}
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className="text-xs leading-snug">{desc}</p>
                              {stack.items.length > 1 && (
                                <p className="text-[10px] text-muted-foreground mt-0.5">
                                  {t("dashboard.activity.andMore", { count: stack.items.length - 1, defaultValue: "+{{count}} more" })}
                                </p>
                              )}
                            </div>
                            <p className="text-[10px] text-muted-foreground shrink-0 tabular-nums">{relativeTime(head.created_at)}</p>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                )
              )}
            </div>}
    </Card>
  );
}