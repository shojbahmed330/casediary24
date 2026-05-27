import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { X, Play, Pause, RotateCcw, Check } from "lucide-react";
import { useTaskDetail, useCompleteTask } from "@/hooks/useTasks";
import { localeDigits } from "@/utils/bengaliCalendar";
import { toast } from "sonner";

const POMODORO_MIN = 25;
const BREAK_MIN = 5;

export function FocusMode({ taskId, onClose }: { taskId: string | null; onClose: () => void }) {
  const { t } = useTranslation();
  const { data: task } = useTaskDetail(taskId ?? undefined);
  const complete = useCompleteTask();
  const [phase, setPhase] = useState<"focus" | "break">("focus");
  const [remaining, setRemaining] = useState(POMODORO_MIN * 60);
  const [running, setRunning] = useState(false);
  const [round, setRound] = useState(1);
  const tick = useRef<number | null>(null);

  useEffect(() => {
    if (!running) return;
    tick.current = window.setInterval(() => {
      setRemaining((s) => {
        if (s <= 1) {
          window.clearInterval(tick.current!);
          setRunning(false);
          const next = phase === "focus" ? "break" : "focus";
          if (phase === "focus") setRound((r) => r + 1);
          setPhase(next);
          toast.success(t(phase === "focus" ? "tasks.focusMode.breakStart" : "tasks.focusMode.focusStart"));
          return (next === "focus" ? POMODORO_MIN : BREAK_MIN) * 60;
        }
        return s - 1;
      });
    }, 1000);
    return () => { if (tick.current) window.clearInterval(tick.current); };
  }, [running, phase, t]);

  useEffect(() => () => { if (tick.current) window.clearInterval(tick.current); }, []);

  if (!taskId || !task) return null;

  const mm = String(Math.floor(remaining / 60)).padStart(2, "0");
  const ss = String(remaining % 60).padStart(2, "0");
  const total = (phase === "focus" ? POMODORO_MIN : BREAK_MIN) * 60;
  const pct = ((total - remaining) / total) * 100;

  const reset = () => {
    setRunning(false);
    setRemaining((phase === "focus" ? POMODORO_MIN : BREAK_MIN) * 60);
  };

  const finish = async () => {
    await complete.mutateAsync(task.id);
    toast.success(t("tasks.feedback.completed"));
    onClose();
  };

  return (
    <div className="fixed inset-0 z-[60] bg-background flex flex-col" role="dialog" aria-label={t("tasks.focusMode.title")}>
      <div className="flex items-center justify-between px-4 py-3 border-b border-border">
        <p className="text-sm font-medium">{t("tasks.focusMode.title")}</p>
        <button onClick={onClose} className="p-2 rounded-lg hover:bg-secondary" aria-label={t("common.close", { defaultValue: "Close" })}>
          <X className="h-5 w-5" />
        </button>
      </div>

      <div className="flex-1 flex flex-col items-center justify-center px-6 text-center gap-6">
        <p className="text-xs uppercase tracking-wider text-muted-foreground">{t(`tasks.focusMode.${phase}`)}</p>
        <h2 className="text-2xl font-bold text-foreground leading-tight max-w-md">{task.title}</h2>

        <div className="relative h-64 w-64">
          <svg className="absolute inset-0 -rotate-90" viewBox="0 0 100 100">
            <circle cx="50" cy="50" r="46" fill="none" stroke="hsl(var(--secondary))" strokeWidth="4" />
            <circle cx="50" cy="50" r="46" fill="none" stroke="hsl(var(--primary))" strokeWidth="4"
              strokeDasharray={`${2 * Math.PI * 46}`}
              strokeDashoffset={`${2 * Math.PI * 46 * (1 - pct / 100)}`}
              strokeLinecap="round" />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <p className="text-6xl font-mono tabular-nums font-bold text-foreground">{mm}:{ss}</p>
            <p className="text-xs text-muted-foreground mt-2">
              {t("tasks.focusMode.round", { n: localeDigits(round) })}
            </p>
          </div>
        </div>

        <div className="flex gap-3">
          <button onClick={reset} className="h-12 w-12 rounded-full border border-border flex items-center justify-center" aria-label="reset">
            <RotateCcw className="h-5 w-5" />
          </button>
          <button onClick={() => setRunning((r) => !r)}
            className="h-14 px-8 rounded-full bg-primary text-primary-foreground font-semibold inline-flex items-center gap-2">
            {running ? <><Pause className="h-5 w-5" /> {t("tasks.focusMode.pause")}</> : <><Play className="h-5 w-5" /> {t("tasks.focusMode.start")}</>}
          </button>
          <button onClick={finish} className="h-12 w-12 rounded-full bg-emerald-600 text-white flex items-center justify-center" aria-label="complete">
            <Check className="h-5 w-5" />
          </button>
        </div>

        <p className="text-xs text-muted-foreground max-w-xs">{t("tasks.focusMode.hint")}</p>
      </div>
    </div>
  );
}