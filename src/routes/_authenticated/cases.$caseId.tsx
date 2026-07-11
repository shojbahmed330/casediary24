import { useState } from "react";
import { createFileRoute, useNavigate, useParams, Link } from "@tanstack/react-router";
import { ArrowLeft, Edit, Plus, Calendar, FileText, Users, Activity, Pin, Trash2, CheckCircle2, Clock, Sparkles, Info, ListChecks, StickyNote, GitBranch, ChevronDown, CalendarClock } from "lucide-react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Avatar } from "@/components/cd/Avatar";
import { Button } from "@/components/cd/Button";
import { Card } from "@/components/cd/Card";
import { LoadingSpinner } from "@/components/cd/LoadingSpinner";
import { EmptyState } from "@/components/cd/EmptyState";
import { CaseStatusBadge } from "@/components/cases/CaseStatusBadge";
import { AddCaseSheet } from "@/components/cases/AddCaseSheet";
import { AddHearingSheet } from "@/components/cases/AddHearingSheet";
import { CaseStatusChangeSheet } from "@/components/cases/CaseStatusChangeSheet";
import { HearingOutcomeSheet } from "@/components/cases/HearingOutcomeSheet";
import { CaseTimeline } from "@/components/cases/CaseTimeline";
import { CaseDocumentsTab } from "@/components/cases/CaseDocumentsTab";
import { CaseTasksTab } from "@/components/tasks/CaseTasksTab";
import {
  useCaseDetail, useCaseHearings, useCaseNotes, useCaseTeam, useCaseActivity,
  useAddCaseNote, useDeleteCaseNote, useTogglePinCaseNote,
} from "@/hooks/useCases";
import { formatLocaleDate, relativeTime } from "@/utils/formatLocale";

export const Route = createFileRoute("/_authenticated/cases/$caseId")({
  component: CaseDetailPage,
});

const NOTE_TYPES = ["general","strategy","legal_point","client_instruction","court_observation","reminder"];
const NOTE_BORDER: Record<string, string> = {
  general: "border-l-muted-foreground", strategy: "border-l-primary",
  legal_point: "border-l-blue-500", client_instruction: "border-l-accent",
  court_observation: "border-l-green-500", reminder: "border-l-red-500",
};

function CaseDetailPage() {
  const { caseId } = useParams({ from: "/_authenticated/cases/$caseId" });
  const { t } = useTranslation();
  const navigate = useNavigate();
  const detail = useCaseDetail(caseId);
  const [editOpen, setEditOpen] = useState(false);
  const [hearingOpen, setHearingOpen] = useState(false);
  const [statusOpen, setStatusOpen] = useState(false);

  if (detail.isLoading) return <div className="flex justify-center py-16"><LoadingSpinner /></div>;
  if (!detail.data) return <EmptyState icon={<FileText className="h-7 w-7" />} title={t("cases.notFound")} />;
  const { case: c, summary } = detail.data;

  return (
    <div className="-mx-4 -mt-4 md:mx-0 md:mt-0">
      <div className="bg-primary text-primary-foreground p-4 md:rounded-2xl">
        <div className="flex items-center gap-2 mb-3">
          <button onClick={() => navigate({ to: "/cases" })} className="p-2 -ml-2">
            <ArrowLeft className="h-5 w-5" />
          </button>
          <h2 className="text-base font-semibold flex-1 truncate">{c.case_title}</h2>
          <button onClick={() => setEditOpen(true)} className="p-2"><Edit className="h-5 w-5" /></button>
        </div>
        <p className="text-xl font-semibold leading-tight">{c.case_title}</p>
        <p className="text-sm opacity-80 mt-1">
          {c.case_number ? `${t("cases.caseNo")}: ${c.case_number}` : t("cases.noNumber")}
        </p>
        {c.court_name && <p className="text-xs opacity-70 mt-0.5">{c.court_name}</p>}
        <div className="flex items-center gap-2 mt-3 flex-wrap">
          <CaseStatusBadge status={c.status} />
          {summary.days_since_filing > 0 && (
            <span className="text-xs opacity-80">{t("cases.daysRunning", { n: summary.days_since_filing })}</span>
          )}
          <button
            onClick={() =>
              navigate({
                to: "/ai-assistant",
                search: {
                  mode: "case_analysis",
                  caseId: c.id,
                  context: `${c.case_title}${c.case_number ? ` (${c.case_number})` : ""}${c.court_name ? ` — ${c.court_name}` : ""}`,
                },
              })
            }
            className="ml-auto inline-flex items-center gap-1 px-3 h-8 min-h-[32px] rounded-full bg-accent/20 text-accent-foreground text-xs font-medium hover:bg-accent/30"
          >
            <Sparkles className="h-3.5 w-3.5" />
            {t("ai.context.analyzeCase")}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-4 gap-2 -mt-3 mx-2 bg-card rounded-xl shadow-[var(--shadow-card)] p-3 relative z-10">
        <Stat label={t("cases.stats.totalHearings")} value={summary.total_hearings} />
        <Stat label={t("cases.stats.completed")} value={summary.completed_hearings} />
        <Stat label={t("cases.stats.next")} value={summary.next_hearing ? formatLocaleDate(summary.next_hearing.date) : "—"} small />
        <Stat label={t("cases.stats.docs")} value={summary.document_count} />
      </div>

      {/* CD1: Priority "Next Hearing" hero — most-asked info visible without scrolling */}
      {summary.next_hearing ? (
        <div className="mx-2 mt-3 rounded-2xl border border-accent/40 bg-accent/10 p-3 flex items-center gap-3">
          <div className="h-12 w-12 shrink-0 rounded-xl bg-accent/20 text-accent-foreground flex items-center justify-center">
            <CalendarClock className="h-6 w-6" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-[11px] uppercase tracking-wide text-text-secondary">{t("cases.stats.next")}</p>
            <p className="font-semibold text-foreground truncate">{formatLocaleDate(summary.next_hearing.date)}</p>
          </div>
          <Button size="sm" variant="ghost" onClick={() => setHearingOpen(true)}>
            <Plus className="h-4 w-4" />
          </Button>
        </div>
      ) : (
        <div className="mx-2 mt-3">
          <Button fullWidth onClick={() => setHearingOpen(true)}>
            <Plus className="h-4 w-4" />{t("cases.actions.addHearing")}
          </Button>
        </div>
      )}

      <div className="grid grid-cols-2 gap-2 mt-2 mx-2">
        <Button size="sm" variant="ghost" onClick={() => setHearingOpen(true)}>
          <Plus className="h-4 w-4" />{t("cases.actions.addHearing")}
        </Button>
        <Button size="sm" variant="ghost" onClick={() => setStatusOpen(true)}>
          {t("cases.actions.changeStatus")}
        </Button>
      </div>

      <Tabs defaultValue="overview" className="mt-4">
        {/* C6: sticky tab bar with bolder underline so it stays accessible while scrolling. */}
        <TabsList className="sticky top-0 z-20 w-full overflow-x-auto flex justify-start gap-1 bg-background/95 backdrop-blur-sm border-b border-border [scrollbar-width:none] [&::-webkit-scrollbar]:hidden snap-x">
          {([
            ["overview",   Info,         t("cases.tabs.overview")],
            ["hearings",   Calendar,     `${t("cases.tabs.hearings")} (${summary.total_hearings})`],
            ["timeline",   GitBranch,    t("cases.tabs.timeline")],
            ["documents",  FileText,     `${t("cases.tabs.documents")} (${summary.document_count})`],
            ["tasks",      ListChecks,   t("tasks.case.sectionTitle")],
            ["notes",      StickyNote,   t("cases.tabs.notes")],
            ["team",       Users,        t("cases.tabs.team")],
            ["activity",   Activity,     t("cases.tabs.activity")],
          ] as const).map(([val, Icon, label]) => (
            <TabsTrigger
              key={val}
              value={val}
              className="snap-start relative inline-flex items-center gap-1.5 rounded-none px-3.5 min-h-[48px] font-semibold text-xs whitespace-nowrap text-text-secondary data-[state=active]:text-primary data-[state=active]:scale-[1.02] transition-all after:content-[''] after:absolute after:bottom-0 after:left-3 after:right-3 after:h-[2.5px] after:rounded-full after:bg-primary after:scale-x-0 data-[state=active]:after:scale-x-100 after:transition-transform after:duration-200 after:origin-center"
            >
              <Icon className="h-3.5 w-3.5" />
              {label}
            </TabsTrigger>
          ))}
        </TabsList>

        <TabsContent value="overview" className="mt-3 space-y-3">
          {/* CD2: Key facts only, up front. Full details collapsed. */}
          <Card>
            <h4 className="font-semibold text-sm mb-2">{t("cases.detail.details")}</h4>
            <Row label={t("cases.form.type")} value={c.case_type ? (t(`cases.types.${c.case_type}`) as string) : "—"} />
            <Row label={t("cases.form.court")} value={c.court_name ?? "—"} />
            <Row label={t("cases.form.judge")} value={c.judge_name ?? "—"} />
            <Row label={t("cases.form.filingDate")} value={c.filing_date ? formatLocaleDate(c.filing_date) : "—"} />
            <details className="group mt-2">
              <summary className="list-none flex items-center justify-between cursor-pointer py-2 text-xs font-medium text-primary min-h-[44px]">
                <span>{t("cases.detail.showMore", { defaultValue: "আরও বিবরণ" })}</span>
                <ChevronDown className="h-4 w-4 transition-transform group-open:rotate-180" />
              </summary>
              <div className="pt-1">
                <Row label={t("cases.form.bench")} value={c.bench_number ?? "—"} />
                <Row label={t("cases.form.actSection")} value={c.act_section ?? "—"} />
                <Row label={t("cases.form.oppositeParty")} value={c.opposite_party ?? "—"} />
                <Row label={t("cases.form.oppositeLawyer")} value={c.opposite_lawyer ?? "—"} />
              </div>
            </details>
          </Card>
          {c.clients && (
            <Card>
              <h4 className="font-semibold text-sm mb-2">{t("cases.detail.client")}</h4>
              <Link to="/clients/$clientId" params={{ clientId: c.clients.id }} className="flex items-center gap-3">
                <Avatar name={c.clients.full_name} src={c.clients.avatar_url} size="md" />
                <div>
                  <p className="font-medium text-foreground">{c.clients.full_name}</p>
                  {c.clients.phone && <p className="text-xs text-text-secondary">{c.clients.phone}</p>}
                </div>
              </Link>
            </Card>
          )}
          {c.description && (
            <Card>
              <h4 className="font-semibold text-sm mb-2">{t("cases.form.description")}</h4>
              <p className="text-sm whitespace-pre-wrap text-foreground">{c.description}</p>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="hearings" className="mt-3">
          <HearingsTab caseId={caseId} courtName={c.court_name} hearingOpen={hearingOpen} setHearingOpen={setHearingOpen} />
        </TabsContent>

        <TabsContent value="timeline" className="mt-3">
          <CaseTimeline caseId={caseId} />
        </TabsContent>

        <TabsContent value="documents" className="mt-3">
          <CaseDocumentsTab caseId={caseId} clientId={c.client_id ?? null} />
        </TabsContent>

        <TabsContent value="tasks" className="mt-3">
          <CaseTasksTab caseId={caseId} />
        </TabsContent>

        <TabsContent value="notes" className="mt-3">
          <NotesTab caseId={caseId} />
        </TabsContent>

        <TabsContent value="team" className="mt-3">
          <TeamTab caseId={caseId} />
        </TabsContent>

        <TabsContent value="activity" className="mt-3">
          <ActivityTab caseId={caseId} />
        </TabsContent>
      </Tabs>

      <AddCaseSheet open={editOpen} onOpenChange={setEditOpen} editing={c} />
      <AddHearingSheet open={hearingOpen} onOpenChange={setHearingOpen} caseId={caseId} defaultCourt={c.court_name} />
      <CaseStatusChangeSheet open={statusOpen} onOpenChange={setStatusOpen} caseId={caseId} />
    </div>
  );
}

function Stat({ label, value, small }: { label: string; value: any; small?: boolean }) {
  return (
    <div className="text-center">
      <p className={`font-semibold text-foreground ${small ? "text-sm" : "text-lg"}`}>{value}</p>
      <p className="text-[10px] text-text-secondary leading-tight mt-0.5">{label}</p>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-3 py-1.5 border-b border-border last:border-0 text-sm">
      <span className="text-text-secondary">{label}</span>
      <span className="font-medium text-foreground text-right truncate">{value}</span>
    </div>
  );
}

function HearingsTab({ caseId, courtName, hearingOpen, setHearingOpen }: any) {
  const { t } = useTranslation();
  const hearings = useCaseHearings(caseId);
  const [outcomeFor, setOutcomeFor] = useState<any | null>(null);
  if (hearings.isLoading) return <LoadingSpinner />;
  const items = hearings.data ?? [];
  return (
    <div className="space-y-2">
      <Button size="sm" onClick={() => setHearingOpen(true)}><Plus className="h-4 w-4" />{t("cases.hearing.add")}</Button>
      {items.length === 0 && <EmptyState icon={<Calendar className="h-6 w-6" />} title={t("cases.hearing.empty")} />}
      {items.map((h: any) => (
        <Card key={h.id}>
          <div className="flex justify-between items-start gap-2">
            <div>
              <p className="font-semibold text-foreground">{formatLocaleDate(h.hearing_date)}</p>
              {h.hearing_type && <p className="text-xs text-text-secondary">{t(`cases.hearing.types.${h.hearing_type}`) as string}</p>}
              {h.court_room && <p className="text-xs text-muted-foreground">{h.court_room}</p>}
            </div>
            <span className="text-[11px] px-2 h-6 inline-flex items-center rounded-full border border-border">
              {t(`cases.hearing.status.${h.status}`) as string}
            </span>
          </div>
          {h.notes && <p className="text-sm mt-2 text-foreground/80">{h.notes}</p>}
          {h.outcome_notes && (
            <div className="mt-2 p-2 rounded-md bg-green-500/10 text-sm">
              <p className="font-medium">{t("cases.hearing.outcome")}:</p>
              <p className="text-foreground/80">{h.outcome_notes}</p>
            </div>
          )}
          {h.status !== "completed" && (
            <div className="mt-2 flex justify-end">
              <Button size="sm" variant="ghost" onClick={() => setOutcomeFor(h)}>
                <CheckCircle2 className="h-4 w-4" />{t("cases.hearing.recordOutcome")}
              </Button>
            </div>
          )}
        </Card>
      ))}
      <HearingOutcomeSheet open={!!outcomeFor} onOpenChange={(b) => !b && setOutcomeFor(null)}
        caseId={caseId} hearing={outcomeFor} />
    </div>
  );
}

function NotesTab({ caseId }: { caseId: string }) {
  const { t } = useTranslation();
  const notes = useCaseNotes(caseId);
  const add = useAddCaseNote(caseId);
  const del = useDeleteCaseNote(caseId);
  const pin = useTogglePinCaseNote(caseId);
  const [content, setContent] = useState("");
  const [noteType, setNoteType] = useState("general");
  const [isPrivate, setIsPrivate] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!content.trim()) return;
    await add.mutateAsync({ content, note_type: noteType, is_private: isPrivate });
    setContent("");
    toast.success(t("cases.notes.savedToast"));
  };

  return (
    <div className="space-y-3">
      <Card>
        <form onSubmit={submit} className="space-y-2">
          <textarea rows={3} value={content} onChange={(e) => setContent(e.target.value)}
            placeholder={t("cases.notes.placeholder")}
            className="w-full rounded-xl border border-border bg-card p-3 text-sm" />
          <div className="flex flex-wrap gap-1">
            {NOTE_TYPES.map((nt) => (
              <button key={nt} type="button" onClick={() => setNoteType(nt)}
                className={`px-2 h-7 text-xs rounded-full border ${noteType === nt ? "bg-primary text-primary-foreground border-primary" : "bg-card border-border"}`}>
                {t(`cases.notes.types.${nt}`)}
              </button>
            ))}
          </div>
          <div className="flex items-center justify-between">
            <label className="flex items-center gap-2 text-xs">
              <input type="checkbox" checked={isPrivate} onChange={(e) => setIsPrivate(e.target.checked)} />
              {t("cases.notes.private")}
            </label>
            <Button type="submit" size="sm" loading={add.isPending}>{t("cases.notes.save")}</Button>
          </div>
        </form>
      </Card>
      {(notes.data ?? []).map((n: any) => (
        <Card key={n.id} className={`border-l-[3px] ${NOTE_BORDER[n.note_type] ?? NOTE_BORDER.general}`}>
          <div className="flex justify-between gap-2">
            <div>
              <p className="text-xs text-text-secondary">{n.author?.full_name} • {relativeTime(n.created_at)}</p>
              <p className="text-sm mt-1 whitespace-pre-wrap text-foreground">{n.content}</p>
            </div>
            <div className="flex gap-1">
              <button onClick={() => pin.mutate({ id: n.id, pinned: !n.pinned })} className="p-1.5">
                <Pin className={`h-4 w-4 ${n.pinned ? "fill-accent text-accent" : "text-muted-foreground"}`} />
              </button>
              <button onClick={() => del.mutate(n.id)} className="p-1.5"><Trash2 className="h-4 w-4 text-destructive" /></button>
            </div>
          </div>
        </Card>
      ))}
    </div>
  );
}

function TeamTab({ caseId }: { caseId: string }) {
  const { t } = useTranslation();
  const team = useCaseTeam(caseId);
  if (team.isLoading) return <LoadingSpinner />;
  const items = team.data ?? [];
  if (items.length === 0) return <EmptyState icon={<Users className="h-6 w-6" />} title={t("cases.team.empty")} />;
  return (
    <div className="space-y-2">
      {items.map((m: any) => (
        <Card key={m.id}>
          <div className="flex items-center gap-3">
            <Avatar name={m.user_profiles?.full_name} src={m.user_profiles?.avatar_url} size="md" />
            <div className="flex-1">
              <p className="font-medium text-foreground">{m.user_profiles?.full_name}</p>
              <p className="text-xs text-text-secondary">{t(`cases.team.roles.${m.role_in_case}`) as string}</p>
            </div>
          </div>
        </Card>
      ))}
    </div>
  );
}

function ActivityTab({ caseId }: { caseId: string }) {
  const { t } = useTranslation();
  const activity = useCaseActivity(caseId);
  if (activity.isLoading) return <LoadingSpinner />;
  const items = activity.data ?? [];
  if (items.length === 0) return <EmptyState icon={<Activity className="h-6 w-6" />} title={t("cases.activity.empty")} />;
  return (
    <div className="space-y-2">
      {items.map((a: any) => (
        <Card key={a.id}>
          <p className="text-sm font-medium">{a.action_type}</p>
          <p className="text-xs text-text-secondary">{a.user_profiles?.full_name} • {relativeTime(a.created_at)}</p>
        </Card>
      ))}
    </div>
  );
}