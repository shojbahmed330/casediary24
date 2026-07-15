import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Button } from "@/components/cd/Button";
import { Input } from "@/components/cd/Input";
import { VoiceToText } from "@/components/voice/VoiceToText";
import { useAddHearing, useCaseHearings } from "@/hooks/useCases";
import { useFirmLawyers } from "@/hooks/useClients";
import { ConflictWarning } from "@/components/calendar/ConflictWarning";
import {
  ReminderSettings,
  defaultReminderState,
  buildReminderRows,
  type ReminderState,
} from "@/components/calendar/ReminderSettings";
import { useConflictCheck, useSaveReminders } from "@/hooks/useCalendar";
import { addDays, toISODate } from "@/utils/bengaliCalendar";

const HEARING_TYPES = ["initial", "evidence", "argument", "order", "date", "appeal", "other"];

type QuickPill = { key: string; offsetDays: number };
const QUICK_PILLS: QuickPill[] = [
  { key: "today", offsetDays: 0 },
  { key: "tomorrow", offsetDays: 1 },
  { key: "in3days", offsetDays: 3 },
  { key: "nextWeek", offsetDays: 7 },
];

export function AddHearingSheet({
  open, onOpenChange, caseId, defaultCourt,
}: {
  open: boolean;
  onOpenChange: (b: boolean) => void;
  caseId: string;
  defaultCourt?: string | null;
}) {
  const { t } = useTranslation();
  const add = useAddHearing(caseId);
  const saveReminders = useSaveReminders();
  const { data: lawyers } = useFirmLawyers();
  const { data: existingHearings } = useCaseHearings(caseId);
  const [form, setForm] = useState<any>({});
  const [reminderState, setReminderState] = useState<ReminderState>(defaultReminderState);
  const [conflictOverride, setConflictOverride] = useState(false);

  useEffect(() => {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    setForm({
      hearing_date: tomorrow.toISOString().slice(0, 10),
      hearing_type: "initial",
      court_name: defaultCourt ?? "",
      status: "scheduled",
    });
    setReminderState(defaultReminderState);
    setConflictOverride(false);
  }, [open, defaultCourt]);

  const set = (k: string, v: any) => setForm((f: any) => ({ ...f, [k]: v }));

  const conflict = useConflictCheck(
    form.hearing_date,
    form.assigned_lawyer_id,
    null,
  );

  const isDuplicate = !!(form.hearing_date && (existingHearings ?? []).some(
    (h: any) => h.hearing_date === form.hearing_date && h.status !== "cancelled",
  ));

  const isBlocked =
    isDuplicate ||
    ((conflict.data?.conflict_count ?? 0) > 0 && !conflictOverride) ||
    (!!conflict.data?.is_holiday && !conflictOverride);

  const applyPill = (offset: number) => {
    set("hearing_date", toISODate(addDays(new Date(), offset)));
  };

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.hearing_date) return toast.error(t("cases.hearing.errDate"));
    if (isDuplicate) return toast.error(t("cases.hearing.duplicateBlocked"));
    try {
      const hearingId = await add.mutateAsync(form);
      const rows = buildReminderRows(form.hearing_date, reminderState);
      if (rows.length > 0 && hearingId) {
        try {
          await saveReminders.mutateAsync({ court_date_id: hearingId, reminders: rows });
        } catch (rErr: any) {
          toast.error(rErr.message ?? "Reminder save failed");
        }
      }
      toast.success(t("cases.hearing.savedToast"));
      onOpenChange(false);
    } catch (err: any) {
      console.error(err); toast.error(t("common.feedback.saveFailed"));
    }
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="bottom" className="h-[85vh] overflow-y-auto p-0 rounded-t-2xl">
        <SheetHeader className="sticky top-0 bg-card z-10 px-4 py-3 border-b">
          <SheetTitle>{t("cases.hearing.add")}</SheetTitle>
        </SheetHeader>
        <form onSubmit={onSubmit} className="p-4 space-y-3 pb-24">
          <p className="text-[13px] text-text-secondary -mt-1">
            {t("cases.hearing.essentialsHelp", { defaultValue: "Just the date is enough to save — time / court / notes are optional." })}
          </p>
          {/* Smart date pills */}
          <div>
            <label className="block text-[13px] font-medium text-foreground mb-1.5">
              {t("cases.hearing.pickQuickDate")}
            </label>
            <div className="flex flex-wrap gap-2">
              {QUICK_PILLS.map((p) => {
                const iso = toISODate(addDays(new Date(), p.offsetDays));
                const active = form.hearing_date === iso;
                return (
                  <button
                    key={p.key}
                    type="button"
                    onClick={() => applyPill(p.offsetDays)}
                    className={`px-3 h-9 rounded-full text-sm border transition ${
                      active
                        ? "bg-primary text-primary-foreground border-primary"
                        : "bg-card text-foreground border-border"
                    }`}
                  >
                    {t(`calendar.pills.${p.key}`)}
                  </button>
                );
              })}
            </div>
          </div>

          <Input label={t("cases.hearing.date") + " *"} type="date" value={form.hearing_date ?? ""}
            onChange={(e) => set("hearing_date", e.target.value)} />

          {isDuplicate && (
            <div className="rounded-xl border border-red-300 bg-red-50 dark:bg-red-900/20 p-3 text-sm">
              🚫 {t("cases.hearing.duplicateBlocked")}
            </div>
          )}

          {conflict.isFetching && (
            <p className="text-xs text-muted-foreground">{t("cases.hearing.conflictLoading")}</p>
          )}
          {conflict.data && !isDuplicate && (
            <ConflictWarning
              conflictCount={conflict.data.conflict_count}
              existing={conflict.data.existing_hearings}
              isHoliday={conflict.data.is_holiday}
              holidayName={conflict.data.holiday_name}
              override={conflictOverride}
              onOverrideChange={setConflictOverride}
            />
          )}

          <details className="group rounded-xl border border-border bg-card">
            <summary className="flex items-center justify-between px-4 py-3 cursor-pointer list-none">
              <div className="min-w-0">
                <p className="text-sm font-semibold text-foreground">
                  {t("cases.hearing.moreDetails", { defaultValue: "More details (optional)" })}
                </p>
                <p className="text-xs text-text-secondary mt-0.5">
                  {t("cases.hearing.moreDetailsHelp", { defaultValue: "Time, court, room, type, assignee, notes" })}
                </p>
              </div>
              <span className="text-text-secondary text-lg leading-none transition-transform group-open:rotate-45 shrink-0 ml-2">+</span>
            </summary>
            <div className="px-4 pb-4 pt-1 space-y-3">
              <Input label={t("cases.hearing.time")} type="time" value={form.hearing_time ?? ""}
                onChange={(e) => set("hearing_time", e.target.value)} />
              <Input label={t("cases.hearing.court")} value={form.court_name ?? ""}
                onChange={(e) => set("court_name", e.target.value)} />
              <Input label={t("cases.hearing.room")} value={form.court_room ?? ""}
                onChange={(e) => set("court_room", e.target.value)} placeholder={t("cases.hearing.roomPh")} />
              <div>
                <label className="block text-[13px] font-medium text-foreground mb-1.5">{t("cases.hearing.type")}</label>
                <div className="flex flex-wrap gap-2">
                  {HEARING_TYPES.map((h) => (
                    <button key={h} type="button" onClick={() => set("hearing_type", h)}
                      className={`px-3 h-9 rounded-full text-sm border ${form.hearing_type === h
                        ? "bg-primary text-primary-foreground border-primary"
                        : "bg-card text-foreground border-border"}`}>
                      {t(`cases.hearing.types.${h}`)}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label className="block text-[13px] font-medium text-foreground mb-1.5">{t("cases.hearing.assigned")}</label>
                <select value={form.assigned_lawyer_id ?? ""}
                  onChange={(e) => set("assigned_lawyer_id", e.target.value || null)}
                  className="w-full h-12 rounded-xl border border-border bg-card px-3 text-sm">
                  <option value="">—</option>
                  {(lawyers ?? []).map((l: any) => <option key={l.id} value={l.id}>{l.full_name}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-[13px] font-medium text-foreground mb-1.5">{t("cases.hearing.notes")}</label>
                <textarea rows={3} value={form.notes ?? ""}
                  onChange={(e) => set("notes", e.target.value)}
                  placeholder={t("cases.hearing.notesPh")}
                  className="w-full rounded-xl border border-border bg-card p-3 text-sm" />
                <VoiceToText onTranscript={(txt) => set("notes", txt)} className="mt-2" />
              </div>
            </div>
          </details>

          <details className="group rounded-xl border border-border bg-card">
            <summary className="flex items-center justify-between px-4 py-3 cursor-pointer list-none">
              <div className="min-w-0">
                <p className="text-sm font-semibold text-foreground">{t("cases.hearing.reminderSectionTitle")}</p>
                <p className="text-xs text-text-secondary mt-0.5">
                  {t("cases.hearing.reminderHelp", { defaultValue: "When to remind you before the hearing" })}
                </p>
              </div>
              <span className="text-text-secondary text-lg leading-none transition-transform group-open:rotate-45 shrink-0 ml-2">+</span>
            </summary>
            <div className="px-4 pb-4 pt-1">
              <ReminderSettings
                state={reminderState}
                onChange={setReminderState}
                clientPortalEnabled={false}
              />
            </div>
          </details>

          <div className="fixed bottom-0 left-0 right-0 bg-card border-t p-3 flex gap-2 z-20">
            <Button type="button" variant="ghost" fullWidth onClick={() => onOpenChange(false)}>
              {t("cases.cancel")}
            </Button>
            <Button
              type="submit"
              fullWidth
              loading={add.isPending || saveReminders.isPending}
              disabled={isBlocked}
            >
              {t("cases.hearing.save")}
            </Button>
          </div>
        </form>
      </SheetContent>
    </Sheet>
  );
}
