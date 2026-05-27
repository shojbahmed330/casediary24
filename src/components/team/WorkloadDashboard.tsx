import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useMemberWorkload } from "@/hooks/useTeam";
import { MemberAvatar } from "./MemberAvatar";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

type WL = {
  user_id: string;
  full_name: string;
  role: string;
  avatar_url: string | null;
  active_cases: number;
  pending_tasks: number;
  overdue_tasks: number;
  upcoming_hearings: number;
};

function statusOf(w: WL): "overloaded" | "balanced" | "light" {
  if (w.active_cases > 15 || w.pending_tasks > 25) return "overloaded";
  if (w.active_cases < 5 && w.pending_tasks < 10) return "light";
  return "balanced";
}

function Bar({ label, value, max, colorClass }: { label: string; value: number; max: number; colorClass: string }) {
  const pct = max > 0 ? Math.min(100, (value / max) * 100) : 0;
  return (
    <div>
      <div className="flex items-center justify-between text-xs mb-1">
        <span className="text-text-secondary">{label}</span>
        <span className="font-semibold">{value}</span>
      </div>
      <div className="h-2 rounded-full bg-secondary overflow-hidden">
        <div
          className={cn("h-full transition-all duration-700 ease-out", colorClass)}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}

export function WorkloadDashboard({ onReassign }: { onReassign?: (userId: string) => void }) {
  const { t } = useTranslation();
  const { data, isLoading } = useMemberWorkload();
  const list = (data ?? []) as WL[];

  const maxes = useMemo(() => ({
    cases: Math.max(1, ...list.map((x) => x.active_cases)),
    tasks: Math.max(1, ...list.map((x) => x.pending_tasks)),
    overdue: Math.max(1, ...list.map((x) => x.overdue_tasks)),
    hearings: Math.max(1, ...list.map((x) => x.upcoming_hearings)),
  }), [list]);

  const totals = useMemo(() => ({
    cases: list.reduce((s, x) => s + x.active_cases, 0),
    tasks: list.reduce((s, x) => s + x.pending_tasks, 0),
    hearings: list.reduce((s, x) => s + x.upcoming_hearings, 0),
  }), [list]);

  const overloaded = list.find((x) => statusOf(x) === "overloaded");
  const light = list.find((x) => statusOf(x) === "light");

  if (isLoading) {
    return (
      <div className="space-y-3">
        {[0, 1, 2].map((i) => <Skeleton key={i} className="h-44 w-full" />)}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="bg-secondary rounded-lg p-3 text-sm text-foreground">
        {t("team.workload.summary", { cases: totals.cases, tasks: totals.tasks, hearings: totals.hearings })}
      </div>
      {overloaded && light && (
        <div className="rounded-lg border border-amber-300 bg-amber-50 dark:bg-amber-900/20 p-3 text-sm">
          <p className="text-foreground mb-2">
            {t("team.workload.redistribute", { overloaded: overloaded.full_name, light: light.full_name })}
          </p>
          <button
            onClick={() => onReassign?.(overloaded.user_id)}
            className="text-primary font-medium text-sm underline"
          >
            {t("team.workload.redistributeBtn")}
          </button>
        </div>
      )}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {list.map((w) => {
          const status = statusOf(w);
          return (
            <div key={w.user_id} className="bg-card border border-border rounded-xl p-4 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <MemberAvatar name={w.full_name} url={w.avatar_url} size={40} />
                  <div>
                    <div className="font-semibold">{w.full_name}</div>
                    <div className="text-xs text-text-secondary">{t(`team.role.${w.role}`)}</div>
                  </div>
                </div>
                <span
                  className={cn(
                    "rounded-full px-2 py-1 text-[11px] font-medium",
                    status === "overloaded" && "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300",
                    status === "balanced" && "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300",
                    status === "light" && "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300",
                  )}
                >
                  {t(`team.workload.${status}`)}
                </span>
              </div>
              <div className="space-y-2.5">
                <Bar label={t("team.workload.activeCases")} value={w.active_cases} max={maxes.cases} colorClass="bg-primary" />
                <Bar label={t("team.workload.pendingTasks")} value={w.pending_tasks} max={maxes.tasks} colorClass="bg-[#C9A84C]" />
                {w.overdue_tasks > 0 && (
                  <Bar label={t("team.workload.overdueTasks")} value={w.overdue_tasks} max={maxes.overdue} colorClass="bg-red-500" />
                )}
                <Bar label={t("team.workload.upcomingHearings")} value={w.upcoming_hearings} max={maxes.hearings} colorClass="bg-teal-500" />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}