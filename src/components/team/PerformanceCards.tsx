import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Briefcase, CheckCircle2, Gavel, FileText, Mic, Target } from "lucide-react";
import { useMemberPerformance } from "@/hooks/useTeam";
import { cn } from "@/lib/utils";

type Period = "this" | "last" | "last3";

function periodToDate(p: Period) {
  const d = new Date();
  if (p === "this") return new Date(d.getFullYear(), d.getMonth(), 1);
  if (p === "last") return new Date(d.getFullYear(), d.getMonth() - 1, 1);
  return new Date(d.getFullYear(), d.getMonth() - 2, 1);
}

export function PerformanceCards({ userId }: { userId: string }) {
  const { t } = useTranslation();
  const [period, setPeriod] = useState<Period>("this");
  const { data } = useMemberPerformance(userId, periodToDate(period));

  const onTimeRate = data?.tasks_completed
    ? Math.round(((data.tasks_on_time ?? 0) / data.tasks_completed) * 100)
    : 0;
  const onTimeColor =
    onTimeRate >= 80 ? "text-green-600" : onTimeRate >= 60 ? "text-amber-500" : "text-red-500";

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {(["this", "last", "last3"] as Period[]).map((p) => (
          <button
            key={p}
            onClick={() => setPeriod(p)}
            className={cn(
              "shrink-0 rounded-full px-3 py-1.5 text-xs font-medium border min-h-[36px]",
              period === p ? "bg-primary text-primary-foreground border-primary" : "bg-card border-border",
            )}
          >
            {t(
              p === "this" ? "common.time.thisMonth" : p === "last" ? "common.time.lastMonth" : "team.performance.last3Months",
              p === "this" ? "This month" : p === "last" ? "Last month" : "Last 3 months",
            )}
          </button>
        ))}
      </div>
      <div className="grid grid-cols-2 gap-2.5">
        <Stat icon={<Briefcase className="h-4 w-4" />} label={t("team.performance.casesHandled")} value={data?.cases_handled ?? 0} color="text-primary" />
        <Stat icon={<CheckCircle2 className="h-4 w-4" />} label={t("team.performance.tasksCompleted")} value={data?.tasks_completed ?? 0} color="text-green-600" />
        <Stat icon={<Target className="h-4 w-4" />} label={t("team.performance.onTimeRate")} value={`${onTimeRate}%`} color={onTimeColor} />
        <Stat icon={<Gavel className="h-4 w-4" />} label={t("team.performance.hearingsAttended")} value={data?.hearings_attended ?? 0} color="text-primary" />
        <Stat icon={<FileText className="h-4 w-4" />} label={t("team.performance.documentsUploaded")} value={data?.documents_uploaded ?? 0} color="text-purple-600" />
        <Stat icon={<Mic className="h-4 w-4" />} label={t("team.performance.voiceNotes")} value={data?.voice_notes_recorded ?? 0} color="text-teal-600" />
      </div>
    </div>
  );
}

function Stat({ icon, label, value, color }: { icon: React.ReactNode; label: string; value: number | string; color: string }) {
  return (
    <div className="rounded-xl border border-border bg-card p-3">
      <div className={cn("flex items-center gap-1.5", color)}>
        {icon}
        <span className="text-2xl font-bold">{value}</span>
      </div>
      <div className="text-xs text-text-secondary mt-1">{label}</div>
    </div>
  );
}