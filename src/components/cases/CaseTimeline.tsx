import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Calendar, FileText, Edit3, Users, StickyNote, Activity as ActivityIcon, FilePlus, Gavel } from "lucide-react";
import { useCaseActivity } from "@/hooks/useCases";
import { LoadingSpinner } from "@/components/cd/LoadingSpinner";
import { EmptyState } from "@/components/cd/EmptyState";
import { Avatar } from "@/components/cd/Avatar";
import { relativeTime, formatLocaleDate } from "@/utils/formatLocale";

const ICON: Record<string, any> = {
  case_added: FilePlus,
  case_updated: Edit3,
  case_status_changed: Edit3,
  case_won: Gavel,
  case_lost: Gavel,
  court_date_added: Calendar,
  hearing_outcome_recorded: Gavel,
  note_added: StickyNote,
  document_uploaded: FileText,
  team_member_added: Users,
};

export function CaseTimeline({ caseId }: { caseId: string }) {
  const { t } = useTranslation();
  const activity = useCaseActivity(caseId);
  const [limit, setLimit] = useState(20);
  if (activity.isLoading) return <div className="flex justify-center py-8"><LoadingSpinner /></div>;
  const items = activity.data ?? [];
  if (items.length === 0) {
    return <EmptyState icon={<ActivityIcon className="h-6 w-6" />} title={t("cases.timeline.empty")} />;
  }
  const visible = items.slice(0, limit);
  const hasMore = items.length > limit;
  return (
    <div className="relative pl-6">
      <div className="absolute left-3 top-0 bottom-0 w-px bg-border" />
      <ul className="space-y-3">
        {visible.map((a: any) => {
          const Icon = ICON[a.action_type] ?? ActivityIcon;
          const label = t(`cases.timeline.${shortKey(a.action_type)}`, { defaultValue: a.action_type });
          return (
            <li key={a.id} className="relative">
              <span className="absolute -left-[18px] top-1 h-7 w-7 rounded-full bg-primary text-primary-foreground flex items-center justify-center shadow-sm">
                <Icon className="h-3.5 w-3.5" />
              </span>
              <div className="bg-card border border-border rounded-xl p-3">
                <div className="flex items-start justify-between gap-2">
                  <p className="text-sm font-medium text-foreground">{label}</p>
                  <span className="text-[11px] text-text-secondary whitespace-nowrap">{relativeTime(a.created_at)}</span>
                </div>
                {a.entity_name && (
                  <p className="text-xs text-text-secondary mt-0.5 truncate">{a.entity_name}</p>
                )}
                {a.metadata?.date && (
                  <p className="text-xs text-text-secondary mt-0.5">{formatLocaleDate(a.metadata.date)}</p>
                )}
                {a.user_profiles && (
                  <div className="flex items-center gap-2 mt-2">
                    <Avatar name={a.user_profiles.full_name} src={a.user_profiles.avatar_url} size="sm" />
                    <span className="text-[11px] text-text-secondary">{a.user_profiles.full_name}</span>
                  </div>
                )}
              </div>
            </li>
          );
        })}
      </ul>
      {hasMore && (
        <div className="mt-4 flex justify-center">
          <button
            onClick={() => setLimit((n) => n + 20)}
            className="px-4 h-9 min-h-[36px] rounded-full bg-secondary text-text-secondary text-xs font-medium hover:bg-secondary/80"
          >
            {t("common.loadMore", { defaultValue: "Load more" })} ({items.length - limit})
          </button>
        </div>
      )}
    </div>
  );
}

function shortKey(at: string): string {
  if (at.startsWith("case_added")) return "filed";
  if (at.startsWith("court_date") || at === "hearing_outcome_recorded") return "hearing";
  if (at === "note_added") return "note";
  if (at.includes("status")) return "status";
  if (at.startsWith("document")) return "document";
  if (at.startsWith("team")) return "team";
  return "status";
}