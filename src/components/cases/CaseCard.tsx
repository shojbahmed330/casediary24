import { Link } from "@tanstack/react-router";
import { Calendar, User, Mic, MoreVertical, Flame, AlertTriangle, ChevronRight, Check } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Avatar } from "@/components/cd/Avatar";
import { CaseStatusBadge, PRIORITY_BORDER, PriorityChip } from "./CaseStatusBadge";
import type { CasePriority } from "@/hooks/useCases";
import { formatLocaleDate, relativeTime, daysUntil } from "@/utils/formatLocale";

export function CaseCard({
  c, onMore, selected, selectable, onToggleSelect,
}: {
  c: any;
  onMore?: (c: any) => void;
  selected?: boolean;
  selectable?: boolean;
  onToggleSelect?: (id: string) => void;
}) {
  const { t } = useTranslation();
  const next = c.next_hearing_date || c.court_dates?.[0]?.hearing_date;
  const days = next ? daysUntil(next) : null;
  const lawyer = c.user_profiles;
  const client = c.clients;
  const priority = (c.priority ?? "normal") as NonNullable<CasePriority>;

  // C1: icon hint for color-blind users on high-urgency cases.
  const PriorityIcon = priority === "urgent" ? Flame : priority === "high" ? AlertTriangle : null;

  // C7: countdown chip with urgency colors.
  const countdown = (() => {
    if (days == null) return null;
    if (days < 0)  return { text: t("cases.countdown.overdue", { count: -days, defaultValue: "{{count}}d overdue" }), cls: "bg-red-500/15 text-red-700 dark:text-red-300" };
    if (days === 0) return { text: t("cases.countdown.today", { defaultValue: "Today" }),                     cls: "bg-accent/20 text-[color:var(--accent)] font-semibold" };
    if (days === 1) return { text: t("cases.countdown.tomorrow", { defaultValue: "Tomorrow" }),               cls: "bg-orange-500/15 text-orange-700 dark:text-orange-300" };
    if (days <= 3)  return { text: t("cases.countdown.inDays",   { count: days, defaultValue: "in {{count}}d" }), cls: "bg-amber-500/15 text-amber-700 dark:text-amber-300" };
    return            { text: t("cases.countdown.inDays",   { count: days, defaultValue: "in {{count}}d" }), cls: "bg-muted text-muted-foreground" };
  })();

  const handleClick = (e: React.MouseEvent) => {
    if (selectable) { e.preventDefault(); onToggleSelect?.(c.id); }
  };
  const handleLongPress = () => onToggleSelect?.(c.id);

  return (
    <Link
      to="/cases/$caseId"
      params={{ caseId: c.id }}
      onClick={handleClick}
      onContextMenu={(e) => { e.preventDefault(); onToggleSelect?.(c.id); }}
      className={`relative block bg-card rounded-xl border border-l-[6px] overflow-hidden ${PRIORITY_BORDER[priority]} ${selected ? "border-primary ring-2 ring-primary/40" : "border-border"} shadow-[var(--shadow-card)] p-3 active:scale-[0.99] transition`}
    >
      {/* C1: corner ribbon for urgent cases — visible to color-blind users too */}
      {priority === "urgent" && !selectable && (
        <span
          className="absolute -top-px -right-px bg-red-600 text-white text-[9px] font-bold tracking-wide px-2 py-0.5 rounded-bl-md shadow"
          aria-label={t("cases.priority.urgent") as string}
        >
          {t("cases.priority.urgent", { defaultValue: "URGENT" }).toString().toUpperCase()}
        </span>
      )}
      {/* C10: selection checkbox overlay */}
      {selectable && (
        <span
          className={`absolute top-2 right-2 h-6 w-6 rounded-full border-2 flex items-center justify-center ${selected ? "bg-primary border-primary text-primary-foreground" : "bg-card border-border"}`}
          aria-hidden
        >
          {selected && <Check className="h-3.5 w-3.5" />}
        </span>
      )}

      <div className="flex items-start gap-2">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-1.5 min-w-0">
            {PriorityIcon && (
              <PriorityIcon
                className={`h-4 w-4 shrink-0 ${priority === "urgent" ? "text-red-600" : "text-orange-500"}`}
                aria-label={t(`cases.priority.${priority}`) as string}
              />
            )}
            <p className="font-semibold text-[15px] text-foreground truncate">{c.case_title}</p>
          </div>
          <p className="text-xs text-text-secondary truncate mt-0.5">
            {c.case_number ? `${t("cases.caseNo")}: ${c.case_number}` : t("cases.noNumber")}
            {c.court_name ? ` • ${c.court_name}` : ""}
          </p>
        </div>
        {!selectable && <CaseStatusBadge status={c.status} />}
      </div>

      <div className="flex items-center justify-between mt-2">
        <div className="flex items-center gap-1.5 text-xs text-foreground min-w-0">
          <User className="h-3.5 w-3.5 text-text-secondary shrink-0" />
          <span className="truncate">{client?.full_name ?? t("cases.noClient")}</span>
        </div>
        {lawyer && (
          <div className="flex items-center gap-1.5">
            <Avatar name={lawyer.full_name} src={lawyer.avatar_url} size="sm" />
            <span className="text-[11px] text-text-secondary truncate max-w-[80px]">{lawyer.full_name?.split(" ")[0]}</span>
          </div>
        )}
      </div>

      {/* C7: prominent countdown chip + priority dot */}
      <div className="flex items-center justify-between mt-2 pt-2 border-t border-border/60">
        <div className="flex items-center gap-2 min-w-0 flex-wrap">
          {next ? (
            <span className={`inline-flex items-center gap-1 px-2 h-6 rounded-full text-[11px] font-medium ${countdown!.cls}`}>
              <Calendar className="h-3 w-3 shrink-0" />
              {countdown!.text}
              <span className="opacity-60 ml-0.5">· {formatLocaleDate(next, { day: "numeric", month: "short" })}</span>
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
              <Calendar className="h-3.5 w-3.5" />{t("cases.noDate")}
            </span>
          )}
          <PriorityChip priority={priority} />
        </div>
        <div className="flex items-center gap-1">
          <span className="text-[11px] text-muted-foreground hidden sm:inline">{relativeTime(c.updated_at ?? c.created_at)}</span>
          {onMore ? (
            <button
              onClick={(e) => { e.preventDefault(); onMore(c); }}
              className="p-1.5 rounded-md hover:bg-secondary"
              aria-label="more"
            >
              <MoreVertical className="h-3.5 w-3.5" />
            </button>
          ) : (
            <ChevronRight className="h-4 w-4 text-muted-foreground shrink-0" aria-hidden />
          )}
        </div>
      </div>
    </Link>
  );
}

export function CaseCardSkeleton() {
  return <div className="h-[110px] rounded-xl bg-muted/40 animate-pulse" />;
}

export { Mic };