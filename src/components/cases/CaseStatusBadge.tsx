import { useTranslation } from "react-i18next";
import type { CaseStatus, CasePriority } from "@/hooks/useCases";

const STATUS_COLORS: Record<string, string> = {
  active: "bg-blue-500/15 text-blue-700 dark:text-blue-300 border-blue-500/30",
  pending: "bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30",
  hearing: "bg-primary/15 text-primary border-primary/30",
  judgement_pending: "bg-purple-500/15 text-purple-700 dark:text-purple-300 border-purple-500/30",
  won: "bg-green-500/15 text-green-700 dark:text-green-300 border-green-500/30",
  lost: "bg-red-500/15 text-red-700 dark:text-red-300 border-red-500/30",
  settled: "bg-teal-500/15 text-teal-700 dark:text-teal-300 border-teal-500/30",
  withdrawn: "bg-muted text-muted-foreground border-border",
  archived: "bg-muted text-muted-foreground border-border",
};

export function CaseStatusBadge({ status }: { status: CaseStatus }) {
  const { t } = useTranslation();
  return (
    // C1: bumped padding + size for legibility on mobile.
    <span className={`inline-flex items-center px-2.5 h-7 rounded-full text-xs font-semibold border whitespace-nowrap ${STATUS_COLORS[status] ?? STATUS_COLORS.active}`}>
      {t(`cases.status.${status}`)}
    </span>
  );
}

export const PRIORITY_BORDER: Record<NonNullable<CasePriority>, string> = {
  urgent: "border-l-red-600",
  high: "border-l-orange-500",
  normal: "border-l-primary",
  low: "border-l-muted-foreground",
};

export const PRIORITY_DOT: Record<NonNullable<CasePriority>, string> = {
  urgent: "bg-red-600",
  high: "bg-orange-500",
  normal: "bg-primary",
  low: "bg-muted-foreground",
};

export function PriorityChip({ priority }: { priority: CasePriority | null }) {
  const { t } = useTranslation();
  const p = priority ?? "normal";
  return (
    <span className="inline-flex items-center gap-1 text-[11px] text-text-secondary">
      <span className={`inline-block w-1.5 h-1.5 rounded-full ${PRIORITY_DOT[p]}`} />
      {t(`cases.priority.${p}`)}
    </span>
  );
}