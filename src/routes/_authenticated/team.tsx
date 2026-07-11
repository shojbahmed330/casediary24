import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Search, UserPlus, Clock, X, Users, Briefcase, ListChecks, Activity } from "lucide-react";
import { toast } from "sonner";
import { useTranslation } from "react-i18next";
import i18n from "@/i18n";
import { PageHeader } from "@/components/cd/PageHeader";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { useTeamMembers, useCancelInvitation, useInviteMember, useTeamMonthActivityCount, buildInviteUrl, type MemberFilter, type MemberRow } from "@/hooks/useTeam";
import { usePermissions } from "@/hooks/usePermissions";
import { MemberCard } from "@/components/team/MemberCard";
import { InviteMemberSheet } from "@/components/team/InviteMemberSheet";
import { MemberDetailSheet } from "@/components/team/MemberDetailSheet";
import { WorkloadDashboard } from "@/components/team/WorkloadDashboard";
import { TeamActivityFeed } from "@/components/team/TeamActivityFeed";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/team")({
  head: () => ({ meta: [{ title: i18n.t("pages.team.metaTitle", "Team") }] }),
  component: Page,
});

const FILTERS: MemberFilter[] = ["all", "lawyers", "clerks", "interns", "inactive"];

function Page() {
  const { t } = useTranslation();
  const { canInviteMembers } = usePermissions();
  const [filter, setFilter] = useState<MemberFilter>("all");
  const [search, setSearch] = useState("");
  const [tab, setTab] = useState("members");
  const [inviteOpen, setInviteOpen] = useState(false);
  const [selected, setSelected] = useState<MemberRow | null>(null);
  const [detailOpen, setDetailOpen] = useState(false);

  const { data, isLoading } = useTeamMembers({ filter, search });
  const { data: monthActivity = 0 } = useTeamMonthActivityCount();
  const cancelInvite = useCancelInvitation();
  const inviteAgain = useInviteMember();

  const stats = useMemo(() => {
    const members = data?.members ?? [];
    return {
      members: members.length,
      cases: members.reduce((s, m) => s + (m.active_cases ?? 0), 0),
      tasks: members.reduce((s, m) => s + (m.pending_tasks ?? 0), 0),
      activity: monthActivity,
    };
  }, [data, monthActivity]);

  return (
    <div className="space-y-4">
      <PageHeader
        title={t("team.page.title")}
        subtitle={t("team.page.subtitle")}
        action={
          canInviteMembers ? (
            <Button onClick={() => setInviteOpen(true)} className="min-h-[44px]">
              <UserPlus className="h-4 w-4 mr-1.5" />
              {t("team.member.invite")}
            </Button>
          ) : null
        }
      />

      {/* Stats strip — compact single row, icons instead of large numbers */}
      <div className="flex items-center justify-between gap-2 mb-1 px-3 py-2 rounded-xl border border-border bg-card text-sm flex-wrap">
        <span className="inline-flex items-center gap-1.5 text-foreground">
          <Users className="h-3.5 w-3.5 text-primary shrink-0" />
          <span className="font-semibold tabular-nums">{stats.members}</span>
          <span className="text-muted-foreground text-xs">{t("team.stats.totalMembers")}</span>
        </span>
        <span className="text-border hidden sm:inline">·</span>
        <span className="inline-flex items-center gap-1.5 text-foreground">
          <Briefcase className="h-3.5 w-3.5 text-accent-foreground shrink-0" />
          <span className="font-semibold tabular-nums">{stats.cases}</span>
          <span className="text-muted-foreground text-xs">{t("team.stats.activeCases")}</span>
        </span>
        <span className="text-border hidden sm:inline">·</span>
        <span className="inline-flex items-center gap-1.5 text-foreground">
          <ListChecks className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
          <span className="font-semibold tabular-nums">{stats.tasks}</span>
          <span className="text-muted-foreground text-xs">{t("team.stats.pendingTasks")}</span>
        </span>
        <span className="text-border hidden sm:inline">·</span>
        <span className="inline-flex items-center gap-1.5 text-foreground">
          <Activity className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
          <span className="font-semibold tabular-nums">{stats.activity}</span>
          <span className="text-muted-foreground text-xs">{t("team.stats.thisMonthActivity")}</span>
        </span>
      </div>

      <Tabs value={tab} onValueChange={setTab}>
        <TabsList className="grid grid-cols-3 w-full">
          <TabsTrigger value="members">{t("team.tabs.members")}</TabsTrigger>
          <TabsTrigger value="workload">{t("team.tabs.workload")}</TabsTrigger>
          <TabsTrigger value="activity">{t("team.tabs.activity")}</TabsTrigger>
        </TabsList>

        <TabsContent value="members" className="space-y-3 pt-3">
          <div className="flex gap-2 overflow-x-auto pb-1">
            {FILTERS.map((f) => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className={cn(
                  "shrink-0 rounded-full px-3 py-1.5 text-xs font-medium border min-h-[36px]",
                  filter === f ? "bg-primary text-primary-foreground border-primary" : "bg-card border-border",
                )}
              >
                {t(`team.filter.${f}`)}
              </button>
            ))}
          </div>

          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-text-secondary" />
            <Input
              placeholder={t("team.search.placeholder")}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9"
            />
          </div>

          {isLoading ? (
            <div className="space-y-2">
              {[0, 1, 2].map((i) => <Skeleton key={i} className="h-24 w-full" />)}
            </div>
          ) : (
            <div className="space-y-2">
              {(data?.members ?? []).map((m) => (
                <MemberCard
                  key={m.id}
                  member={m}
                  onTap={() => { setSelected(m); setDetailOpen(true); }}
                  onChangeRole={() => { setSelected(m); setDetailOpen(true); }}
                  onDeactivate={() => { setSelected(m); setDetailOpen(true); }}
                  onRemove={() => { setSelected(m); setDetailOpen(true); }}
                />
              ))}
            </div>
          )}

          {(data?.pending ?? []).length > 0 && (
            <div className="space-y-2 pt-3">
              <h4 className="text-sm font-semibold text-text-secondary">{t("team.member.pending")}</h4>
              {data!.pending.map((inv) => {
                const expired = new Date(inv.expires_at) < new Date();
                return (
                  <div
                    key={inv.id}
                    className="rounded-xl border border-dashed border-border bg-card p-3 flex items-center gap-3"
                  >
                    <div className="h-10 w-10 rounded-full bg-secondary flex items-center justify-center">
                      <Clock className="h-5 w-5 text-text-secondary" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="font-medium text-sm">{inv.phone || inv.email || "—"}</div>
                      <div className="text-xs text-text-secondary">
                        {t(`team.role.${inv.intended_role}`)}
                      </div>
                      <div className={cn("text-xs", expired ? "text-red-600" : "text-text-secondary")}>
                        {new Date(inv.expires_at).toLocaleDateString()}
                      </div>
                    </div>
                    <div className="flex items-center gap-1">
                      {!expired && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={async () => {
                            const link = buildInviteUrl(inv.invite_token);
                            const phone = inv.phone?.replace(/\D/g, "");
                            const msg = t("team.invite.whatsappMessage", { firm_name: "", link });
                            const url = phone
                              ? `https://wa.me/${phone}?text=${encodeURIComponent(msg)}`
                              : `https://wa.me/?text=${encodeURIComponent(msg)}`;
                            window.open(url, "_blank");
                          }}
                          className="min-h-[44px]"
                        >
                          {t("team.member.resendInvite")}
                        </Button>
                      )}
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={async () => {
                          await cancelInvite.mutateAsync(inv.id);
                          toast.success(t("team.feedback.cancelled"));
                        }}
                        className="min-h-[44px] min-w-[44px]"
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {(data?.inactive ?? []).length > 0 && (
            <Collapsible className="pt-3">
              <CollapsibleTrigger className="w-full flex items-center justify-between text-sm font-semibold text-text-secondary py-2">
                {t("team.filter.inactive")} ({data!.inactive.length})
              </CollapsibleTrigger>
              <CollapsibleContent className="space-y-2 pt-1">
                {data!.inactive.map((m) => (
                  <MemberCard
                    key={m.id}
                    member={m}
                    onTap={() => { setSelected(m); setDetailOpen(true); }}
                  />
                ))}
              </CollapsibleContent>
            </Collapsible>
          )}
        </TabsContent>

        <TabsContent value="workload" className="pt-3">
          <WorkloadDashboard />
        </TabsContent>

        <TabsContent value="activity" className="pt-3">
          <TeamActivityFeed />
        </TabsContent>
      </Tabs>

      <InviteMemberSheet open={inviteOpen} onOpenChange={setInviteOpen} />
      <MemberDetailSheet open={detailOpen} onOpenChange={setDetailOpen} member={selected} />
    </div>
  );
}
