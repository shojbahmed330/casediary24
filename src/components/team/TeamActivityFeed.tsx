import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useTeamActivity, useTeamMembers } from "@/hooks/useTeam";
import { MemberAvatar } from "./MemberAvatar";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

const TYPES = ["all", "case", "task", "document", "court_date", "invoice", "client"];

function relative(date: string) {
  const d = new Date(date);
  const diff = (Date.now() - d.getTime()) / 1000;
  if (diff < 60) return `${Math.floor(diff)}s`;
  if (diff < 3600) return `${Math.floor(diff / 60)}m`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h`;
  return `${Math.floor(diff / 86400)}d`;
}

export function TeamActivityFeed() {
  const { t } = useTranslation();
  const [memberId, setMemberId] = useState<string | null>(null);
  const [type, setType] = useState<string>("all");
  const { data: teamData } = useTeamMembers();
  const { data, isLoading } = useTeamActivity({ memberId, type });

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        <button
          onClick={() => setMemberId(null)}
          className={cn(
            "shrink-0 rounded-full px-3 py-1.5 text-xs font-medium border min-h-[44px] min-w-[44px]",
            memberId === null ? "bg-primary text-primary-foreground border-primary" : "bg-card border-border",
          )}
        >
          {t("team.filter.all")}
        </button>
        {teamData?.members.map((m) => (
          <button
            key={m.id}
            onClick={() => setMemberId(m.id)}
            className={cn(
              "shrink-0 rounded-full p-1",
              memberId === m.id && "ring-2 ring-primary",
            )}
          >
            <MemberAvatar name={m.full_name} url={m.avatar_url} size={36} />
          </button>
        ))}
      </div>
      <div className="flex items-center justify-end">
        <Select value={type} onValueChange={setType}>
          <SelectTrigger className="w-44 h-9">
            <SelectValue placeholder={t("team.activity.actionType")} />
          </SelectTrigger>
          <SelectContent>
            {TYPES.map((typ) => (
              <SelectItem key={typ} value={typ}>
                {typ === "all" ? t("team.filter.all") : typ}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      {isLoading ? (
        <div className="space-y-2">
          {[0, 1, 2].map((i) => <Skeleton key={i} className="h-14 w-full" />)}
        </div>
      ) : (data ?? []).length === 0 ? (
        <div className="text-center text-sm text-text-secondary py-10">{t("team.activity.empty")}</div>
      ) : (
        <ul className="space-y-2">
          {(data ?? []).map((a: any) => (
            <li key={a.id} className="flex items-start gap-3 bg-card border border-border rounded-lg p-3">
              <MemberAvatar
                name={a.user_profiles?.full_name ?? "?"}
                url={a.user_profiles?.avatar_url}
                size={32}
              />
              <div className="flex-1 min-w-0">
                <div className="text-sm">
                  <span className="font-medium">{a.user_profiles?.full_name ?? "—"}</span>{" "}
                  <span className="text-text-secondary">
                    {a.description || a.action_type}
                  </span>{" "}
                  {a.entity_name && <span className="font-medium">{a.entity_name}</span>}
                </div>
                <div className="text-xs text-text-secondary mt-0.5">{relative(a.created_at)}</div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}