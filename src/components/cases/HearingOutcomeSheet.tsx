import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Button } from "@/components/cd/Button";
import { Input } from "@/components/cd/Input";
import { VoiceToText } from "@/components/voice/VoiceToText";
import { useUpdateHearing } from "@/hooks/useCases";

const OUTCOMES = ["adjourned", "argument", "evidence", "order", "settled", "dismissed", "other"];

export function HearingOutcomeSheet({
  open, onOpenChange, caseId, hearing,
}: {
  open: boolean;
  onOpenChange: (b: boolean) => void;
  caseId: string;
  hearing: any | null;
}) {
  const { t } = useTranslation();
  const update = useUpdateHearing(caseId);
  const [outcome, setOutcome] = useState("adjourned");
  const [notes, setNotes] = useState("");
  const [nextDate, setNextDate] = useState("");

  useEffect(() => {
    setOutcome(hearing?.outcome ?? "adjourned");
    setNotes(hearing?.outcome_notes ?? "");
    setNextDate("");
  }, [hearing, open]);

  if (!hearing) return null;

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await update.mutateAsync({
        id: hearing.id,
        patch: { outcome, outcome_notes: notes, status: "completed" },
        nextHearing: nextDate ? {
          hearing_date: nextDate,
          hearing_type: "date",
          court_name: hearing.court_name,
        } : undefined,
      });
      toast.success(t("cases.hearing.outcomeSaved"));
      onOpenChange(false);
    } catch (err: any) {
      console.error(err); toast.error(t("common.feedback.saveFailed"));
    }
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="bottom" className="h-[80vh] overflow-y-auto p-0 rounded-t-2xl">
        <SheetHeader className="sticky top-0 bg-card z-10 px-4 py-3 border-b">
          <SheetTitle>{t("cases.hearing.recordOutcome")}</SheetTitle>
        </SheetHeader>
        <form onSubmit={onSubmit} className="p-4 space-y-3 pb-24">
          <div>
            <label className="block text-[13px] font-medium text-foreground mb-1.5">{t("cases.hearing.outcome")}</label>
            <div className="flex flex-wrap gap-2">
              {OUTCOMES.map((o) => (
                <button key={o} type="button" onClick={() => setOutcome(o)}
                  className={`px-3 h-9 rounded-full text-sm border ${outcome === o
                    ? "bg-primary text-primary-foreground border-primary"
                    : "bg-card text-foreground border-border"}`}>
                  {t(`cases.hearing.types.${o === "adjourned" ? "date" : o}`, { defaultValue: o })}
                </button>
              ))}
            </div>
          </div>
          <div>
            <label className="block text-[13px] font-medium text-foreground mb-1.5">{t("cases.hearing.outcomeNotes")}</label>
            <textarea rows={4} value={notes} onChange={(e) => setNotes(e.target.value)}
              placeholder={t("cases.hearing.outcomeNotesPh")}
              className="w-full rounded-xl border border-border bg-card p-3 text-sm" />
            <VoiceToText onTranscript={(txt) => setNotes(txt)} className="mt-2" />
          </div>
          <Input label={t("cases.hearing.nextDate")} type="date" value={nextDate}
            onChange={(e) => setNextDate(e.target.value)} />
          <p className="text-[11px] text-text-secondary">{t("cases.hearing.nextDateHelp")}</p>

          <div className="fixed bottom-0 left-0 right-0 bg-card border-t p-3 flex gap-2 z-20">
            <Button type="button" variant="ghost" fullWidth onClick={() => onOpenChange(false)}>
              {t("cases.cancel")}
            </Button>
            <Button type="submit" fullWidth loading={update.isPending}>
              {t("cases.hearing.save")}
            </Button>
          </div>
        </form>
      </SheetContent>
    </Sheet>
  );
}